"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  useTable,
  tableFeatures,
  createColumnHelper,
  rowSortingFeature,
  rowPaginationFeature,
  type SortingState,
  type PaginationState,
  type Updater,
} from "@tanstack/react-table";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { doc_priority } from "@prisma/client";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileSearch,
  FileText,
  Globe,
  Inbox,
  Link as LinkIcon,
  Loader2,
  Paperclip,
  Phone,
  Pin,
  RotateCcw,
  ScanText,
  Search,
  User,
  X,
} from "lucide-react";
import {
  type GetPublicDocumentsFilter,
  type PublicDocumentItem,
  type PublicDocumentsQueryResult,
} from "@/actions/documents";
import {
  fetchPublicDocumentsQuery,
  publicDocumentsQueryKey,
  usePublicDocuments,
} from "@/hooks/usePublicDocuments";
import { stripHtml } from "@/lib/html-utils";
import { sanitizeHref, sanitizeRichHtml } from "@/lib/sanitize";
import {
  getTactileDeptStyle,
  getTactileDocTypeClass,
  UNIVERSAL_SEARCH_EVENT,
  type UniversalSearchEventDetail,
} from "./tactileTheme";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";

interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

interface DocTypeOption {
  id: number;
  name: string;
}

interface PublicDocumentColumnMeta {
  headerClassName?: string;
  cellClassName?: string;
}

export interface PublicDocumentsSectionProps {
  initialData: PublicDocumentsQueryResult;
  filterOptions: {
    departments: DepartmentOption[];
    docTypes: DocTypeOption[];
  };
  isCollapsed?: boolean;
  isFullscreen?: boolean;
  inBento?: boolean;
  bentoCompact?: boolean;
  sectionControls?: React.ReactNode;
}

// Stable module-level TanStack Table v9 features & column helper
const publicDocumentsTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
});

const columnHelper = createColumnHelper<
  typeof publicDocumentsTableFeatures,
  PublicDocumentItem
>();

const EMPTY_DOCUMENTS: PublicDocumentItem[] = [];

function renderPublicPdfSnippet(snippet: string, matchedTerms: string[]) {
  if (!snippet || matchedTerms.length === 0) return snippet;
  const escaped = matchedTerms
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return snippet;

  // Highlight cleanly at most once per unique term so 1-line snippets stay calm and readable
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = snippet.split(regex);
  const highlighted = new Set<string>();
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      const lower = part.toLowerCase();
      if (!highlighted.has(lower)) {
        highlighted.add(lower);
        return (
          <mark
            key={idx}
            className="rounded bg-[#FFD43B] px-0.5 font-bold text-[#18181B]"
          >
            {part}
          </mark>
        );
      }
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const PRIORITY_FILTER_OPTIONS: Array<{
  value: doc_priority;
  label: string;
  activeClass: string;
  inactiveClass: string;
  chipClass: string;
  iconName?: "urgent-bolt" | "very-urgent-flame" | "urgent-clock";
}> = [
  {
    value: "most_urgent",
    label: "ด่วนที่สุด",
    activeClass: "bg-[#FF3B30] text-white -rotate-1",
    inactiveClass: "bg-white text-[#18181B] hover:bg-[#FF3B30]/15",
    chipClass: "bg-[#FF3B30] text-white",
    iconName: "urgent-bolt",
  },
  {
    value: "very_urgent",
    label: "ด่วนมาก",
    activeClass: "bg-[#FB923C] text-[#18181B]",
    inactiveClass: "bg-white text-[#18181B] hover:bg-[#FB923C]/25",
    chipClass: "bg-[#FB923C] text-[#18181B]",
    iconName: "very-urgent-flame",
  },
  {
    value: "urgent",
    label: "ด่วน",
    activeClass: "bg-[#FFD43B] text-[#18181B]",
    inactiveClass: "bg-white text-[#18181B] hover:bg-[#FFD43B]/35",
    chipClass: "bg-[#FFD43B] text-[#18181B]",
    iconName: "urgent-clock",
  },
  {
    value: "normal",
    label: "ปกติ",
    activeClass: "bg-[#18181B] text-white",
    inactiveClass: "bg-white text-[#18181B] hover:bg-[#FAF8F5]",
    chipClass: "bg-[#FAF8F5] text-[#18181B]",
  },
];

const PRIORITY_META_MAP: Record<
  doc_priority,
  (typeof PRIORITY_FILTER_OPTIONS)[number]
> = Object.fromEntries(
  PRIORITY_FILTER_OPTIONS.map((opt) => [opt.value, opt]),
) as Record<doc_priority, (typeof PRIORITY_FILTER_OPTIONS)[number]>;

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function formatThaiDate(dateStr: string | null): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatFileSize(sizeKb: number | null): string {
  if (!sizeKb || sizeKb <= 0) return "";
  if (sizeKb >= 1024) {
    return `${(sizeKb / 1024).toFixed(1)} MB`;
  }
  return `${sizeKb} KB`;
}

function isPdfFile(file: {
  file_name?: string | null;
  file_url?: string | null;
}) {
  return (
    file.file_name?.toLowerCase().endsWith(".pdf") ||
    file.file_url?.toLowerCase().endsWith(".pdf")
  );
}

function TactilePriorityBadge({
  priority,
}: {
  priority: doc_priority | string | null | undefined;
}) {
  if (!priority || priority === "normal") return null;

  if (priority === "most_urgent") {
    return (
      <span className="inline-flex -rotate-2 items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FF3B30] px-2.5 py-0.5 font-display-prompt text-[11.5px] font-bold text-white shadow-[2px_2px_0px_#18181B] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-0">
        <TactileIcon name="urgent-bolt" size={14} />
        <span>ด่วนที่สุด!</span>
      </span>
    );
  }

  if (priority === "very_urgent") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FB923C] px-2.5 py-0.5 font-display-prompt text-[11.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <TactileIcon name="very-urgent-flame" size={14} />
        <span>ด่วนมาก</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FFD43B] px-2.5 py-0.5 font-display-prompt text-[11.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
      <TactileIcon name="urgent-clock" size={14} />
      <span>ด่วน</span>
    </span>
  );
}

interface TactileMultiSelectOption {
  value: string;
  label: string;
  badgeText?: string;
  badgeClass?: string;
  dotClass?: string;
}

/**
 * Tactile Pop Multi-Select Dropdown (landing.md V3.1)
 * Supports selecting multiple options with tactile checkboxes, color-coded stickers,
 * and portaled menu rendering so it is never clipped by overflow-hidden containers.
 */
