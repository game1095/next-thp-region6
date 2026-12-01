'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { dropdownPopVariants } from '@/lib/animations';

export interface SelectOption {
  value: string | number;
  label: string;
  subLabel?: string;
  dotColor?: string;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string | number;
  onChange: (value: any) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  error?: boolean;
  size?: 'sm' | 'md';
  leadingIcon?: React.ReactNode;
  align?: 'left' | 'right';
  fullWidth?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  menuWidth?: string;
  placement?: 'bottom' | 'top' | 'auto';
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'เลือกรายการ...',
  disabled = false,
  className = '',
  triggerClassName = '',
  error = false,
  size = 'sm',
  leadingIcon,
  align = 'left',
  fullWidth = false,
  searchable,
  searchPlaceholder = 'ค้นหาตัวเลือก...',
  menuWidth,
  placement = 'auto',
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [resolvedPlacement, setResolvedPlacement] = useState<'bottom' | 'top'>('bottom');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  // Determine if search should be enabled (explicit true or when list is long)
  const isSearchable = searchable ?? options.length > 9;

  // Filter options based on search query
  const filteredOptions = useMemo(() => {
    if (!isSearchable || !searchQuery.trim()) {
      return options;
    }
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subLabel && opt.subLabel.toLowerCase().includes(q)) ||
        String(opt.value).toLowerCase().includes(q)
    );
  }, [options, isSearchable, searchQuery]);

  // Compute fixed viewport position so menu is never clipped by overflow-hidden containers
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
    } else if (spaceBelow < 260 && spaceAbove > spaceBelow) {
      nextPlacement = 'top';
    }

    setResolvedPlacement(nextPlacement);

    const minWidth = fullWidth ? rect.width : Math.max(rect.width, 200);
    const style: React.CSSProperties = {
      position: 'fixed',
      minWidth: `${minWidth}px`,
      maxWidth: `calc(100vw - 16px)`,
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

  // Smart placement & viewport tracking when open
  useEffect(() => {
    if (!isOpen) return;

    updateMenuPosition();
    setSearchQuery('');
    setHighlightedIndex(-1);

    const handleReposition = () => updateMenuPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen && isSearchable) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isSearchable]);

  // Handle click outside to close dropdown (checking both trigger & portaled menu)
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

  // Handle keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = prev < filteredOptions.length - 1 ? prev + 1 : 0;
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = prev > 0 ? prev - 1 : filteredOptions.length - 1;
          return next;
        });
      } else if (e.key === 'Enter') {
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          e.preventDefault();
          const targetOption = filteredOptions[highlightedIndex];
          if (!targetOption.disabled) {
            onChange(targetOption.value);
            setIsOpen(false);
          }
        }
      }
    }

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown, true);
    }
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, highlightedIndex, filteredOptions, onChange]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listboxRef.current) {
      const items = listboxRef.current.querySelectorAll('[role="option"]');
      const item = items[highlightedIndex] as HTMLElement;
      if (item) {
        item.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  // Size styling according to design.md
  // sm: py-1.5, text-xs
  // md: py-2, text-xs sm:text-sm
  const sizeClasses =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs rounded-[10px]'
      : 'px-3.5 py-2 text-xs sm:text-sm rounded-[10px]';

  const menuWidthClass = menuWidth || '';

  const placementOriginClass =
    resolvedPlacement === 'top' ? 'origin-bottom' : 'origin-top';

  const dropdownMenu = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          role="listbox"
          style={menuStyle}
          variants={dropdownPopVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className={`${placementOriginClass} z-[70] ${menuWidthClass} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-[0_12px_28px_0_rgba(15,23,42,0.09),0_4px_10px_0_rgba(15,23,42,0.04)] p-1.5`}
        >
          {/* Search Filter Header (Notion / Linear Style) */}
          {isSearchable && (
            <div className="relative mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500/30 focus:border-sky-500 transition-all"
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-0.5 rounded cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          {/* Options List Container */}
          <div ref={listboxRef} className="max-h-60 overflow-y-auto space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                ไม่พบรายการที่ค้นหา
              </div>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = String(option.value) === String(value);
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onClick={() => {
                      if (!option.disabled) {
                        onChange(option.value);
                        setIsOpen(false);
                      }
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold'
                        : isHighlighted
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      {option.icon ? (
                        <span className="shrink-0 flex items-center">{option.icon}</span>
                      ) : null}

                      {option.dotColor && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0 shadow-2xs"
                          style={{ backgroundColor: option.dotColor }}
                        />
                      )}

                      <span className="truncate">{option.label}</span>

                      {option.subLabel && (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate font-normal">
                          • {option.subLabel}
                        </span>
                      )}

                      {option.badge && <span className="shrink-0">{option.badge}</span>}
                    </div>

                    {isSelected && (
                      <Check
                        size={14}
                        strokeWidth={2.2}
                        className="text-sky-600 dark:text-sky-400 shrink-0"
                      />
                    )}
                  </button>
                );
              })
            )}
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
      {/* Trigger Button - Floating Dropdown Specification (design.md) */}
      <motion.button
        type="button"
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.99 }}
        onClick={() => {
          if (disabled) return;
          if (!isOpen) {
            updateMenuPosition();
          }
          setIsOpen((prev) => !prev);
        }}
        className={`w-full flex items-center justify-between gap-2.5 bg-white dark:bg-slate-900 border text-slate-800 dark:text-slate-100 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 focus:outline-none focus:ring-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] cursor-pointer select-none ${
          error
            ? 'border-[#ef4444] focus:ring-rose-500/20 focus:border-[#ef4444]'
            : 'border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 focus:ring-sky-500/20 focus:border-sky-500'
        } ${sizeClasses} ${triggerClassName}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 truncate min-w-0">
          {leadingIcon ? (
            <span className="text-slate-400 dark:text-slate-500 shrink-0 flex items-center">
              {leadingIcon}
            </span>
          ) : selectedOption?.icon ? (
            <span className="shrink-0 flex items-center">{selectedOption.icon}</span>
          ) : null}

          {selectedOption?.dotColor && (
            <span
              className="w-2 h-2 rounded-full shrink-0 shadow-2xs"
              style={{ backgroundColor: selectedOption.dotColor }}
            />
          )}

          <span
            className={`truncate ${
              selectedOption
                ? 'font-medium'
                : 'font-normal text-[#94a3b8] dark:text-slate-400'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>

          {selectedOption?.badge && <span className="shrink-0">{selectedOption.badge}</span>}
        </div>

        <ChevronDown
          size={14}
          strokeWidth={2}
          className={`text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ease-out ${
            isOpen ? 'rotate-180 text-sky-600 dark:text-sky-400' : ''
          }`}
        />
      </motion.button>

      {/* Modern Floating Dropdown Menu rendered in Portal (never clipped by overflow-hidden) */}
      {mounted && createPortal(dropdownMenu, document.body)}
    </div>
  );
}
