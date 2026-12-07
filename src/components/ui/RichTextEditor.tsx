'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { isSafeHttpUrl, sanitizeRichHtml } from '@/lib/sanitize';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Code,
  Eye,
  Undo,
  Redo,
  RemoveFormatting,
  Type,
  Palette,
  Highlighter,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'กรอกรายละเอียดเนื้อหาข่าวสาร...',
  minHeight = '200px',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isCodeMode, setIsCodeMode] = useState(false);
  const [htmlCode, setHtmlCode] = useState(value || '');
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    insertUnorderedList: false,
    insertOrderedList: false,
    justifyLeft: false,
    justifyCenter: false,
    justifyRight: false,
    block: 'p',
  });

  // Track cursor / selection formats
  const updateActiveFormats = useCallback(() => {
    if (typeof document === 'undefined' || isCodeMode) return;
    try {
      const rawBlock = document.queryCommandValue('formatBlock') || 'p';
      const cleanBlock = rawBlock.toLowerCase().replace(/[<>]/g, '');
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
        justifyLeft: document.queryCommandState('justifyLeft'),
        justifyCenter: document.queryCommandState('justifyCenter'),
        justifyRight: document.queryCommandState('justifyRight'),
        block: cleanBlock,
      });
    } catch (e) {
      // Ignore
    }
  }, [isCodeMode]);

  // Synchronize internal state with external value safely without losing cursor
  useEffect(() => {
    if (editorRef.current && !isCodeMode) {
      const isFocused = document.activeElement === editorRef.current;
      if (!isFocused) {
        const cleanHtml = sanitizeRichHtml(value || '');
        if (editorRef.current.innerHTML !== cleanHtml) {
          editorRef.current.innerHTML = cleanHtml;
        }
      }
    }
    setHtmlCode(value || '');
  }, [value, isCodeMode]);

  const handleEditorInput = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setHtmlCode(html);
      onChange(html);
      updateActiveFormats();
    }
  };

  const executeCommand = (command: string, arg?: string) => {
    if (isCodeMode || !editorRef.current) return;
    editorRef.current.focus();
    try {
      document.execCommand(command, false, arg);
    } catch (e) {
      console.error(e);
    }
    handleEditorInput();
  };

  const handleFormatBlock = (tag: string) => {
    if (isCodeMode || !editorRef.current) return;
    editorRef.current.focus();
    const cleanTag = tag.replace(/[<>]/g, '').toLowerCase();
    const currentBlock = (document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
    const targetTag = currentBlock === cleanTag && cleanTag !== 'p' ? 'p' : cleanTag;
    try {
      const success = document.execCommand('formatBlock', false, `<${targetTag}>`);
      if (!success) {
        document.execCommand('formatBlock', false, targetTag);
      }
    } catch (e) {
      try {
        document.execCommand('formatBlock', false, targetTag);
      } catch (err) {}
    }
    handleEditorInput();
  };

  const handleFontSize = (sizePx: string) => {
    if (isCodeMode || !editorRef.current) return;
    editorRef.current.focus();

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      executeCommand('fontSize', '4');
      return;
    }

    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    span.style.fontSize = sizePx;
    try {
      const contents = range.extractContents();
      span.appendChild(contents);
      range.insertNode(span);

      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      selection.removeAllRanges();
      selection.addRange(newRange);
    } catch (e) {
      executeCommand('fontSize', '4');
    }
    handleEditorInput();
  };

  const handleTextColor = (color: string) => {
    if (isCodeMode || !editorRef.current) return;
    editorRef.current.focus();
    executeCommand('foreColor', color);
  };

  const handleHighlight = (color: string = '#fef08a') => {
    if (isCodeMode || !editorRef.current) return;
    editorRef.current.focus();
    try {
      document.execCommand('hiliteColor', false, color);
    } catch (e) {
      document.execCommand('backColor', false, color);
    }
    handleEditorInput();
  };

  const handleInsertLink = () => {
    if (isCodeMode || !editorRef.current) return;
    editorRef.current.focus();
    const url = prompt('ระบุ URL ของลิงก์ (เช่น https://example.com):', 'https://');
    if (url && url !== 'https://') {
      let finalUrl = url.trim();
      if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = `https://${finalUrl}`;
      }
      if (!isSafeHttpUrl(finalUrl, { allowRelative: false })) {
        return;
      }
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
        const link = document.createElement('a');
        link.href = finalUrl;
        link.textContent = finalUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.insertNode(link);
          range.collapse(false);
        } else {
          editorRef.current.appendChild(link);
        }
        handleEditorInput();
      } else {
        executeCommand('createLink', finalUrl);
      }
    }
  };

  const handleClearFormat = () => {
    executeCommand('removeFormat');
    handleFormatBlock('p');
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newCode = e.target.value;
    setHtmlCode(newCode);
    onChange(newCode);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs focus-within:ring-2 focus-within:ring-sky-500/20 focus-within:border-sky-500 transition-all">
      {/* Editor Toolbar - ALL buttons preventDefault on mouseDown to protect selection */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-xs">
        {/* Headings */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFormatBlock('h1');
            }}
            disabled={isCodeMode}
            className={`px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 font-bold text-xs ${
              activeFormats.block === 'h1'
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="หัวข้อหลัก (Heading 1 - ขนาดใหญ่)"
          >
            <Heading1 size={15} strokeWidth={2.2} />
            <span className="text-[11px]">ใหญ่</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFormatBlock('h2');
            }}
            disabled={isCodeMode}
            className={`px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 font-bold text-xs ${
              activeFormats.block === 'h2'
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="หัวข้อย่อย (Heading 2 - ขนาดกลาง)"
          >
            <Heading2 size={15} strokeWidth={2.2} />
            <span className="text-[11px]">กลาง</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFormatBlock('h3');
            }}
            disabled={isCodeMode}
            className={`px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 font-bold text-xs ${
              activeFormats.block === 'h3'
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="หัวข้อย่อย (Heading 3 - ขนาดเล็ก)"
          >
            <Heading3 size={15} strokeWidth={2.2} />
            <span className="text-[11px]">เล็ก</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFormatBlock('p');
            }}
            disabled={isCodeMode}
            className={`px-2 py-1 text-[11px] font-semibold rounded-lg transition-colors ${
              activeFormats.block === 'p' || !activeFormats.block
                ? 'bg-slate-200/90 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="ข้อความปกติ (Paragraph)"
          >
            ปกติ
          </button>
        </div>

        {/* Font Sizes */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <span className="text-[11px] text-slate-400 font-medium px-1 flex items-center gap-0.5">
            <Type size={12} /> ขนาด:
          </span>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFontSize('13px');
            }}
            disabled={isCodeMode}
            className="px-1.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded transition-colors"
            title="ขนาดตัวอักษร 13px"
          >
            13
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFontSize('15px');
            }}
            disabled={isCodeMode}
            className="px-1.5 py-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded transition-colors"
            title="ขนาดตัวอักษร 15px (ค่าเริ่มต้น)"
          >
            15
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFontSize('18px');
            }}
            disabled={isCodeMode}
            className="px-1.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded transition-colors"
            title="ขนาดตัวอักษร 18px"
          >
            18
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFontSize('22px');
            }}
            disabled={isCodeMode}
            className="px-1.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded transition-colors"
            title="ขนาดตัวอักษร 22px"
          >
            22
          </button>
        </div>

        {/* Basic Text Formats: Bold, Italic, Underline, Strikethrough */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('bold');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.bold
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 font-bold'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="ตัวหนา (Ctrl+B)"
          >
            <Bold size={15} strokeWidth={2.6} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('italic');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.italic
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="ตัวเอียง (Ctrl+I)"
          >
            <Italic size={15} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('underline');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.underline
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="ขีดเส้นใต้ (Ctrl+U)"
          >
            <Underline size={15} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('strikeThrough');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.strikeThrough
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="ขีดทับ"
          >
            <Strikethrough size={15} strokeWidth={2} />
          </button>
        </div>

        {/* Text Color & Highlight */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleTextColor('#0284c7');
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/60 disabled:opacity-30 transition-colors"
            title="สีตัวอักษร: สีฟ้าไปรษณีย์"
          >
            <Palette size={14} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleTextColor('#dc2626');
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 disabled:opacity-30 transition-colors"
            title="สีตัวอักษร: สีแดง"
          >
            <span className="w-3.5 h-3.5 rounded-full bg-rose-600 block shadow-2xs" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleTextColor('#16a34a');
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 disabled:opacity-30 transition-colors"
            title="สีตัวอักษร: สีเขียว"
          >
            <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 block shadow-2xs" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleHighlight('#fef08a');
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/60 disabled:opacity-30 transition-colors"
            title="ไฮไลท์สีเหลือง"
          >
            <Highlighter size={14} strokeWidth={2} />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('justifyLeft');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.justifyLeft
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="จัดชิดซ้าย"
          >
            <AlignLeft size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('justifyCenter');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.justifyCenter
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="จัดกึ่งกลาง"
          >
            <AlignCenter size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('justifyRight');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.justifyRight
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="จัดชิดขวา"
          >
            <AlignRight size={14} strokeWidth={2} />
          </button>
        </div>

        {/* Lists & Quotes */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('insertUnorderedList');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.insertUnorderedList
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="รายการสัญลักษณ์ (Bullet List)"
          >
            <List size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('insertOrderedList');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.insertOrderedList
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="รายการลำดับตัวเลข (Numbered List)"
          >
            <ListOrdered size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleFormatBlock('blockquote');
            }}
            disabled={isCodeMode}
            className={`p-1.5 rounded-lg transition-colors ${
              activeFormats.block === 'blockquote'
                ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            } disabled:opacity-30`}
            title="กล่องข้อความอ้างอิง (Blockquote)"
          >
            <Quote size={14} strokeWidth={2} />
          </button>
        </div>

        {/* Links & Clear */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleInsertLink();
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-30 transition-colors"
            title="แทรกลิงก์"
          >
            <LinkIcon size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleClearFormat();
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-30 transition-colors"
            title="ล้างรูปแบบฟอนต์และย่อหน้า (Clear Formatting)"
          >
            <RemoveFormatting size={14} strokeWidth={2} />
          </button>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5 mr-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('undo');
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-30 transition-colors"
            title="ย้อนกลับ (Undo)"
          >
            <Undo size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              executeCommand('redo');
            }}
            disabled={isCodeMode}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-30 transition-colors"
            title="ทำซ้ำ (Redo)"
          >
            <Redo size={14} strokeWidth={2} />
          </button>
        </div>

        {/* Mode Switcher: Visual vs HTML Code */}
        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={() => setIsCodeMode(!isCodeMode)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              isCodeMode
                ? 'bg-sky-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            }`}
            title={isCodeMode ? 'สลับไปยังโหมด Visual Editor' : 'สลับไปยังโหมดดูโค้ด HTML'}
          >
            {isCodeMode ? (
              <>
                <Eye size={13} strokeWidth={2} />
                <span>โหมดปกติ</span>
              </>
            ) : (
              <>
                <Code size={13} strokeWidth={2} />
                <span>แก้ไข HTML</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Editor Body */}
      {isCodeMode ? (
        <textarea
          rows={7}
          value={htmlCode}
          onChange={handleCodeChange}
          placeholder="พิมพ์โค้ด HTML ที่นี่ เช่น <p><strong>ข้อความ</strong></p>..."
          className="w-full p-4 font-mono text-xs bg-slate-900 text-slate-100 dark:bg-slate-950 focus:outline-none resize-y leading-relaxed"
          style={{ minHeight }}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          onInput={handleEditorInput}
          onBlur={handleEditorInput}
          onKeyUp={updateActiveFormats}
          onMouseUp={updateActiveFormats}
          data-placeholder={placeholder}
          className="rich-editor-area p-4 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-none overflow-y-auto leading-relaxed empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none"
          style={{ minHeight }}
        />
      )}
    </div>
  );
}