function TactileMultiSelect({
  label,
  allLabel,
  values,
  options,
  onChange,
}: {
  label: string;
  allLabel: string;
  values: string[];
  options: TactileMultiSelectOption[];
  onChange: (nextVals: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const computeMenuPosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = Math.min(options.length * 42 + 108, 340);
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const width = Math.min(Math.max(rect.width, 250), window.innerWidth - 16);
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );

    return openUpward
      ? {
          bottom: window.innerHeight - rect.top + 8,
          left,
          width,
        }
      : {
          top: rect.bottom + 8,
          left,
          width,
        };
  }, [options.length]);

  const handleToggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const pos = computeMenuPosition();
    if (pos) {
      setMenuPos(pos);
      setOpen(true);
    }
  };

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleReposition = () => {
      const pos = computeMenuPosition();
      if (pos) setMenuPos(pos);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [open, computeMenuPosition]);

  const selectedSet = useMemo(() => new Set(values), [values]);
  const selectedOptions = useMemo(
    () => options.filter((o) => selectedSet.has(o.value)),
    [options, selectedSet],
  );
  const isFiltered = selectedOptions.length > 0;
  const hasBadges = options.some((o) => Boolean(o.badgeText));

  const toggleOption = (optValue: string) => {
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
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1.5 flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600">
        <span>{label}</span>
        {isFiltered && (
          <span className="rounded-md bg-[#18181B] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#FFD43B]">
            {selectedOptions.length}
          </span>
        )}
      </label>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 border-[#18181B] px-3.5 text-left text-[13px] font-bold text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_#18181B] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#18181B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
          isFiltered ? "bg-[#FEF08A]" : "bg-white hover:bg-[#FAF8F5]"
        }`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          {selectedOptions.length === 0 ? (
            <span className="truncate">{allLabel}</span>
          ) : selectedOptions.length === 1 ? (
            <>
              {selectedOptions[0].badgeText && (
                <span
                  className={`shrink-0 rounded-md border border-[#18181B] px-1.5 py-0.2 font-mono text-[10.5px] font-bold text-[#18181B] ${selectedOptions[0].badgeClass || "bg-white"}`}
                >
                  {selectedOptions[0].badgeText}
                </span>
              )}
              {!selectedOptions[0].badgeText && selectedOptions[0].dotClass && (
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full border border-[#18181B] ${selectedOptions[0].dotClass}`}
                />
              )}
              <span className="truncate">{selectedOptions[0].label}</span>
            </>
          ) : hasBadges ? (
            <>
              {selectedOptions.slice(0, 2).map((opt) => (
                <span
                  key={opt.value}
                  className={`shrink-0 rounded-md border border-[#18181B] px-1.5 py-0.2 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[1px_1px_0px_#18181B] ${opt.badgeClass || "bg-white"}`}
                >
                  {opt.badgeText || opt.label}
                </span>
              ))}
              {selectedOptions.length > 2 && (
                <span className="shrink-0 rounded-md bg-[#18181B] px-1.5 py-0.2 font-mono text-[10.5px] font-bold text-[#FFD43B]">
                  +{selectedOptions.length - 2}
                </span>
              )}
            </>
          ) : (
            <>
              {selectedOptions[0].dotClass && (
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full border border-[#18181B] ${selectedOptions[0].dotClass}`}
                />
              )}
              <span className="truncate">{selectedOptions[0].label}</span>
              <span className="shrink-0 rounded-md bg-[#18181B] px-1.5 py-0.2 font-mono text-[10.5px] font-bold text-[#FFD43B]">
                +{selectedOptions.length - 1}
              </span>
            </>
          )}
        </span>
        <ChevronDown
          size={15}
          strokeWidth={2.5}
          className={`shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[#FF3B30]" : ""
          }`}
        />
      </button>

      <LandingModalPortal>
        <AnimatePresence>
          {open && menuPos && (
            <motion.div
              ref={menuRef}
              role="listbox"
              aria-multiselectable={true}
              aria-label={label}
              data-landing-overlay="true"
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              style={{
                position: "fixed",
                top: menuPos.top,
                bottom: menuPos.bottom,
                left: menuPos.left,
                width: menuPos.width,
              }}
              className="font-body-thai z-[95] flex flex-col overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white shadow-[5px_5px_0px_#18181B]"
            >
              {/* Popover Header */}
              <div className="flex items-center justify-between gap-2 border-b-2 border-dashed border-[#E4E4E7] bg-[#FAF8F5] px-3 py-2">
                <span className="font-mono text-[11px] font-bold text-[#18181B]">
                  {isFiltered
                    ? `เลือกแล้ว ${selectedOptions.length} รายการ`
                    : "เลือกได้หลายรายการ"}
                </span>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => onChange([])}
                    className="cursor-pointer font-display-prompt text-[11.5px] font-bold text-[#FF3B30] hover:underline"
                  >
                    ล้างที่เลือก
                  </button>
                )}
              </div>

              {/* Scrollable Multi-Select Options */}
              <div className="max-h-60 space-y-1 overflow-y-auto p-1.5">
                <button
                  type="button"
                  role="option"
                  aria-selected={!isFiltered}
                  onClick={() => onChange([])}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition-colors ${
                    !isFiltered
                      ? "border-2 border-[#18181B] bg-[#18181B] font-bold text-white shadow-[2px_2px_0px_#FFD43B]"
                      : "border-2 border-transparent text-[#18181B] hover:bg-[#FAF8F5]"
                  }`}
                >
                  <span className="truncate">{allLabel}</span>
                  {!isFiltered && (
                    <Check
                      size={14}
                      strokeWidth={2.8}
                      className="shrink-0 text-[#FFD43B]"
                    />
                  )}
                </button>

                <div className="my-1 border-t border-dashed border-[#E4E4E7]" />

                {options.map((opt) => {
                  const selected = selectedSet.has(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => toggleOption(opt.value)}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition-colors ${
                        selected
                          ? "border-2 border-[#18181B] bg-[#FEF08A] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]"
                          : "border-2 border-transparent text-[#18181B] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border-2 border-[#18181B] transition-colors ${
                          selected
                            ? "bg-[#18181B] text-[#FFD43B] shadow-[1px_1px_0px_#18181B]"
                            : "bg-white text-transparent"
                        }`}
                      >
                        <Check size={11} strokeWidth={3.2} />
                      </span>

                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        {opt.badgeText && (
                          <span
                            className={`shrink-0 rounded-md border border-[#18181B] px-1.5 py-0.2 font-mono text-[10.5px] font-bold text-[#18181B] ${opt.badgeClass || "bg-white"}`}
                          >
                            {opt.badgeText}
                          </span>
                        )}
                        {!opt.badgeText && opt.dotClass && (
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full border border-[#18181B] ${opt.dotClass}`}
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Popover Footer */}
              <div className="flex items-center justify-between gap-2 border-t-2 border-[#18181B]/10 bg-[#FAF8F5] px-2.5 py-2">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedOptions.length === options.length) {
                      onChange([]);
                    } else {
                      onChange(options.map((o) => o.value));
                    }
                  }}
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11.5px] font-bold text-neutral-600 transition-colors hover:bg-white hover:text-[#18181B]"
                >
                  {selectedOptions.length === options.length
                    ? "ยกเลิกทั้งหมด"
                    : "เลือกทั้งหมด"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#18181B] px-3 py-1 font-display-prompt text-[11.5px] font-bold text-white hover:bg-[#FF3B30]"
                >
                  <span>เสร็จสิ้น</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </LandingModalPortal>
    </div>
  );
}

/**
 * Landing Page Public Documents Section — Express Parcel Feed (landing.md V3.1 Section 4.3)
 * Powered by TanStack Query v5 + TanStack Table v9
 * Renders documents as Tactile Express Parcel Cards (space-y-4) instead of a rigid table,
 * with tilted urgent stickers, pastel doc type tags, cream date/code boxes, and PDF reader.
 */
