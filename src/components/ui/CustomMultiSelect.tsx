'use client';

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { dropdownPopVariants } from '@/lib/animations';

export interface MultiSelectOption {
  value: string;
  label: string;
  subLabel?: string;
  dotColor?: string;
  chipStyle?: {
    bg: string;
    text: string;
    border: string;
  };
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface CustomMultiSelectProps {
  values: string[];
  onChange: (values: string[]) => void;
  options: MultiSelectOption[];
  allLabel: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  size?: 'sm' | 'md';
  leadingIcon?: React.ReactNode;
  align?: 'left' | 'right';
  fullWidth?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  menuWidth?: string;
  placement?: 'bottom' | 'top' | 'auto';
  ariaLabel?: string;
}

const emptySubscribe = () => () => {};

export default function CustomMultiSelect({
  values,
  onChange,
  options,
  allLabel,
  disabled = false,
  className = '',
  triggerClassName = '',
  size = 'md',
  leadingIcon,
  align = 'left',
  fullWidth = false,
  searchable,
  searchPlaceholder = 'ค้นหาตัวเลือก...',
  menuWidth,
  placement = 'auto',
  ariaLabel,
}: CustomMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [resolvedPlacement, setResolvedPlacement] = useState<'bottom' | 'top'>('bottom');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  const selectedSet = useMemo(() => new Set(values), [values]);
  const selectedOptions = useMemo(
    () => options.filter((opt) => selectedSet.has(opt.value)),
    [options, selectedSet],
  );
  const isFiltered = selectedOptions.length > 0;
  const hasChipStyles = useMemo(
    () => options.some((opt) => Boolean(opt.chipStyle)),
    [options],
  );
  const enabledOptions = useMemo(
    () => options.filter((opt) => !opt.disabled),
    [options],
  );
  const isAllExplicitlySelected =
    enabledOptions.length > 0 && selectedOptions.length === enabledOptions.length;

  const isSearchable = searchable ?? options.length > 7;

  const filteredOptions = useMemo(() => {
    if (!isSearchable || !searchQuery.trim()) {
      return options;
    }
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subLabel && opt.subLabel.toLowerCase().includes(q)) ||
        opt.value.toLowerCase().includes(q),
    );
  }, [options, isSearchable, searchQuery]);

  const toggleOption = useCallback(
    (optValue: string) => {
      const nextSet = new Set(selectedSet);
      if (nextSet.has(optValue)) {
        nextSet.delete(optValue);
      } else {
        nextSet.add(optValue);
      }
      const orderedNext = options
        .filter((o) => nextSet.has(o.value))
        .map((o) => o.value);
      onChange(orderedNext);
    },
    [selectedSet, options, onChange],
  );

  // Compute fixed viewport position so menu is never clipped by overflow-hidden cards
  const updateMenuPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let nextPlacement: 'bottom' | 'top' = 'bottom';
    if (placement === 'top') {
      nextPlacement = 'top';
    } else if (placement === 'bottom') {
      nextPlacement = 'bottom';
    } else if (spaceBelow < 320 && spaceAbove > spaceBelow) {
      nextPlacement = 'top';
    }

    setResolvedPlacement(nextPlacement);

    const minWidth = fullWidth ? Math.max(rect.width, 240) : Math.max(rect.width, 240);
    const style: React.CSSProperties = {
      position: 'fixed',
      minWidth: `${minWidth}px`,
      maxWidth: `min(340px, calc(100vw - 16px))`,
    };

    if (nextPlacement === 'top') {
      style.bottom = `${window.innerHeight - rect.top + 6}px`;
    } else {
      style.top = `${rect.bottom + 6}px`;
    }

    if (align === 'right') {
      style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
    } else {
      const maxLeft = Math.max(8, window.innerWidth - minWidth - 8);
      style.left = `${Math.min(Math.max(8, rect.left), maxLeft)}px`;
    }

    setMenuStyle(style);
  }, [placement, align, fullWidth]);

  useEffect(() => {
    if (!isOpen) return;

    const handleReposition = () => updateMenuPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    if (isOpen && isSearchable) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isSearchable]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const insideTrigger = containerRef.current?.contains(target);
      const insideMenu = menuRef.current?.contains(target);
      if (!insideTrigger && !insideMenu) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0,
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1,
        );
      } else if (e.key === 'Enter') {
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          e.preventDefault();
          const targetOption = filteredOptions[highlightedIndex];
          if (!targetOption.disabled) {
            toggleOption(targetOption.value);
          }
        }
      }
    }

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown, true);
    }
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, highlightedIndex, filteredOptions, toggleOption]);

  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listboxRef.current) {
      const items = listboxRef.current.querySelectorAll('[data-multi-option="true"]');
      const item = items[highlightedIndex] as HTMLElement;
      if (item) {
        item.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  const sizeClasses =
    size === 'sm'
      ? 'pl-3 py-1.5 text-xs rounded-[10px] min-h-[34px]'
      : 'pl-3 py-2 text-[13.5px] rounded-[10px] min-h-[38px]';

  const rightPaddingClass = isFiltered && !disabled ? 'pr-13' : 'pr-3';
  const menuWidthClass = menuWidth || '';
  const placementOriginClass =
    resolvedPlacement === 'top' ? 'origin-bottom' : 'origin-top';

  const dropdownMenu = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          role="listbox"
          aria-multiselectable={true}
          aria-label={ariaLabel || allLabel}
          style={menuStyle}
          variants={dropdownPopVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className={`${placementOriginClass} z-[70] ${menuWidthClass} flex flex-col bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 rounded-[14px] shadow-[0_12px_28px_0_rgba(15,23,42,0.09),0_4px_10px_0_rgba(15,23,42,0.04)] overflow-hidden`}
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#f8fafc] dark:bg-slate-800/50 border-b border-[#f1f5f9] dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#64748b] dark:text-slate-400">
              {isFiltered ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7]" />
                  <span className="text-[#0369a1] dark:text-sky-300 font-semibold">
                    เลือกแล้ว {selectedOptions.length} รายการ
                  </span>
                </>
              ) : (
                <span>เลือกได้หลายรายการ</span>
              )}
            </span>

            {isFiltered && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11.5px] font-medium text-[#0284c7] hover:text-[#0369a1] dark:text-sky-400 dark:hover:text-sky-300 hover:underline transition-colors cursor-pointer"
              >
                ล้างที่เลือก
              </button>
            )}
          </div>

          {/* Search Input (when list is long or searchable) */}
          {isSearchable && (
            <div className="px-2 pt-2 pb-1.5 border-b border-[#f1f5f9] dark:border-slate-800">
              <div className="relative">
                <Search
                  size={13}
                  strokeWidth={1.75}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHighlightedIndex(-1);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 bg-[#f8fafc] dark:bg-slate-800/70 border border-[#e2e8f0] dark:border-slate-700/80 rounded-[8px] text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                  onClick={(e) => e.stopPropagation()}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                    aria-label="ล้างคำค้นหา"
                  >
                    <X size={12} strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div
            ref={listboxRef}
            className="max-h-60 overflow-y-auto p-1.5 space-y-0.5"
          >
            {/* "All" reset option when not searching */}
            {!searchQuery.trim() && (
              <>
                <button
                  type="button"
                  role="option"
                  aria-selected={!isFiltered}
                  onClick={() => onChange([])}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[6px] text-[13px] text-left transition-colors cursor-pointer ${
                    !isFiltered
                      ? 'bg-[#e0f2fe]/60 dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-300 font-medium'
                      : 'text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-white'
                  }`}
                >
                  <span className="truncate">{allLabel}</span>
                  {!isFiltered && (
                    <Check
                      size={14}
                      strokeWidth={2.2}
                      className="text-[#0284c7] dark:text-sky-400 shrink-0"
                    />
                  )}
                </button>
                <div className="my-1 border-t border-[#f1f5f9] dark:border-slate-800" />
              </>
            )}

            {filteredOptions.length === 0 ? (
              <div className="py-5 text-center text-xs text-[#94a3b8] dark:text-slate-500">
                ไม่พบรายการที่ค้นหา
              </div>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = selectedSet.has(option.value);
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    data-multi-option="true"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onClick={() => {
                      if (!option.disabled) {
                        toggleOption(option.value);
                      }
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-[#e0f2fe]/55 dark:bg-sky-950/45 text-[#0369a1] dark:text-sky-200 font-medium'
                        : isHighlighted
                          ? 'bg-[#f1f5f9] dark:bg-slate-800 text-[#0f172a] dark:text-white'
                          : 'text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-white'
                    }`}
                  >
                    {/* Checkbox (matches design.md & DocumentTable checkbox) */}
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? 'bg-[#0284c7] border-[#0284c7] text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 group-hover:border-[#0284c7]'
                      }`}
                    >
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </span>

                    {/* Label / Chip / Dot */}
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {option.icon && (
                        <span className="shrink-0 flex items-center">
                          {option.icon}
                        </span>
                      )}

                      {option.chipStyle ? (
                        <span
                          className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] text-[11.5px] font-semibold border shrink-0 leading-tight"
                          style={{
                            backgroundColor: option.chipStyle.bg,
                            color: option.chipStyle.text,
                            borderColor: option.chipStyle.border,
                          }}
                        >
                          {option.label}
                        </span>
                      ) : (
                        <>
                          {option.dotColor && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: option.dotColor }}
                            />
                          )}
                          <span className="truncate">{option.label}</span>
                        </>
                      )}

                      {option.subLabel && (
                        <span
                          className={`text-[11.5px] truncate font-normal ${
                            isSelected
                              ? 'text-[#0369a1]/80 dark:text-sky-300/80'
                              : 'text-[#64748b] dark:text-slate-400'
                          }`}
                        >
                          {option.chipStyle ? option.subLabel : `• ${option.subLabel}`}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Popover Footer */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#f8fafc] dark:bg-slate-800/50 border-t border-[#f1f5f9] dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                if (isAllExplicitlySelected) {
                  onChange([]);
                } else {
                  onChange(enabledOptions.map((o) => o.value));
                }
              }}
              className="px-2 py-1 rounded-[6px] text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white hover:bg-[#f1f5f9] dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
            >
              {isAllExplicitlySelected ? 'ยกเลิกทั้งหมด' : 'เลือกทั้งหมด'}
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setIsOpen(false)}
              className="px-3 py-1 rounded-[6px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-xs font-medium shadow-2xs transition-colors cursor-pointer"
            >
              เสร็จสิ้น
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div
      ref={containerRef}
      className={`relative inline-block text-left ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {/* Floating Dropdown Trigger (design.md v2.0) */}
      <motion.button
        type="button"
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.99 }}
        onClick={() => {
          if (disabled) return;
          if (!isOpen) {
            updateMenuPosition();
            setSearchQuery('');
            setHighlightedIndex(-1);
            setIsOpen(true);
          } else {
            setIsOpen(false);
          }
        }}
        className={`relative w-full flex items-center justify-between gap-2 border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] cursor-pointer select-none ${
          isOpen
            ? 'ring-2 ring-sky-500/20 border-[#0284c7] bg-white dark:bg-slate-900 text-[#0f172a] dark:text-slate-100'
            : isFiltered
              ? 'bg-[#e0f2fe]/35 dark:bg-sky-950/35 border-[#0284c7]/45 dark:border-sky-700/70 hover:border-[#0284c7]/70 hover:bg-[#e0f2fe]/50 dark:hover:bg-sky-950/50 text-[#0f172a] dark:text-sky-100'
              : 'bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-700/80 hover:border-[#cbd5e1] dark:hover:border-slate-600 hover:bg-[#f8fafc]/70 dark:hover:bg-slate-800/60 text-[#334155] dark:text-slate-200'
        } ${sizeClasses} ${rightPaddingClass} ${triggerClassName}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || allLabel}
      >
        <div className="flex items-center gap-1.5 truncate min-w-0 flex-1">
          {leadingIcon && (
            <span
              className={`shrink-0 flex items-center transition-colors ${
                isFiltered || isOpen
                  ? 'text-[#0284c7] dark:text-sky-400'
                  : 'text-[#94a3b8] dark:text-slate-500'
              }`}
            >
              {leadingIcon}
            </span>
          )}

          {selectedOptions.length === 0 ? (
            <span className="truncate font-medium text-[#334155] dark:text-slate-200">
              {allLabel}
            </span>
          ) : selectedOptions.length === 1 ? (
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {selectedOptions[0].chipStyle ? (
                <>
                  <span
                    className="inline-flex items-center px-1.5 py-[1px] rounded-[5px] text-[11px] font-semibold border shrink-0 leading-snug"
                    style={{
                      backgroundColor: selectedOptions[0].chipStyle.bg,
                      color: selectedOptions[0].chipStyle.text,
                      borderColor: selectedOptions[0].chipStyle.border,
                    }}
                  >
                    {selectedOptions[0].label}
                  </span>
                  {selectedOptions[0].subLabel && (
                    <span className="truncate text-xs font-medium text-[#0f172a] dark:text-slate-100">
                      {selectedOptions[0].subLabel}
                    </span>
                  )}
                </>
              ) : (
                <>
                  {selectedOptions[0].dotColor && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: selectedOptions[0].dotColor }}
                    />
                  )}
                  <span className="truncate font-medium text-[#0f172a] dark:text-slate-100">
                    {selectedOptions[0].label}
                  </span>
                </>
              )}
            </div>
          ) : hasChipStyles ? (
            <div className="flex items-center gap-1 min-w-0 overflow-hidden">
              {selectedOptions.slice(0, 2).map((opt) => (
                <span
                  key={opt.value}
                  className="inline-flex items-center px-1.5 py-[1px] rounded-[5px] text-[11px] font-semibold border shrink-0 leading-snug"
                  style={
                    opt.chipStyle
                      ? {
                          backgroundColor: opt.chipStyle.bg,
                          color: opt.chipStyle.text,
                          borderColor: opt.chipStyle.border,
                        }
                      : undefined
                  }
                >
                  {opt.label}
                </span>
              ))}
              {selectedOptions.length > 2 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#0284c7] text-white font-mono text-[10.5px] font-semibold leading-none shrink-0">
                  +{selectedOptions.length - 2}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              {selectedOptions[0].dotColor && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: selectedOptions[0].dotColor }}
                />
              )}
              <span className="truncate font-medium text-[#0f172a] dark:text-slate-100">
                {selectedOptions[0].label}
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#e0f2fe] dark:bg-sky-900/70 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800 font-mono text-[10.5px] font-semibold leading-none shrink-0">
                +{selectedOptions.length - 1}
              </span>
            </div>
          )}
        </div>

        {/* Chevron indicator (positioned cleanly when clear button is also present) */}
        <ChevronDown
          size={14}
          strokeWidth={2}
          className={`shrink-0 transition-transform duration-200 ease-out ${
            isFiltered && !disabled ? 'absolute right-3 top-1/2 -translate-y-1/2' : ''
          } ${
            isOpen
              ? 'rotate-180 text-[#0284c7] dark:text-sky-400'
              : isFiltered
                ? 'text-[#0284c7]/80 dark:text-sky-400/80'
                : 'text-[#94a3b8] dark:text-slate-500'
          }`}
        />
      </motion.button>

      {/* Sibling Quick-Clear Button (avoids nesting <button> inside <button>) */}
      {isFiltered && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange([]);
          }}
          title={`ล้างตัวกรอง (${allLabel})`}
          aria-label={`ล้างตัวกรอง ${allLabel}`}
          className="absolute right-7.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[#0369a1]/70 hover:text-[#0369a1] hover:bg-sky-200/60 dark:text-sky-300/80 dark:hover:text-sky-200 dark:hover:bg-sky-900/60 transition-colors cursor-pointer"
        >
          <X size={12} strokeWidth={2.2} />
        </button>
      )}

      {/* Floating Dropdown Menu in Portal */}
      {mounted && createPortal(dropdownMenu, document.body)}
    </div>
  );
}