export default function PublicDocumentsSection({
  initialData,
  filterOptions,
  isCollapsed = false,
  isFullscreen = false,
  inBento = false,
  bentoCompact = false,
  sectionControls,
}: PublicDocumentsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const queryClient = useQueryClient();

  // Filter states (multi-select for department, document type, and priority)
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [departmentCodes, setDepartmentCodes] = useState<string[]>([]);
  const [docTypeIds, setDocTypeIds] = useState<string[]>([]);
  const [priorities, setPriorities] = useState<doc_priority[]>([]);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // TanStack Table v9 states
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialData.pagination.limit || 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  // Reader & Multi-PDF Preview modal states
  const [selectedDoc, setSelectedDoc] = useState<PublicDocumentItem | null>(
    null,
  );
  const [pdfPreview, setPdfPreview] = useState<{
    doc: PublicDocumentItem;
    files: Array<{
      id?: number;
      file_name: string;
      file_url: string;
      file_size_kb?: number | null;
    }>;
    activeIndex: number;
    initialPage?: number;
  } | null>(null);

  // Listen for Hero Universal Search events
  useEffect(() => {
    const handleUniversalSearch = (event: Event) => {
      const detail = (event as CustomEvent<UniversalSearchEventDetail>).detail;
      if (!detail) return;
      if (detail.target === "documents" || detail.target === "all") {
        setKeyword(detail.query);
        setDebouncedKeyword(detail.query.trim());
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      }
    };
    window.addEventListener(UNIVERSAL_SEARCH_EVENT, handleUniversalSearch);
    return () =>
      window.removeEventListener(UNIVERSAL_SEARCH_EVENT, handleUniversalSearch);
  }, []);

  // Debounce keyword input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(keyword.trim());
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  // Close modals on Escape
  useEffect(() => {
    if (!selectedDoc && !pdfPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pdfPreview) {
          setPdfPreview(null);
        } else {
          setSelectedDoc(null);
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pdfPreview, selectedDoc]);

  const activeSort = sorting[0];
  const sortBy =
    activeSort &&
    ["doc_date", "doc_no", "title", "priority"].includes(activeSort.id)
      ? (activeSort.id as GetPublicDocumentsFilter["sortBy"])
      : undefined;
  const sortOrder: GetPublicDocumentsFilter["sortOrder"] = activeSort
    ? activeSort.desc
      ? "desc"
      : "asc"
    : "desc";

  // Normalize multi-select arrays for deterministic TanStack Query cache keys
  const normalizedDepartmentCodes = useMemo(
    () =>
      departmentCodes.length > 0 ? [...departmentCodes].sort() : undefined,
    [departmentCodes],
  );
  const normalizedDocTypeIds = useMemo(() => {
    if (docTypeIds.length === 0) return undefined;
    const nums = docTypeIds
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0)
      .sort((a, b) => a - b);
    return nums.length > 0 ? nums : undefined;
  }, [docTypeIds]);
  const normalizedPriorities = useMemo(
    () => (priorities.length > 0 ? [...priorities].sort() : undefined),
    [priorities],
  );

  // Build TanStack Query filter object
  const queryFilters: GetPublicDocumentsFilter = useMemo(
    () => ({
      keyword: debouncedKeyword || undefined,
      recipientScope: "ALL",
      departmentCodes: normalizedDepartmentCodes,
      docTypeIds: normalizedDocTypeIds,
      priorities: normalizedPriorities,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      sortBy,
      sortOrder,
    }),
    [
      debouncedKeyword,
      normalizedDepartmentCodes,
      normalizedDocTypeIds,
      normalizedPriorities,
      startDate,
      endDate,
      pagination.pageIndex,
      pagination.pageSize,
      sortBy,
      sortOrder,
    ],
  );

  const isDefaultQuery =
    !debouncedKeyword &&
    departmentCodes.length === 0 &&
    docTypeIds.length === 0 &&
    priorities.length === 0 &&
    !startDate &&
    !endDate &&
    pagination.pageIndex === 0 &&
    pagination.pageSize === (initialData.pagination.limit || 10) &&
    sorting.length === 0;

  // Primary TanStack Query v5 hook
  const { data, isPending, isFetching, isPlaceholderData } = usePublicDocuments(
    queryFilters,
    isDefaultQuery ? initialData : undefined,
  );

  const documentsList = data?.documents ?? EMPTY_DOCUMENTS;
  const totalCount = data?.pagination?.total ?? 0;
  const totalPages = Math.max(1, data?.pagination?.totalPages ?? 1);
  const currentPage = pagination.pageIndex + 1;

  // TanStack Query v5: Prefetch next page for instant pagination
  useEffect(() => {
    if (currentPage < totalPages) {
      const nextFilters: GetPublicDocumentsFilter = {
        ...queryFilters,
        page: currentPage + 1,
      };
      queryClient.prefetchQuery({
        queryKey: publicDocumentsQueryKey(nextFilters),
        queryFn: () => fetchPublicDocumentsQuery(nextFilters),
        staleTime: 1000 * 30,
      });
    }
  }, [currentPage, totalPages, queryFilters, queryClient]);

  // Handlers
  const handlePaginationChange = useCallback(
    (updater: Updater<PaginationState>) => {
      setPagination((prev) =>
        typeof updater === "function" ? updater(prev) : updater,
      );
    },
    [],
  );

  const handleSortingChange = useCallback((updater: Updater<SortingState>) => {
    setSorting((prev) =>
      typeof updater === "function" ? updater(prev) : updater,
    );
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const handleOpenFirstPdf = useCallback((doc: PublicDocumentItem) => {
    const pdfFiles = doc.document_files.filter(isPdfFile);
    if (pdfFiles.length > 0) {
      setPdfPreview({
        doc,
        files: pdfFiles,
        activeIndex: 0,
      });
    } else {
      setSelectedDoc(doc);
    }
  }, []);

  const handleOpenMatchedPdfPage = useCallback(
    (doc: PublicDocumentItem, targetPage?: number) => {
      const match = doc.pdf_match;
      if (!match) return;
      const page = targetPage ?? match.pageNumber;
      const pdfFiles = doc.document_files.filter(isPdfFile);
      const matchedIdx = pdfFiles.findIndex(
        (f) => f.file_url === match.fileUrl || f.file_name === match.fileName,
      );
      if (matchedIdx >= 0) {
        setPdfPreview({
          doc,
          files: pdfFiles,
          activeIndex: matchedIdx,
          initialPage: page,
        });
      } else {
        const mergedFiles = [
          {
            id: -1,
            file_name: match.fileName,
            file_url: match.fileUrl,
            file_size_kb: null,
          },
          ...pdfFiles,
        ];
        setPdfPreview({
          doc,
          files: mergedFiles,
          activeIndex: 0,
          initialPage: page,
        });
      }
    },
    [],
  );

  const advancedFilterCount = (startDate ? 1 : 0) + (endDate ? 1 : 0);

  const totalActiveFilterCount =
    advancedFilterCount +
    (debouncedKeyword ? 1 : 0) +
    docTypeIds.length +
    departmentCodes.length +
    priorities.length;

  const handleTogglePriority = useCallback((target: doc_priority) => {
    setPriorities((prev) => {
      const nextSet = new Set(prev);
      if (nextSet.has(target)) {
        nextSet.delete(target);
      } else {
        nextSet.add(target);
      }
      return PRIORITY_FILTER_OPTIONS.map((o) => o.value).filter((v) =>
        nextSet.has(v),
      );
    });
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, []);

  const handleResetFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setDepartmentCodes([]);
    setDocTypeIds([]);
    setPriorities([]);
    setStartDate("");
    setEndDate("");
    setSorting([]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const docTypeSelectOptions = useMemo<TactileMultiSelectOption[]>(() => {
    return filterOptions.docTypes.map((dt) => {
      const normalized = dt.name.trim();
      let dotClass = "bg-[#FAF8F5]";
      if (normalized.includes("บันทึก")) dotClass = "bg-[#38BDF8]";
      else if (normalized.includes("คำสั่ง")) dotClass = "bg-[#C084FC]";
      else if (normalized.includes("ระเบียบ")) dotClass = "bg-[#34D399]";
      else if (normalized.includes("เวียน") || normalized.includes("ประกาศ"))
        dotClass = "bg-[#FFD43B]";
      return {
        value: String(dt.id),
        label: dt.name,
        dotClass,
      };
    });
  }, [filterOptions.docTypes]);

  const departmentSelectOptions = useMemo<TactileMultiSelectOption[]>(() => {
    return filterOptions.departments.map((dept) => {
      const style = getTactileDeptStyle(dept.code);
      return {
        value: dept.code,
        label: dept.name,
        badgeText: dept.code,
        badgeClass: style.bg,
      };
    });
  }, [filterOptions.departments]);

  const activeFilterGroups = useMemo(() => {
    type ActiveChip = {
      key: string;
      label: string;
      chipClass?: string;
      badgeText?: string;
      badgeClass?: string;
      iconName?: "urgent-bolt" | "very-urgent-flame" | "urgent-clock";
      onRemove: () => void;
    };

    const groups: Array<{
      id: string;
      label: string;
      chips: ActiveChip[];
    }> = [];

    if (debouncedKeyword) {
      groups.push({
        id: "keyword",
        label: "คำค้นหา",
        chips: [
          {
            key: "keyword",
            label: `"${debouncedKeyword}"`,
            chipClass: "bg-white text-[#18181B]",
            onRemove: () => {
              setKeyword("");
              setDebouncedKeyword("");
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
          },
        ],
      });
    }

    if (departmentCodes.length > 0) {
      groups.push({
        id: "departments",
        label: "ส่วนงาน",
        chips: departmentCodes.map((code) => {
          const dept = filterOptions.departments.find((d) => d.code === code);
          const deptStyle = getTactileDeptStyle(code);
          return {
            key: `dept-${code}`,
            label: dept ? dept.name : code,
            badgeText: code,
            badgeClass: deptStyle.bg,
            chipClass: "bg-white text-[#18181B]",
            onRemove: () => {
              setDepartmentCodes((prev) => prev.filter((c) => c !== code));
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
          };
        }),
      });
    }

    if (docTypeIds.length > 0) {
      groups.push({
        id: "docTypes",
        label: "ประเภท",
        chips: docTypeIds.map((idStr) => {
          const dt = filterOptions.docTypes.find((t) => String(t.id) === idStr);
          const dtName = dt?.name || idStr;
          return {
            key: `docType-${idStr}`,
            label: dtName,
            chipClass: getTactileDocTypeClass(dtName),
            onRemove: () => {
              setDocTypeIds((prev) => prev.filter((id) => id !== idStr));
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
          };
        }),
      });
    }

    if (priorities.length > 0) {
      groups.push({
        id: "priorities",
        label: "ชั้นความเร็ว",
        chips: priorities.map((pVal) => {
          const meta = PRIORITY_META_MAP[pVal];
          return {
            key: `priority-${pVal}`,
            label: meta?.label || pVal,
            chipClass: meta?.chipClass || "bg-[#FEF08A] text-[#18181B]",
            iconName: meta?.iconName,
            onRemove: () => {
              setPriorities((prev) => prev.filter((p) => p !== pVal));
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
          };
        }),
      });
    }

    if (startDate || endDate) {
      groups.push({
        id: "date",
        label: "ช่วงวันที่",
        chips: [
          {
            key: "date",
            label: `${startDate ? formatThaiDate(startDate) : "เริ่มต้น"} – ${endDate ? formatThaiDate(endDate) : "ปัจจุบัน"}`,
            chipClass: "bg-[#FEF08A] text-[#18181B]",
            onRemove: () => {
              setStartDate("");
              setEndDate("");
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
          },
        ],
      });
    }

    return groups;
  }, [
    debouncedKeyword,
    departmentCodes,
    docTypeIds,
    endDate,
    filterOptions.departments,
    filterOptions.docTypes,
    priorities,
    startDate,
  ]);

  // Tactile Postal Data Table v9 Column Definitions (5 crisp columns)
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("doc_date", {
          id: "doc_date",
          header: () => <span>เลขที่ / วันที่</span>,
          enableSorting: true,
          cell: ({ row }) => {
            const doc = row.original;
            return (
              <div className="flex flex-col items-start gap-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#18181B] bg-[#FAF8F5] px-2.5 py-1 font-mono text-[11.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                  {doc.is_pinned && (
                    <span
                      title="เอกสารปักหมุด"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#FF3B30] text-white"
                    >
                      <Pin size={9.5} strokeWidth={2.6} />
                    </span>
                  )}
                  <span className="max-w-[120px] truncate">
                    {doc.doc_no || "ไม่ระบุเลขที่"}
                  </span>
                </div>
                <span className="pl-0.5 font-mono text-[11.5px] font-semibold text-neutral-500">
                  {formatThaiDate(doc.doc_date)}
                </span>
              </div>
            );
          },
          meta: {
            headerClassName:
              "py-3.5 pl-5 pr-3 text-left w-[172px] whitespace-nowrap",
            cellClassName: "py-4 pl-5 pr-3 align-top whitespace-nowrap",
          } satisfies PublicDocumentColumnMeta,
        }),

        columnHelper.accessor("title", {
          id: "title",
          header: () => <span>เรื่อง / รายละเอียดเอกสาร</span>,
          enableSorting: true,
          cell: ({ row }) => {
            const doc = row.original;
            const excerpt = stripHtml(doc.content);
            const fileCount = doc.document_files?.length || 0;
            const linkCount = doc.document_links?.length || 0;

            return (
              <div className="min-w-[260px] space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <TactilePriorityBadge priority={doc.priority} />
                  {doc.document_types?.name && (
                    <span
                      className={`inline-flex items-center rounded-lg border-2 border-[#18181B] px-2 py-0.5 text-[11px] font-bold ${getTactileDocTypeClass(doc.document_types.name)}`}
                    >
                      {doc.document_types.name}
                    </span>
                  )}
                  {fileCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#18181B]/25 bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-semibold text-neutral-700">
                      <Paperclip
                        size={11}
                        strokeWidth={2.4}
                        className="shrink-0"
                      />
                      <span>{fileCount} ไฟล์</span>
                    </span>
                  )}
                  {linkCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#18181B]/25 bg-[#38BDF8]/20 px-2 py-0.5 text-[11px] font-semibold text-[#18181B]">
                      <LinkIcon
                        size={11}
                        strokeWidth={2.4}
                        className="shrink-0"
                      />
                      <span>{linkCount} ลิงก์</span>
                    </span>
                  )}
                </div>

                <p className="font-display-prompt line-clamp-2 text-[15.5px] font-bold leading-[1.4] text-[#18181B] transition-colors group-hover:text-[#FF3B30]">
                  {doc.title}
                </p>

                {doc.pdf_match ? (
                  <div className="mt-1 flex flex-col gap-1 rounded-xl border border-[#18181B]/15 bg-[#FEF08A]/50 px-2.5 py-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenMatchedPdfPage(doc, doc.pdf_match!.pageNumber);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-white transition-colors hover:bg-[#FF3B30]"
                        title={`เปิดไฟล์ ${doc.pdf_match.fileName} ตรงหน้า ${doc.pdf_match.pageNumber}`}
                      >
                        <FileSearch size={11} strokeWidth={2.3} />
                        <span>หน้า {doc.pdf_match.pageNumber}</span>
                      </button>

                      {(() => {
                        const otherPages = (doc.pdf_match.matchedPages || []).filter(
                          (p) => p !== doc.pdf_match!.pageNumber,
                        );
                        if (otherPages.length === 0) return null;
                        return (
                          <>
                            {otherPages.slice(0, 2).map((p) => (
                              <button
                                key={p}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenMatchedPdfPage(doc, p);
                                }}
                                className="inline-flex cursor-pointer items-center rounded-md border border-[#18181B]/20 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B]"
                                title={`เปิดหน้า ${p}`}
                              >
                                หน้า {p}
                              </button>
                            ))}
                            {otherPages.length > 2 && (
                              <span className="font-mono text-[10px] font-bold text-neutral-500">
                                +{otherPages.length - 2} หน้า
                              </span>
                            )}
                          </>
                        );
                      })()}

                      {doc.pdf_match.usedOcr && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#6B21A8]">
                          <ScanText size={10} />
                          <span>OCR</span>
                        </span>
                      )}
                    </div>
                    {doc.pdf_match.snippet && (
                      <p className="line-clamp-1 text-[12px] leading-snug text-[#18181B]/85">
                        {renderPublicPdfSnippet(
                          doc.pdf_match.snippet,
                          doc.pdf_match.matchedTerms,
                        )}
                      </p>
                    )}
                  </div>
                ) : (
                  excerpt && (
                    <p className="line-clamp-1 text-[13px] leading-[1.5] text-neutral-600">
                      {excerpt}
                    </p>
                  )
                )}
              </div>
            );
          },
          meta: {
            headerClassName: "py-3.5 px-3 text-left",
            cellClassName: "py-4 px-3 align-top",
          } satisfies PublicDocumentColumnMeta,
        }),

        columnHelper.display({
          id: "department",
          header: () => <span>ส่วนงาน</span>,
          enableSorting: false,
          cell: ({ row }) => {
            const dept = row.original.departments;
            if (!dept) {
              return (
                <span className="font-mono text-xs text-neutral-400">-</span>
              );
            }
            const deptStyle = getTactileDeptStyle(dept.code);
            return (
              <div className="flex flex-col items-start gap-1">
                <span
                  className={`inline-flex items-center rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] ${deptStyle.bg}`}
                >
                  {dept.code}
                </span>
                <span className="line-clamp-1 max-w-[144px] text-[11.5px] font-medium text-neutral-600">
                  {dept.name}
                </span>
              </div>
            );
          },
          meta: {
            headerClassName:
              "py-3.5 px-3 text-left w-[180px] whitespace-nowrap",
            cellClassName: "py-4 px-3 align-top",
          } satisfies PublicDocumentColumnMeta,
        }),

        columnHelper.display({
          id: "actions",
          header: () => <span className="block text-right">ดำเนินการ</span>,
          enableSorting: false,
          cell: ({ row }) => {
            const doc = row.original;
            const pdfFiles = doc.document_files.filter(isPdfFile);

            return (
              <div
                className="flex items-center justify-end gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {pdfFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleOpenFirstPdf(doc)}
                    title={`เปิดอ่าน PDF (${pdfFiles[0].file_name})`}
                    className="tactile-btn-xs relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#34D399]/35 text-[#18181B] hover:bg-[#34D399] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                  >
                    <FileText size={15} strokeWidth={2.3} />
                    {pdfFiles.length > 1 && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border border-[#18181B] bg-[#FFD43B] px-1 font-mono text-[9.5px] font-bold text-[#18181B]">
                        {pdfFiles.length}
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedDoc(doc)}
                  className="tactile-btn-xs inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl bg-white px-3 font-display-prompt text-[12.5px] font-bold text-[#18181B] group-hover:bg-[#FF3B30] group-hover:text-white hover:!bg-[#FF3B30] hover:!text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                >
                  <span>เปิดดู</span>
                  <ArrowUpRight size={14} strokeWidth={2.5} />
                </button>
              </div>
            );
          },
          meta: {
            headerClassName:
              "py-3.5 pl-3 pr-5 text-right w-[148px] whitespace-nowrap",
            cellClassName:
              "py-4 pl-3 pr-5 align-top text-right whitespace-nowrap",
          } satisfies PublicDocumentColumnMeta,
        }),
      ]),
    [handleOpenFirstPdf, handleOpenMatchedPdfPage],
  );

  const table = useTable({
    features: publicDocumentsTableFeatures,
    data: documentsList,
    columns,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    manualSorting: true,
    rowCount: totalCount,
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: handlePaginationChange,
    onSortingChange: handleSortingChange,
  });

  const rows = table.getRowModel().rows;

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  }, [currentPage, totalPages]);

  const startRowNumber =
    totalCount === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const endRowNumber = Math.min(
    totalCount,
    (pagination.pageIndex + 1) * pagination.pageSize,
  );

  return (
    <section
      id="public-documents"
      aria-label="ระบบสารบรรณ"
      className={
        isFullscreen
          ? "relative isolate z-0 w-full max-w-none"
          : inBento
            ? "relative isolate z-0 flex h-full w-full flex-col scroll-mt-24"
            : "relative isolate z-0 mx-auto w-full max-w-7xl scroll-mt-24 px-3 sm:px-6"
      }
    >
      {/* Cohesive Tactile Section Shell (Mint Fresh Ribbon) */}
      <div
        className={`overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[5px_5px_0px_#18181B] sm:rounded-[36px] sm:shadow-[6px_6px_0px_#18181B] ${
          inBento && !isFullscreen ? "flex h-full flex-col" : ""
        }`}
      >
        <div
          aria-hidden="true"
          className="h-2.5 w-full shrink-0 border-b-2 border-[#18181B] bg-[#34D399]"
        />

        <div
          className={
            isCollapsed
              ? bentoCompact
                ? "p-4 sm:px-6 sm:py-5"
                : "p-4 sm:px-8 sm:py-6 lg:px-10"
              : bentoCompact
                ? "flex flex-1 flex-col p-4 sm:p-6"
                : "p-4 sm:p-8 lg:p-10"
          }
        >
          {/* Section Header */}
          <div
            className={`flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between ${
              isCollapsed ? "" : "mb-5 sm:mb-6"
            }`}
          >
            <div className="space-y-2 sm:space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <span className="tactile-sticker inline-flex -rotate-1 items-center gap-1.5 rounded-xl bg-[#34D399] px-3 py-1.5 font-mono text-[11px] font-bold tracking-wide text-[#18181B] sm:text-xs">
                  <TactileIcon name="circular" size={16} />
                  <span>DOCUMENTS</span>
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[11.5px]">
                  <span className="h-2 w-2 rounded-full bg-[#FF3B30]" />
                  <span>พบ {totalCount.toLocaleString("th-TH")} ฉบับ</span>
                </span>
              </div>

              <h2
                className={`font-display-prompt font-extrabold leading-[1.2] tracking-[-0.015em] text-[#18181B] ${
                  bentoCompact
                    ? "text-[22px] sm:text-[26px]"
                    : "text-[24px] sm:text-[36px]"
                }`}
              >
                ระบบสารบรรณ
              </h2>

              {!isCollapsed && (
                <p className="max-w-2xl text-[14px] leading-[1.55] text-neutral-600 sm:text-[15.5px]">
                  ติดตามหนังสือเวียนแจ้งทุกที่ทำการ คำสั่ง ระเบียบ
                  และบันทึกข้อความล่าสุด
                </p>
              )}
            </div>

            {sectionControls && (
              <div className="flex shrink-0 items-center gap-2 self-start">
                {sectionControls}
              </div>
            )}
          </div>

          <AnimatePresence initial={false}>
            {!isCollapsed && (
              <motion.div
                key="public-documents-body"
                initial={
                  prefersReducedMotion ? false : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, height: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.26,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="-mx-2 -mb-2 overflow-hidden px-2 pb-2"
              >
                {/* Distinct Filter & Search Control Console (Dark Header + Warm Tinted Body) */}
                <div className="overflow-hidden rounded-[22px] border-2 border-[#18181B] bg-[#F3EFE6] shadow-[3px_3px_0px_#18181B] sm:rounded-[24px]">
                  {/* Console Header Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-[#18181B] bg-[#18181B] px-4 py-3 text-white sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/95">
                        <TactileIcon name="filter-deck" size={16} />
                      </span>
                      <span className="font-display-prompt text-[13.5px] font-bold tracking-wide">
                        ตัวกรองและค้นหาเอกสาร
                      </span>
                      {totalActiveFilterCount > 0 && (
                        <span className="rounded-full bg-[#FFD43B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B]">
                          ใช้งาน {totalActiveFilterCount} ตัวกรอง
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAdvancedFilters((prev) => !prev)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-[12px] font-bold transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/50 ${
                          showAdvancedFilters || advancedFilterCount > 0
                            ? "border-[#FFD43B] bg-[#FFD43B] text-[#18181B]"
                            : "border-white/25 bg-white/10 text-white hover:border-[#FFD43B] hover:bg-[#FFD43B] hover:text-[#18181B]"
                        }`}
                      >
                        <Calendar size={13} strokeWidth={2.5} />
                        <span>กรองช่วงวันที่</span>
                        {advancedFilterCount > 0 && (
                          <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#FF3B30] px-1 font-mono text-[10px] font-bold text-white">
                            {advancedFilterCount}
                          </span>
                        )}
                      </button>

                      {totalActiveFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#FF3B30] bg-[#FF3B30] px-3 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-white hover:text-[#18181B]"
                        >
                          <RotateCcw size={12.5} strokeWidth={2.5} />
                          <span>ล้างทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Console Controls Body */}
                  <div className="space-y-3.5 p-4 sm:p-5">
                    {/* Row 1: Unified Tactile Search + Document Type Dropdown + Department Dropdown */}
                    <div
                      className={
                        bentoCompact
                          ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                          : "grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12"
                      }
                    >
                      <div
                        className={
                          bentoCompact
                            ? "sm:col-span-2"
                            : "sm:col-span-2 lg:col-span-6"
                        }
                      >
                        <label
                          htmlFor="public-docs-search"
                          className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                        >
                          ค้นหาเอกสาร
                        </label>
                        <div className="relative">
                          <Search
                            size={16}
                            strokeWidth={2.4}
                            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#18181B]"
                          />
                          <input
                            id="public-docs-search"
                            type="text"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="ค้นหาเลขที่หนังสือ, ชื่อเรื่อง, หรือข้อความในไฟล์ PDF..."
                            aria-label="ค้นหาเอกสารและหนังสือเวียน"
                            className="h-11 w-full rounded-2xl border-2 border-[#18181B] bg-white pr-9 pl-10 text-[13.5px] font-medium text-[#18181B] shadow-[3px_3px_0px_#18181B] placeholder:text-neutral-500 transition-colors focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                          />
                          {keyword && (
                            <button
                              type="button"
                              onClick={() => {
                                setKeyword("");
                                setDebouncedKeyword("");
                                setPagination((p) => ({ ...p, pageIndex: 0 }));
                              }}
                              aria-label="ล้างคำค้นหา"
                              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-500 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                            >
                              <X size={14} strokeWidth={2.4} />
                            </button>
                          )}
                        </div>
                      </div>

                      {filterOptions.docTypes.length > 0 && (
                        <div className={bentoCompact ? "" : "lg:col-span-3"}>
                          <TactileMultiSelect
                            label="ประเภทเอกสาร"
                            allLabel="ทุกประเภทเอกสาร"
                            values={docTypeIds}
                            options={docTypeSelectOptions}
                            onChange={(vals) => {
                              setDocTypeIds(vals);
                              setPagination((p) => ({ ...p, pageIndex: 0 }));
                            }}
                          />
                        </div>
                      )}

                      {filterOptions.departments.length > 0 && (
                        <div className={bentoCompact ? "" : "lg:col-span-3"}>
                          <TactileMultiSelect
                            label="ส่วนงาน"
                            allLabel="ทุกส่วนงาน"
                            values={departmentCodes}
                            options={departmentSelectOptions}
                            onChange={(vals) => {
                              setDepartmentCodes(vals);
                              setPagination((p) => ({ ...p, pageIndex: 0 }));
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Row 2: Tactile Multi-Select Urgency Sticker Pills (landing.md §4.1 & §4.3) */}
                    <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#18181B]/12 pt-3">
                      <span className="mr-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                        <span>ชั้นความเร็ว:</span>
                        {priorities.length > 0 && (
                          <span className="rounded-md bg-[#18181B] px-1.5 py-0.2 text-[10px] font-bold text-[#FFD43B]">
                            {priorities.length}
                          </span>
                        )}
                      </span>

                      <button
                        type="button"
                        aria-pressed={priorities.length === 0}
                        onClick={() => {
                          if (priorities.length > 0) {
                            setPriorities([]);
                            setPagination((p) => ({ ...p, pageIndex: 0 }));
                          }
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#18181B] px-3 py-1.5 font-display-prompt text-[12px] font-bold shadow-[2px_2px_0px_#18181B] transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0px_#18181B] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#18181B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          priorities.length === 0
                            ? "bg-[#18181B] text-white"
                            : "bg-white text-[#18181B] hover:bg-[#FAF8F5]"
                        }`}
                      >
                        <span>ทั้งหมด</span>
                      </button>

                      {PRIORITY_FILTER_OPTIONS.map((opt) => {
                        const isActive = priorities.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => handleTogglePriority(opt.value)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#18181B] px-3 py-1.5 font-display-prompt text-[12px] font-bold shadow-[2px_2px_0px_#18181B] transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:rotate-0 hover:shadow-[3px_3px_0px_#18181B] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#18181B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                              isActive ? opt.activeClass : opt.inactiveClass
                            }`}
                          >
                            {opt.iconName ? (
                              <TactileIcon name={opt.iconName} size={13.5} />
                            ) : (
                              <span
                                aria-hidden="true"
                                className={`h-2 w-2 rounded-full border border-[#18181B] ${
                                  isActive ? "bg-[#34D399]" : "bg-neutral-400"
                                }`}
                              />
                            )}
                            <span>{opt.label}</span>
                            {isActive && (
                              <Check
                                size={12.5}
                                strokeWidth={3}
                                className="shrink-0"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Row 3: Collapsible Date Range Filter Drawer */}
                    <AnimatePresence initial={false}>
                      {showAdvancedFilters && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{
                            duration: 0.22,
                            ease: [0.34, 1.56, 0.64, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <div className="mt-1 grid grid-cols-1 gap-3.5 rounded-2xl border-2 border-[#18181B] bg-white p-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="doc-start-date"
                                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                              >
                                ตั้งแต่วันที่
                              </label>
                              <input
                                id="doc-start-date"
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                  setStartDate(e.target.value);
                                  setPagination((p) => ({
                                    ...p,
                                    pageIndex: 0,
                                  }));
                                }}
                                className="h-11 w-full rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] px-3 text-[13px] font-semibold text-[#18181B] shadow-[3px_3px_0px_#18181B] focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="doc-end-date"
                                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                              >
                                ถึงวันที่
                              </label>
                              <input
                                id="doc-end-date"
                                type="date"
                                value={endDate}
                                onChange={(e) => {
                                  setEndDate(e.target.value);
                                  setPagination((p) => ({
                                    ...p,
                                    pageIndex: 0,
                                  }));
                                }}
                                className="h-11 w-full rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] px-3 text-[13px] font-semibold text-[#18181B] shadow-[3px_3px_0px_#18181B] focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                              />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Dedicated Active Filters Summary Bar (Separated from Filter Console per landing.md) */}
                <AnimatePresence initial={false}>
                  {activeFilterGroups.length > 0 && (
                    <motion.div
                      key="active-filters-bar"
                      initial={
                        prefersReducedMotion
                          ? false
                          : { opacity: 0, y: -6, height: 0 }
                      }
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -6, height: 0 }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.2,
                        ease: [0.34, 1.56, 0.64, 1],
                      }}
                      className="-mx-1 overflow-hidden px-1 pb-1"
                    >
                      <div className="mt-3.5 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B]">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#18181B]/15 bg-[#FEFCE8] px-3.5 py-2 sm:px-4">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FFD43B] px-2 py-0.5 font-display-prompt text-[11.5px] font-extrabold text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]">
                              <span>กำลังกรอง</span>
                            </span>
                            <span className="font-mono text-[11.5px] font-bold text-neutral-600">
                              {totalActiveFilterCount} เงื่อนไข
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={handleResetFilters}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#18181B] bg-white px-2.5 py-0.5 font-display-prompt text-[11.5px] font-bold text-[#FF3B30] shadow-[1.5px_1.5px_0px_#18181B] transition-colors hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                          >
                            <RotateCcw size={11.5} strokeWidth={2.5} />
                            <span>ล้างตัวกรองทั้งหมด</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-3 sm:px-4">
                          {activeFilterGroups.map((group) => (
                            <div
                              key={group.id}
                              className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#18181B]/15 bg-[#FAF8F5] px-2.5 py-1.5"
                            >
                              <span className="border-r border-[#18181B]/15 pr-2 font-mono text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                                {group.label}
                              </span>
                              {group.chips.map((chip) => (
                                <span
                                  key={chip.key}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[#18181B] px-2 py-0.5 text-[12px] font-bold shadow-[1.5px_1.5px_0px_#18181B] ${chip.chipClass || "bg-[#FEF08A] text-[#18181B]"}`}
                                >
                                  {chip.badgeText && (
                                    <span
                                      className={`rounded border border-[#18181B] px-1 py-0.2 font-mono text-[10px] font-bold text-[#18181B] ${chip.badgeClass || "bg-white"}`}
                                    >
                                      {chip.badgeText}
                                    </span>
                                  )}
                                  {chip.iconName && (
                                    <TactileIcon
                                      name={chip.iconName}
                                      size={12.5}
                                    />
                                  )}
                                  <span>{chip.label}</span>
                                  <button
                                    type="button"
                                    onClick={chip.onRemove}
                                    aria-label={`ลบตัวกรอง ${chip.label}`}
                                    className="cursor-pointer rounded p-0.5 transition-colors hover:bg-[#18181B] hover:text-white"
                                  >
                                    <X size={11} strokeWidth={2.6} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Clear Visual Divider & Document Feed Header */}
                <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFD43B] shadow-[2px_2px_0px_#18181B]">
                      <TactileIcon name="airmail" size={19} />
                    </span>
                    <h3 className="font-display-prompt text-[16px] font-extrabold text-[#18181B] sm:text-[17px]">
                      รายการเอกสาร
                    </h3>
                    <span className="rounded-lg border border-[#18181B]/25 bg-white px-2.5 py-0.5 font-mono text-[11.5px] font-bold text-neutral-600">
                      แสดง {startRowNumber.toLocaleString("th-TH")}–
                      {endRowNumber.toLocaleString("th-TH")} จาก{" "}
                      {totalCount.toLocaleString("th-TH")} ฉบับ
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const isAsc =
                        sorting[0]?.id === "doc_date" &&
                        sorting[0]?.desc === false;
                      handleSortingChange([{ id: "doc_date", desc: isAsc }]);
                    }}
                    className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[12px] font-bold text-[#18181B] hover:bg-[#FEF08A]"
                  >
                    <ArrowUpDown size={13} strokeWidth={2.4} />
                    <span>
                      {sorting[0]?.id === "doc_date" && !sorting[0]?.desc
                        ? "เรียง: เก่าสุดก่อน"
                        : "เรียง: ล่าสุดก่อน"}
                    </span>
                  </button>
                </div>

                {/* Tactile Postal Data Table Surface (TanStack Table v9) */}
                <div className="relative overflow-hidden rounded-[24px] border-2 border-[#18181B] bg-white shadow-[4px_4px_0px_#18181B]">
                  {isFetching && !isPending && (
                    <div className="pointer-events-none absolute top-3 right-5 z-20 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFD43B] px-3 py-1 text-[11.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                      <Loader2 size={12.5} className="animate-spin" />
                      <span>กำลังอัปเดต...</span>
                    </div>
                  )}

                  {/* Desktop Tactile Data Table (>= 1024px, switches to Tactile Cards in Bento Compact tiles) */}
                  <div
                    className={
                      bentoCompact
                        ? "hidden"
                        : "hidden overflow-x-auto lg:block"
                    }
                  >
                    <table className="w-full border-collapse text-left">
                      <thead>
                        {table.getHeaderGroups().map((headerGroup) => (
                          <tr
                            key={headerGroup.id}
                            className="border-b-2 border-[#18181B] bg-[#D1FAE5] font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#18181B]"
                          >
                            {headerGroup.headers.map((header) => {
                              const meta = header.column.columnDef.meta as
                                | PublicDocumentColumnMeta
                                | undefined;
                              const canSort = header.column.getCanSort();
                              const sortDir = header.column.getIsSorted();

                              return (
                                <th
                                  key={header.id}
                                  className={
                                    meta?.headerClassName || "py-3.5 px-3"
                                  }
                                >
                                  {header.isPlaceholder ? null : canSort ? (
                                    <button
                                      type="button"
                                      onClick={header.column.getToggleSortingHandler()}
                                      className="inline-flex cursor-pointer items-center gap-1.5 text-left transition-colors hover:text-[#FF3B30]"
                                    >
                                      <table.FlexRender header={header} />
                                      <span>
                                        {sortDir === "asc" ? (
                                          <ArrowUp
                                            size={13}
                                            strokeWidth={2.6}
                                            className="text-[#FF3B30]"
                                          />
                                        ) : sortDir === "desc" ? (
                                          <ArrowDown
                                            size={13}
                                            strokeWidth={2.6}
                                            className="text-[#FF3B30]"
                                          />
                                        ) : (
                                          <ArrowUpDown
                                            size={13}
                                            className="opacity-55"
                                          />
                                        )}
                                      </span>
                                    </button>
                                  ) : (
                                    <table.FlexRender header={header} />
                                  )}
                                </th>
                              );
                            })}
                          </tr>
                        ))}
                      </thead>

                      <tbody
                        className={`divide-y divide-[#E4E4E7] transition-opacity duration-200 ${
                          isPlaceholderData && isFetching
                            ? "opacity-55"
                            : "opacity-100"
                        }`}
                      >
                        {isPending ? (
                          Array.from({ length: 5 }).map((_, idx) => (
                            <tr
                              key={`skeleton-${idx}`}
                              className="animate-pulse"
                            >
                              <td className="py-4 pr-3 pl-5">
                                <div className="h-6 w-24 rounded-lg bg-[#FAF8F5]" />
                                <div className="mt-2 h-3.5 w-20 rounded bg-neutral-100" />
                              </td>
                              <td className="px-3 py-4">
                                <div className="flex gap-1.5">
                                  <div className="h-5 w-16 rounded-lg bg-neutral-200" />
                                  <div className="h-5 w-14 rounded-lg bg-neutral-100" />
                                </div>
                                <div className="mt-2 h-4 w-3/4 rounded bg-neutral-200" />
                              </td>
                              <td className="px-3 py-4">
                                <div className="h-6 w-12 rounded-lg bg-neutral-200" />
                              </td>
                              <td className="py-4 pr-5 pl-3 text-right">
                                <div className="ml-auto h-9 w-20 rounded-xl bg-neutral-200" />
                              </td>
                            </tr>
                          ))
                        ) : rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={columns.length}
                              className="px-6 py-16 text-center"
                            >
                              <div className="mx-auto max-w-sm space-y-3">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                                  <Inbox size={26} strokeWidth={2.1} />
                                </div>
                                <div className="space-y-1">
                                  <p className="font-display-prompt text-[16.5px] font-bold text-[#18181B]">
                                    {debouncedKeyword
                                      ? `ไม่พบเอกสารที่ตรงกับ "${debouncedKeyword}"`
                                      : "ไม่พบหนังสือเวียนหรือเอกสารตามเงื่อนไขที่เลือก"}
                                  </p>
                                  <p className="text-[13.5px] text-neutral-600">
                                    ลองปรับคำค้นหา
                                    หรือล้างตัวกรองเพื่อดูเอกสารทั้งหมด
                                  </p>
                                </div>
                                {totalActiveFilterCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF3B30] px-5 py-2.5 text-[13px] font-bold text-white"
                                  >
                                    <RotateCcw size={14} strokeWidth={2.4} />
                                    <span>ล้างตัวกรองทั้งหมด</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          rows.map((row) => {
                            const isPinned = Boolean(row.original.is_pinned);
                            return (
                              <tr
                                key={row.id}
                                onClick={() => setSelectedDoc(row.original)}
                                className={`group cursor-pointer transition-colors duration-150 ${
                                  isPinned
                                    ? "bg-[#FEFCE8]/75 shadow-[inset_4px_0_0_#FF3B30] hover:bg-[#FEF08A]/40"
                                    : "hover:bg-[#FAF8F5]"
                                }`}
                              >
                                {row.getAllCells().map((cell) => {
                                  const meta = cell.column.columnDef.meta as
                                    | PublicDocumentColumnMeta
                                    | undefined;
                                  return (
                                    <td
                                      key={cell.id}
                                      className={
                                        meta?.cellClassName || "py-4 px-3"
                                      }
                                    >
                                      <table.FlexRender cell={cell} />
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile, Tablet & Bento Compact Tactile Rows — driven directly by TanStack Table v9 */}
                  <div
                    className={`divide-y divide-[#E4E4E7] transition-opacity duration-200 ${
                      bentoCompact ? "block" : "lg:hidden"
                    } ${
                      isPlaceholderData && isFetching
                        ? "opacity-55"
                        : "opacity-100"
                    }`}
                  >
                    {isPending ? (
                      Array.from({ length: 4 }).map((_, idx) => (
                        <div
                          key={`m-skeleton-${idx}`}
                          className="animate-pulse space-y-2.5 p-4"
                        >
                          <div className="h-5 w-32 rounded-lg bg-[#FAF8F5]" />
                          <div className="h-4 w-full rounded bg-neutral-200" />
                          <div className="h-3.5 w-2/3 rounded bg-neutral-100" />
                        </div>
                      ))
                    ) : rows.length === 0 ? (
                      <div className="px-5 py-14 text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] text-[#18181B]">
                          <Inbox size={22} strokeWidth={2.2} />
                        </div>
                        <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                          ไม่พบเอกสารตามเงื่อนไขที่เลือก
                        </p>
                        {totalActiveFilterCount > 0 && (
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            className="tactile-btn-xs mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF3B30] px-4 py-2 text-[12.5px] font-bold text-white"
                          >
                            <RotateCcw size={13} strokeWidth={2.4} />
                            <span>ล้างตัวกรองทั้งหมด</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      rows.map((row) => {
                        const doc = row.original;
                        const excerpt = stripHtml(doc.content);
                        const fileCount = doc.document_files?.length || 0;
                        const linkCount = doc.document_links?.length || 0;
                        const pdfFiles = doc.document_files.filter(isPdfFile);
                        const deptStyle = getTactileDeptStyle(
                          doc.departments?.code,
                        );

                        return (
                          <div
                            key={row.id}
                            onClick={() => setSelectedDoc(doc)}
                            className={`cursor-pointer p-4 transition-colors active:bg-[#FAF8F5] ${
                              doc.is_pinned
                                ? "bg-[#FEFCE8]/75 shadow-[inset_4px_0_0_#FF3B30]"
                                : "bg-white"
                            }`}
                          >
                            {/* Top Bar: Doc No + Date + Scope */}
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#18181B]/20 bg-[#FAF8F5] px-3 py-1.5">
                              <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-bold text-[#18181B]">
                                {doc.is_pinned && (
                                  <Pin size={11.5} className="text-[#FF3B30]" />
                                )}
                                <span>{doc.doc_no || "ไม่ระบุเลขที่"}</span>
                              </div>
                              <span className="font-mono text-[11px] font-semibold text-neutral-500">
                                {formatThaiDate(doc.doc_date)}
                              </span>
                            </div>

                            {/* Badges */}
                            <div className="mb-2 flex flex-wrap items-center gap-1.5">
                              <TactilePriorityBadge priority={doc.priority} />
                              {doc.document_types?.name && (
                                <span
                                  className={`inline-flex items-center rounded-lg border-2 border-[#18181B] px-2 py-0.5 text-[11px] font-bold ${getTactileDocTypeClass(doc.document_types.name)}`}
                                >
                                  {doc.document_types.name}
                                </span>
                              )}
                              {doc.departments && (
                                <span
                                  className={`inline-flex items-center rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
                                >
                                  {doc.departments.code}
                                </span>
                              )}
                              {doc.recipient_scope === "ALL_LOCAL_POS" && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-[#18181B] bg-[#34D399]/30 px-2 py-0.5 text-[10.5px] font-bold text-[#18181B]">
                                  ทุกที่ทำการ
                                </span>
                              )}
                            </div>

                            {/* Title & Excerpt / PDF Match */}
                            <h4 className="font-display-prompt line-clamp-2 text-[15px] font-bold leading-[1.4] text-[#18181B]">
                              {doc.title}
                            </h4>
                            {doc.pdf_match ? (
                              <div className="mt-1.5 flex flex-col gap-1 rounded-xl border border-[#18181B]/15 bg-[#FEF08A]/50 px-2.5 py-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenMatchedPdfPage(
                                        doc,
                                        doc.pdf_match!.pageNumber,
                                      );
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-white hover:bg-[#FF3B30]"
                                  >
                                    <FileSearch size={11} strokeWidth={2.3} />
                                    <span>หน้า {doc.pdf_match.pageNumber}</span>
                                  </button>
                                  {(() => {
                                    const otherPages = (
                                      doc.pdf_match.matchedPages || []
                                    ).filter(
                                      (p) => p !== doc.pdf_match!.pageNumber,
                                    );
                                    if (otherPages.length === 0) return null;
                                    return (
                                      <>
                                        {otherPages.slice(0, 2).map((p) => (
                                          <button
                                            key={p}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleOpenMatchedPdfPage(doc, p);
                                            }}
                                            className="inline-flex cursor-pointer items-center rounded-md border border-[#18181B]/20 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B] hover:bg-[#FFD43B]"
                                          >
                                            หน้า {p}
                                          </button>
                                        ))}
                                        {otherPages.length > 2 && (
                                          <span className="font-mono text-[10px] font-bold text-neutral-500">
                                            +{otherPages.length - 2}
                                          </span>
                                        )}
                                      </>
                                    );
                                  })()}
                                  {doc.pdf_match.usedOcr && (
                                    <span className="inline-flex items-center gap-0.5 rounded-md bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#6B21A8]">
                                      <ScanText size={10} />
                                      <span>OCR</span>
                                    </span>
                                  )}
                                </div>
                                {doc.pdf_match.snippet && (
                                  <p className="line-clamp-1 text-[12px] leading-snug text-[#18181B]/85">
                                    {renderPublicPdfSnippet(
                                      doc.pdf_match.snippet,
                                      doc.pdf_match.matchedTerms,
                                    )}
                                  </p>
                                )}
                              </div>
                            ) : (
                              excerpt && (
                                <p className="mt-1 line-clamp-2 text-[12.5px] text-neutral-600">
                                  {excerpt}
                                </p>
                              )
                            )}

                            {/* Footer Actions */}
                            <div
                              className="mt-3 flex items-center justify-between gap-2 pt-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-2.5 text-[11.5px] font-semibold text-neutral-600">
                                {fileCount > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <Paperclip size={11.5} strokeWidth={2.3} />
                                    <span>{fileCount} ไฟล์</span>
                                  </span>
                                )}
                                {linkCount > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[#18181B]">
                                    <LinkIcon size={11.5} strokeWidth={2.3} />
                                    <span>{linkCount} ลิงก์</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                {pdfFiles.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenFirstPdf(doc)}
                                    className="tactile-btn-xs inline-flex h-8.5 items-center gap-1 rounded-xl bg-[#34D399] px-2.5 text-[11.5px] font-bold text-[#18181B]"
                                  >
                                    <FileText size={12.5} strokeWidth={2.4} />
                                    <span>PDF</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedDoc(doc)}
                                  className="tactile-btn-xs inline-flex h-8.5 items-center gap-1 rounded-xl bg-[#18181B] px-3 text-[12px] font-bold text-white"
                                >
                                  <span>เปิดดู</span>
                                  <ArrowUpRight size={13} strokeWidth={2.5} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Integrated Tactile Pagination Footer (TanStack Table v9) */}
                  {totalCount > 0 && (
                    <div className="flex flex-col gap-3 border-t-2 border-[#18181B] bg-[#FAF8F5] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-neutral-600 sm:gap-2.5 sm:text-[12.5px]">
                        <span>แสดง</span>
                        <span className="font-mono font-bold text-[#18181B]">
                          {startRowNumber.toLocaleString("th-TH")}–
                          {endRowNumber.toLocaleString("th-TH")}
                        </span>
                        <span>จากทั้งหมด</span>
                        <span className="font-mono font-bold text-[#18181B]">
                          {totalCount.toLocaleString("th-TH")}
                        </span>
                        <span>ฉบับ</span>

                        <div className="inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-white p-0.5">
                          {PAGE_SIZE_OPTIONS.map((size) => {
                            const active = pagination.pageSize === size;
                            return (
                              <button
                                key={size}
                                type="button"
                                onClick={() => {
                                  table.setPageSize(size);
                                  table.setPageIndex(0);
                                }}
                                className={`cursor-pointer rounded-lg px-2 py-0.5 font-mono text-[11.5px] font-bold transition-colors ${
                                  active
                                    ? "bg-[#18181B] text-white"
                                    : "text-[#18181B] hover:bg-[#FFD43B]/60"
                                }`}
                              >
                                {size}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => table.previousPage()}
                          disabled={!table.getCanPreviousPage()}
                          aria-label="หน้าก่อนหน้า"
                          className="tactile-btn-xs inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronLeft size={16} strokeWidth={2.5} />
                        </button>

                        {pageNumbers.map((pageNum) => {
                          const isCurrent = pageNum === currentPage;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => table.setPageIndex(pageNum - 1)}
                              className={`tactile-btn-xs inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl px-2.5 font-mono text-[12.5px] font-bold ${
                                isCurrent
                                  ? "bg-[#FF3B30] text-white"
                                  : "bg-white text-[#18181B] hover:bg-[#FFD43B]"
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => table.nextPage()}
                          disabled={!table.getCanNextPage()}
                          aria-label="หน้าถัดไป"
                          className="tactile-btn-xs inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronRight size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Tactile Document Detail Modal & PDF Reader Modal (Portaled to document.body) */}
      <LandingModalPortal>
        <AnimatePresence>
          {selectedDoc && (
            <motion.div
              data-landing-overlay="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSelectedDoc(null)}
              className="font-body-thai fixed inset-0 z-[100] flex items-center justify-center bg-[#18181B]/75 p-2.5 backdrop-blur-xs sm:p-6"
            >
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.97 }}
                transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border-2 border-[#18181B] bg-white shadow-[6px_6px_0px_#18181B] sm:max-h-[90vh] sm:rounded-3xl sm:shadow-[8px_8px_0px_#18181B]"
              >
                <div className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B]" />

                {/* Modal Header */}
                <div className="flex items-center justify-between gap-3 border-b-2 border-[#18181B] bg-[#FAF8F5] px-4 py-3.5 sm:px-6 sm:py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <TactilePriorityBadge priority={selectedDoc.priority} />
                    {selectedDoc.document_types?.name && (
                      <span
                        className={`inline-flex items-center rounded-lg border-2 border-[#18181B] px-2.5 py-0.5 text-xs font-bold ${getTactileDocTypeClass(selectedDoc.document_types.name)}`}
                      >
                        {selectedDoc.document_types.name}
                      </span>
                    )}
                    {selectedDoc.recipient_scope === "ALL_LOCAL_POS" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#34D399]/35 px-2.5 py-0.5 text-[11.5px] font-bold text-[#18181B]">
                        <Building2 size={11.5} />
                        <span>แจ้งเวียนทุกที่ทำการ</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-white px-2.5 py-0.5 text-[11.5px] font-bold text-[#18181B]">
                        <Globe size={11.5} />
                        <span>เอกสารทั่วไป</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDoc(null)}
                    aria-label="ปิดหน้าต่าง"
                    className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
                  <div>
                    <span className="mb-2 inline-block rounded-lg border-2 border-[#18181B] bg-[#FAF8F5] px-2.5 py-1 font-mono text-xs font-bold text-[#18181B]">
                      เลขที่เอกสาร: {selectedDoc.doc_no || "-"}
                    </span>
                    <h3 className="font-display-prompt text-[20px] font-extrabold leading-[1.35] text-[#18181B] sm:text-[23px]">
                      {selectedDoc.title}
                    </h3>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-neutral-600">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#18181B]">
                        <Calendar size={14} className="text-[#FF3B30]" />
                        <span>
                          ลงวันที่ {formatThaiDate(selectedDoc.doc_date)}
                        </span>
                      </span>
                      {selectedDoc.departments && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border border-[#18181B] px-2 py-0.5 text-xs font-bold text-[#18181B] ${getTactileDeptStyle(selectedDoc.departments.code).bg}`}
                        >
                          <span className="font-mono">
                            {selectedDoc.departments.code}
                          </span>
                          <span>{selectedDoc.departments.name}</span>
                        </span>
                      )}
                      {selectedDoc.users?.full_name && (
                        <span className="inline-flex items-center gap-1.5">
                          <User size={14} className="text-[#18181B]" />
                          <span>{selectedDoc.users.full_name}</span>
                        </span>
                      )}
                      {selectedDoc.contact_phone && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#18181B]">
                          <Phone size={14} className="text-[#FF3B30]" />
                          <span>{selectedDoc.contact_phone}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Rich HTML Content */}
                  {selectedDoc.content && stripHtml(selectedDoc.content) && (
                    <div
                      className="rich-text-content rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] p-5 text-[14.5px] leading-[1.75] text-[#18181B]"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(selectedDoc.content) }}
                    />
                  )}

                  {/* Attached Files */}
                  {selectedDoc.document_files.length > 0 && (
                    <div className="space-y-2.5">
                      <h4 className="font-display-prompt flex items-center gap-2 text-[14px] font-bold text-[#18181B]">
                        <Paperclip size={15} className="text-[#FF3B30]" />
                        <span>
                          ไฟล์แนบ ({selectedDoc.document_files.length} ไฟล์)
                        </span>
                      </h4>
                      <div className="grid grid-cols-1 gap-2.5">
                        {selectedDoc.document_files.map((file) => {
                          const pdf = isPdfFile(file);
                          return (
                            <div
                              key={file.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#18181B] bg-white px-4 py-3 shadow-[3px_3px_0px_#18181B]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#34D399]/35 text-[#18181B]">
                                  <FileText size={18} strokeWidth={2.2} />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-[13.5px] font-bold text-[#18181B]">
                                    {file.file_name}
                                  </p>
                                  {file.file_size_kb ? (
                                    <p className="font-mono text-[11px] font-semibold text-neutral-500">
                                      {formatFileSize(file.file_size_kb)}
                                    </p>
                                  ) : null}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {pdf && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const pdfFiles =
                                        selectedDoc.document_files.filter(
                                          isPdfFile,
                                        );
                                      const idx = Math.max(
                                        0,
                                        pdfFiles.findIndex(
                                          (f) => f.id === file.id,
                                        ),
                                      );
                                      setPdfPreview({
                                        doc: selectedDoc,
                                        files:
                                          pdfFiles.length > 0
                                            ? pdfFiles
                                            : [file],
                                        activeIndex: idx,
                                      });
                                    }}
                                    className="tactile-btn-xs inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF3B30] px-3 text-[12px] font-bold text-white"
                                  >
                                    <Eye size={13.5} strokeWidth={2.4} />
                                    <span>เปิดอ่าน</span>
                                  </button>
                                )}
                                <a
                                  href={file.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="tactile-btn-xs inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FFD43B] px-3 text-[12px] font-bold text-[#18181B]"
                                >
                                  <ArrowDownToLine
                                    size={13.5}
                                    strokeWidth={2.4}
                                  />
                                  <span>ดาวน์โหลด</span>
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* External Links */}
                  {selectedDoc.document_links.length > 0 && (
                    <div className="space-y-2.5">
                      <h4 className="font-display-prompt flex items-center gap-2 text-[14px] font-bold text-[#18181B]">
                        <LinkIcon size={15} className="text-[#38BDF8]" />
                        <span>
                          ลิงก์ที่เกี่ยวข้อง (
                          {selectedDoc.document_links.length})
                        </span>
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        {selectedDoc.document_links.map((link) => (
                          <a
                            key={link.id}
                            href={sanitizeHref(link.link_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile-btn-xs flex items-center justify-between gap-3 rounded-2xl bg-[#38BDF8]/25 px-4 py-3 text-[13.5px] font-bold text-[#18181B] hover:bg-[#38BDF8]"
                          >
                            <span className="truncate">
                              {link.link_title || link.link_url}
                            </span>
                            <ExternalLink
                              size={15}
                              strokeWidth={2.4}
                              className="shrink-0"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full-Screen In-App Multi-PDF Viewer Modal */}
        <AnimatePresence>
          {pdfPreview &&
            (() => {
              const activeFile =
                pdfPreview.files[pdfPreview.activeIndex] ||
                pdfPreview.files[0];
              if (!activeFile) return null;
              const safeUrl = sanitizeHref(activeFile.file_url);
              const viewerUrl =
                pdfPreview.initialPage && pdfPreview.initialPage > 0
                  ? `${safeUrl}#page=${pdfPreview.initialPage}`
                  : safeUrl;

              return (
                <motion.div
                  data-landing-overlay="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setPdfPreview(null)}
                  className="font-body-thai fixed inset-0 z-[110] flex bg-[#0f172a]/85"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative flex h-dvh w-screen flex-col overflow-hidden bg-white"
                  >
                    {/* Header */}
                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-[#0f172a] px-4 py-3 text-white sm:px-5 sm:py-3.5">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-rose-500/25 bg-rose-500/15 text-rose-400">
                          <FileText size={18} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="shrink-0 rounded-[6px] bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                              {pdfPreview.doc.doc_no || "ไม่ระบุเลขที่"}
                            </span>
                            {pdfPreview.doc.departments && (
                              <span className="shrink-0 rounded-[6px] border border-sky-800/60 bg-sky-950 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                                {pdfPreview.doc.departments.code}
                              </span>
                            )}
                            <h3 className="truncate text-xs font-semibold text-white sm:text-sm">
                              {pdfPreview.doc.title}
                            </h3>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[11px] text-slate-400">
                            <span className="truncate">
                              {activeFile.file_name}
                            </span>
                            {activeFile.file_size_kb ? (
                              <>
                                <span>•</span>
                                <span className="shrink-0">
                                  {formatFileSize(activeFile.file_size_kb)}
                                </span>
                              </>
                            ) : null}
                            {pdfPreview.initialPage &&
                            pdfPreview.initialPage > 0 ? (
                              <>
                                <span>•</span>
                                <span className="shrink-0 text-sky-300">
                                  หน้า {pdfPreview.initialPage}
                                </span>
                              </>
                            ) : null}
                          </p>
                        </div>
                      </div>

                      {/* Right Actions */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <a
                          href={viewerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hidden items-center gap-1.5 rounded-[8px] bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 sm:inline-flex"
                          title="เปิดไฟล์ในแท็บใหม่"
                        >
                          <ExternalLink size={14} strokeWidth={1.75} />
                          <span>เปิดแท็บใหม่</span>
                        </a>

                        <a
                          href={safeUrl}
                          download={activeFile.file_name}
                          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#0284c7] px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#0369a1]"
                          title="ดาวน์โหลดไฟล์ PDF"
                        >
                          <ArrowDownToLine size={14} strokeWidth={1.75} />
                          <span className="hidden sm:inline">ดาวน์โหลด</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => setPdfPreview(null)}
                          className="ml-1 cursor-pointer rounded-[8px] p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                          title="ปิดหน้าต่าง (Esc)"
                          aria-label="ปิดหน้าต่าง PDF"
                        >
                          <X size={18} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    {/* Multi-PDF Tabs */}
                    {pdfPreview.files.length > 1 && (
                      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#e2e8f0] bg-[#f1f5f9] px-4 py-2">
                        <span className="mr-1 shrink-0 text-[11px] font-semibold text-[#64748b]">
                          ไฟล์ PDF ({pdfPreview.files.length}):
                        </span>
                        {pdfPreview.files.map((f, idx) => (
                          <button
                            key={f.id ?? `${f.file_url}-${idx}`}
                            type="button"
                            onClick={() =>
                              setPdfPreview((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      activeIndex: idx,
                                      initialPage: undefined,
                                    }
                                  : null,
                              )
                            }
                            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-3 py-1 text-xs font-medium transition-colors ${
                              pdfPreview.activeIndex === idx
                                ? "border border-rose-200 bg-white font-semibold text-rose-600 shadow-2xs"
                                : "text-[#64748b] hover:bg-slate-200"
                            }`}
                          >
                            <FileText size={13} strokeWidth={1.75} />
                            <span className="max-w-[200px] truncate">
                              {f.file_name}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* PDF Preview Iframe */}
                    <div className="relative min-h-0 flex-1 bg-[#f1f5f9]">
                      <iframe
                        key={viewerUrl}
                        src={viewerUrl}
                        title={`PDF Preview - ${activeFile.file_name}`}
                        className="h-full w-full border-0"
                      />
                    </div>

                    {/* Footer */}
                    <div className="flex shrink-0 items-center justify-between border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-xs text-[#64748b] sm:px-5">
                      <div className="flex items-center gap-2 truncate">
                        <span className="inline-flex items-center gap-1.5 text-[11px]">
                          <span className="h-2 w-2 rounded-full bg-[#10b981]" />
                          <span>THP In-App PDF Viewer</span>
                        </span>
                        <span>•</span>
                        <span className="truncate font-medium text-[#334155]">
                          {activeFile.file_name}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const docToOpen = pdfPreview.doc;
                            setPdfPreview(null);
                            setSelectedDoc(docToOpen);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-3 py-1 text-xs font-medium text-[#0284c7] transition-colors hover:bg-[#e0f2fe]/60"
                        >
                          <Eye size={13} strokeWidth={1.75} />
                          <span>ดูรายละเอียดเอกสารเต็ม</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPdfPreview(null)}
                          className="cursor-pointer rounded-[6px] bg-slate-200 px-3 py-1 text-xs font-medium text-[#334155] transition-colors hover:bg-slate-300"
                        >
                          ปิด
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
        </AnimatePresence>
      </LandingModalPortal>
    </section>
  );
}
