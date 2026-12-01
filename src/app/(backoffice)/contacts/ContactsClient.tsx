"use client";

import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useTable,
  tableFeatures,
  createColumnHelper,
  rowSortingFeature,
  createSortedRowModel,
  sortFns,
  rowPaginationFeature,
  createPaginatedRowModel,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table";
import {
  Phone,
  PhoneCall,
  Search,
  PlusCircle,
  FileEdit,
  Trash2,
  Copy,
  Check,
  Building2,
  X,
  Save,
  Shield,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Hash,
  Briefcase,
  MapPin,
  SlidersHorizontal,
  AlertCircle,
  PenLine,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import CustomSelect, { type SelectOption } from "@/components/ui/CustomSelect";
import {
  type OfficeContactItem,
  type ContactFormData,
} from "@/actions/contacts";
import {
  useContacts,
  useCreateContactMutation,
  useUpdateContactMutation,
  useDeleteContactMutation,
} from "@/hooks/useContacts";
import {
  fadeUpVariants,
  modalBackdropVariants,
  modalDialogVariants,
  smoothTransition,
} from "@/lib/animations";
import {
  sweetAlertToast,
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
} from "@/lib/sweetalert";

interface ContactsClientProps {
  initialContacts: OfficeContactItem[];
}

interface ContactColumnMeta {
  headerClassName?: string;
  cellClassName?: string;
}

const REGION_6_PROVINCES = [
  { prefix: "65", name: "พิษณุโลก", color: "#0284c7" },
  { prefix: "60", name: "นครสวรรค์", color: "#0ea5e9" },
  { prefix: "63", name: "ตาก", color: "#10b981" },
  { prefix: "62", name: "กำแพงเพชร", color: "#14b8a6" },
  { prefix: "66", name: "พิจิตร", color: "#f59e0b" },
  { prefix: "64", name: "สุโขทัย", color: "#f97316" },
  { prefix: "53", name: "อุตรดิตถ์", color: "#8b5cf6" },
  { prefix: "67", name: "เพชรบูรณ์", color: "#ec4899" },
  { prefix: "61", name: "อุทัยธานี", color: "#6366f1" },
];

const EMPTY_CONTACTS: OfficeContactItem[] = [];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: 12, label: "12 / หน้า" },
  { value: 24, label: "24 / หน้า" },
  { value: 50, label: "50 / หน้า" },
];

const POSITION_PRESETS = [
  "ฝปข.6",
  "ผช.ฝปข.6",
  "หน.ปจ.",
  "หน.ปณ.",
  "ผจก.",
  "เจ้าหน้าที่นำจ่าย",
] as const;

const OTHER_POSITION_VALUE = "__OTHER__";

const POSITION_SELECT_OPTIONS: SelectOption[] = [
  ...POSITION_PRESETS.map((pos) => ({
    value: pos,
    label: pos,
  })),
  {
    value: OTHER_POSITION_VALUE,
    label: "อื่น ๆ",
    subLabel: "ระบุตำแหน่ง / แผนกเอง",
    icon: (
      <PenLine
        size={14}
        strokeWidth={1.75}
        className="text-[#0284c7] dark:text-sky-400"
      />
    ),
  },
];

// Stable module-level TanStack Table v9 features & column helper
const contactsTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const columnHelper = createColumnHelper<
  typeof contactsTableFeatures,
  OfficeContactItem
>();

function getPaginationRange(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  if (currentPage > 3) pages.push("ellipsis");
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (currentPage < totalPages - 2) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export default function ContactsClient({
  initialContacts,
}: ContactsClientProps) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

  // TanStack Query v5: single source of truth for contacts data + mutations
  const { data: queryContacts, isFetching } = useContacts(initialContacts);
  const contacts = queryContacts ?? EMPTY_CONTACTS;

  const createMutation = useCreateContactMutation();
  const updateMutation = useUpdateContactMutation();
  const deleteMutation = useDeleteContactMutation();

  const submitting = createMutation.isPending || updateMutation.isPending;

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [postalFilter, setPostalFilter] = useState("all");

  // TanStack Table v9 controlled states (Sorting & Pagination)
  const [sorting, setSorting] = useState<SortingState>([
    { id: "postal_code", desc: false },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 12,
  });

  // Copy state
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedContact, setSelectedContact] =
    useState<OfficeContactItem | null>(null);

  // Form states
  const [formData, setFormData] = useState<ContactFormData>({
    office_name: "",
    postal_code: "",
    position_name: "",
    phone_number: "",
  });
  const [positionSelect, setPositionSelect] = useState<string>("");
  const [customPosition, setCustomPosition] = useState<string>("");
  const customPositionInputRef = useRef<HTMLInputElement>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Close modal with Escape key
  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen, submitting]);

  // Executive KPI Metrics
  const stats = useMemo(() => {
    const officeSet = new Set<string>();
    const postalSet = new Set<string>();
    const provincePrefixSet = new Set<string>();

    contacts.forEach((c) => {
      if (c.office_name?.trim()) officeSet.add(c.office_name.trim());
      if (c.postal_code?.trim()) {
        postalSet.add(c.postal_code.trim());
        const prefix = c.postal_code.slice(0, 2);
        if (REGION_6_PROVINCES.some((p) => p.prefix === prefix)) {
          provincePrefixSet.add(prefix);
        }
      }
    });

    return {
      totalContacts: contacts.length,
      distinctOffices: officeSet.size,
      distinctPostalCodes: postalSet.size,
      coveredProvinces: provincePrefixSet.size,
    };
  }, [contacts]);

  // Distinct postal codes
  const distinctPostalCodes = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => {
      if (c.postal_code) set.add(c.postal_code);
    });
    return Array.from(set).sort();
  }, [contacts]);

  // Postal Code CustomSelect options
  const postalOptions: SelectOption[] = useMemo(() => {
    return [
      { value: "all", label: "รหัสไปรษณีย์ทั้งหมด" },
      ...distinctPostalCodes.map((code) => {
        const prov = REGION_6_PROVINCES.find(
          (p) => p.prefix === code.slice(0, 2),
        );
        return {
          value: code,
          label: code,
          subLabel: prov ? `จ.${prov.name}` : undefined,
          dotColor: prov?.color,
        };
      }),
    ];
  }, [distinctPostalCodes]);

  // Copy phone handler
  const handleCopyPhone = useCallback((phone: string, id: number) => {
    navigator.clipboard.writeText(phone);
    setCopiedId(id);
    sweetAlertToast("success", "คัดลอกหมายเลขโทรศัพท์แล้ว");
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  // Open Create Modal
  const handleOpenCreate = useCallback(() => {
    setModalMode("create");
    setSelectedContact(null);
    setFormData({
      office_name: "",
      postal_code: "",
      position_name: "",
      phone_number: "",
    });
    setPositionSelect("");
    setCustomPosition("");
    setFormErrors({});
    setModalOpen(true);
  }, []);

  // Open Edit Modal
  const handleOpenEdit = useCallback((contact: OfficeContactItem) => {
    setModalMode("edit");
    setSelectedContact(contact);
    const trimmedPos = contact.position_name.trim();
    const isPreset = (POSITION_PRESETS as readonly string[]).includes(
      trimmedPos,
    );
    setFormData({
      office_name: contact.office_name,
      postal_code: contact.postal_code,
      position_name: contact.position_name,
      phone_number: contact.phone_number,
    });
    setPositionSelect(isPreset ? trimmedPos : OTHER_POSITION_VALUE);
    setCustomPosition(isPreset ? "" : contact.position_name);
    setFormErrors({});
    setModalOpen(true);
  }, []);

  // Handle position dropdown selection
  const handlePositionSelectChange = useCallback(
    (val: string) => {
      setPositionSelect(val);
      if (val === OTHER_POSITION_VALUE) {
        setFormData((prev) => ({ ...prev, position_name: customPosition }));
        setTimeout(() => customPositionInputRef.current?.focus(), 60);
      } else {
        setFormData((prev) => ({ ...prev, position_name: val }));
      }
      if (formErrors.position_name) {
        setFormErrors((prev) => ({ ...prev, position_name: "" }));
      }
    },
    [customPosition, formErrors.position_name],
  );

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.office_name.trim()) {
      errors.office_name = "กรุณากรอกชื่อที่ทำการ / หน่วยงาน";
    }
    if (!formData.postal_code.trim()) {
      errors.postal_code = "กรุณากรอกรหัสไปรษณีย์";
    } else if (!/^\d{5}$/.test(formData.postal_code.trim())) {
      errors.postal_code = "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก";
    }
    if (!positionSelect) {
      errors.position_name = "กรุณาเลือกตำแหน่ง / แผนก";
    } else if (!formData.position_name.trim()) {
      errors.position_name = "กรุณาระบุตำแหน่ง / แผนก";
    }
    if (!formData.phone_number.trim()) {
      errors.phone_number = "กรุณากรอกหมายเลขโทรศัพท์";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save (Create or Update via TanStack Query mutations)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload: ContactFormData = {
      office_name: formData.office_name.trim(),
      postal_code: formData.postal_code.trim(),
      position_name: formData.position_name.trim(),
      phone_number: formData.phone_number.trim(),
    };

    try {
      if (modalMode === "create") {
        const res = await createMutation.mutateAsync(payload);
        if (res.success) {
          sweetAlertSuccess(
            "บันทึกสำเร็จ",
            "เพิ่มหมายเลขโทรศัพท์เรียบร้อยแล้ว",
          );
          setModalOpen(false);
        } else {
          sweetAlertError(
            "เกิดข้อผิดพลาด",
            res.message || "ไม่สามารถเพิ่มข้อมูลได้",
          );
        }
      } else if (modalMode === "edit" && selectedContact) {
        const res = await updateMutation.mutateAsync({
          id: selectedContact.id,
          data: payload,
        });
        if (res.success) {
          sweetAlertSuccess(
            "อัปเดตสำเร็จ",
            "แก้ไขข้อมูลหมายเลขโทรศัพท์เรียบร้อยแล้ว",
          );
          setModalOpen(false);
        } else {
          sweetAlertError(
            "เกิดข้อผิดพลาด",
            res.message || "ไม่สามารถอัปเดตข้อมูลได้",
          );
        }
      }
    } catch (err: unknown) {
      console.error(err);
      const msg =
        err instanceof Error ? err.message : "ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง";
      sweetAlertError("เกิดข้อผิดพลาด", msg);
    }
  };

  // Delete Handler (via TanStack Query mutation)
  const handleDelete = useCallback(
    async (contact: OfficeContactItem) => {
      const confirmed = await sweetAlertConfirm({
        title: "ยืนยันการลบหมายเลขโทรศัพท์?",
        text: `คุณต้องการลบข้อมูลหมายเลข ${contact.phone_number} (${contact.office_name}) หรือไม่ การกระทำนี้ไม่สามารถย้อนกลับได้`,
        confirmButtonText: "ลบข้อมูล",
        cancelButtonText: "ยกเลิก",
        isDanger: true,
      });

      if (!confirmed) return;

      try {
        const res = await deleteMutation.mutateAsync(contact.id);
        if (res.success) {
          sweetAlertSuccess(
            "ลบเรียบร้อย",
            "ลบข้อมูลหมายเลขโทรศัพท์ออกจากระบบแล้ว",
          );
        } else {
          sweetAlertError(
            "ลบไม่สำเร็จ",
            res.message || "เกิดข้อผิดพลาดในการลบข้อมูล",
          );
        }
      } catch (err: unknown) {
        console.error(err);
        const msg = err instanceof Error ? err.message : "ไม่สามารถลบข้อมูลได้";
        sweetAlertError("เกิดข้อผิดพลาด", msg);
      }
    },
    [deleteMutation],
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" || postalFilter !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setPostalFilter("all");
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  // Filtered contacts fed into TanStack Table v9 (which handles sorting & pagination)
  const filteredContacts = useMemo(() => {
    let result = contacts;

    if (postalFilter !== "all") {
      result = result.filter((c) => c.postal_code === postalFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((c) => {
        const prov = REGION_6_PROVINCES.find(
          (p) => p.prefix === c.postal_code.slice(0, 2),
        );
        return (
          c.office_name.toLowerCase().includes(q) ||
          c.position_name.toLowerCase().includes(q) ||
          c.phone_number.toLowerCase().includes(q) ||
          c.postal_code.includes(q) ||
          (prov && prov.name.toLowerCase().includes(q))
        );
      });
    }

    return result;
  }, [contacts, postalFilter, searchQuery]);

  // TanStack Table v9 Column Definitions (createColumnHelper)
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "index",
          header: () => <div className="text-center">#</div>,
          cell: ({ row }) => (
            <div className="text-center text-[#94a3b8] font-mono text-xs">
              {pagination.pageIndex * pagination.pageSize + row.index + 1}
            </div>
          ),
          enableSorting: false,
          meta: {
            headerClassName: "py-2.5 px-4 w-14 text-center",
            cellClassName: "py-3 px-4 text-center",
          } satisfies ContactColumnMeta,
        }),

        columnHelper.accessor("postal_code", {
          id: "postal_code",
          header: "รหัส ปณ.",
          sortFn: (rowA, rowB) =>
            (rowA.original.postal_code || "").localeCompare(
              rowB.original.postal_code || "",
              "th",
            ),
          cell: ({ row }) => {
            const contact = row.original;
            const prov = REGION_6_PROVINCES.find(
              (p) => p.prefix === contact.postal_code.slice(0, 2),
            );
            return (
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] bg-[#f1f5f9] dark:bg-slate-800 text-[#334155] dark:text-slate-200 font-mono font-semibold text-xs border border-[#e2e8f0] dark:border-slate-700">
                  {prov && (
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: prov.color }}
                    />
                  )}
                  <span>{contact.postal_code}</span>
                </div>
                {prov && (
                  <span className="block text-[11px] text-[#64748b] dark:text-slate-400 mt-1 font-normal">
                    จ.{prov.name}
                  </span>
                )}
              </div>
            );
          },
          meta: {
            headerClassName: "py-2.5 px-4 w-36 whitespace-nowrap",
            cellClassName: "py-3 px-4 whitespace-nowrap",
          } satisfies ContactColumnMeta,
        }),

        columnHelper.accessor("office_name", {
          id: "office_name",
          header: "ที่ทำการ / หน่วยงาน",
          sortFn: (rowA, rowB) =>
            (rowA.original.office_name || "").localeCompare(
              rowB.original.office_name || "",
              "th",
            ),
          cell: ({ row }) => (
            <div className="flex items-center gap-3 transition-transform duration-150 group-hover:translate-x-[2px]">
              <div className="w-8 h-8 rounded-[10px] bg-[#e0f2fe]/70 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/50 dark:border-sky-800/40 flex items-center justify-center shrink-0">
                <Building2 size={15} strokeWidth={1.75} />
              </div>
              <span className="font-medium text-[#0f172a] dark:text-white leading-snug">
                {row.original.office_name}
              </span>
            </div>
          ),
          meta: {
            headerClassName: "py-2.5 px-4",
            cellClassName: "py-3 px-4",
          } satisfies ContactColumnMeta,
        }),

        columnHelper.accessor("position_name", {
          id: "position_name",
          header: "ตำแหน่ง / แผนก",
          sortFn: (rowA, rowB) =>
            (rowA.original.position_name || "").localeCompare(
              rowB.original.position_name || "",
              "th",
            ),
          cell: ({ row }) => (
            <div className="inline-flex items-center gap-1.5 text-[#334155] dark:text-slate-300">
              <Briefcase
                size={14}
                strokeWidth={1.75}
                className="text-[#94a3b8] shrink-0"
              />
              <span>{row.original.position_name}</span>
            </div>
          ),
          meta: {
            headerClassName: "py-2.5 px-4",
            cellClassName: "py-3 px-4",
          } satisfies ContactColumnMeta,
        }),

        columnHelper.accessor("phone_number", {
          id: "phone_number",
          header: "หมายเลขโทรศัพท์",
          enableSorting: false,
          cell: ({ row }) => {
            const contact = row.original;
            const isCopied = copiedId === contact.id;
            return (
              <button
                type="button"
                onClick={() =>
                  handleCopyPhone(contact.phone_number, contact.id)
                }
                title="คลิกเพื่อคัดลอกหมายเลขโทรศัพท์"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] font-mono text-[13px] font-semibold tracking-wide border transition-all cursor-pointer ${
                  isCopied
                    ? "bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                    : "bg-[#f8fafc] dark:bg-slate-800/60 text-[#0f172a] dark:text-slate-100 border-[#e2e8f0] dark:border-slate-700/80 hover:border-sky-300 dark:hover:border-sky-700 hover:bg-[#e0f2fe]/50 dark:hover:bg-sky-950/40 hover:text-[#0369a1] dark:hover:text-sky-300"
                }`}
              >
                <span>{contact.phone_number}</span>
                {isCopied && (
                  <Check
                    size={13}
                    strokeWidth={2.2}
                    className="text-[#10b981]"
                  />
                )}
              </button>
            );
          },
          meta: {
            headerClassName: "py-2.5 px-4 whitespace-nowrap",
            cellClassName: "py-3 px-4 whitespace-nowrap",
          } satisfies ContactColumnMeta,
        }),

        columnHelper.display({
          id: "actions",
          header: () => (
            <div className="text-center">{isAdmin ? "จัดการ" : "การติดต่อ"}</div>
          ),
          enableSorting: false,
          cell: ({ row }) => {
            const contact = row.original;
            const isCopied = copiedId === contact.id;
            return (
              <div className="flex items-center justify-center gap-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() =>
                    handleCopyPhone(contact.phone_number, contact.id)
                  }
                  title="คัดลอกหมายเลขโทรศัพท์"
                  aria-label="คัดลอกหมายเลขโทรศัพท์"
                  className={`w-8 h-8 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer ${
                    isCopied
                      ? "bg-[#ecfdf5] text-[#10b981] dark:bg-emerald-950/50 dark:text-emerald-400"
                      : "text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/40"
                  }`}
                >
                  {isCopied ? (
                    <Check size={15} strokeWidth={2} />
                  ) : (
                    <Copy size={15} strokeWidth={1.75} />
                  )}
                </motion.button>

                <motion.a
                  whileTap={{ scale: 0.92 }}
                  href={`tel:${contact.phone_number.replace(/[^0-9]/g, "")}`}
                  title={`โทรออก: ${contact.phone_number}`}
                  aria-label={`โทรออก ${contact.phone_number}`}
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center text-slate-400 hover:text-[#10b981] hover:bg-[#ecfdf5] dark:hover:bg-emerald-950/40 transition-colors"
                >
                  <PhoneCall size={15} strokeWidth={1.75} />
                </motion.a>

                {isAdmin && (
                  <>
                    <span className="w-[1px] h-4 bg-[#e2e8f0] dark:bg-slate-700 mx-0.5" />
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleOpenEdit(contact)}
                      title="แก้ไขข้อมูล"
                      aria-label="แก้ไขข้อมูล"
                      className="w-8 h-8 rounded-[6px] flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <FileEdit size={15} strokeWidth={1.75} />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleDelete(contact)}
                      title="ลบข้อมูล"
                      aria-label="ลบข้อมูล"
                      className="w-8 h-8 rounded-[6px] flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} strokeWidth={1.75} />
                    </motion.button>
                  </>
                )}
              </div>
            );
          },
          meta: {
            headerClassName: "py-2.5 px-4 text-center w-36 whitespace-nowrap",
            cellClassName: "py-3 px-4 text-center whitespace-nowrap",
          } satisfies ContactColumnMeta,
        }),
      ]),
    [
      pagination.pageIndex,
      pagination.pageSize,
      copiedId,
      isAdmin,
      handleCopyPhone,
      handleOpenEdit,
      handleDelete,
    ],
  );

  // Native TanStack Table v9 Instance
  const table = useTable({
    features: contactsTableFeatures,
    data: filteredContacts,
    columns,
    getRowId: (row) => String(row.id),
    state: {
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const totalPages = Math.max(1, table.getPageCount());
  const activePage = table.state.pagination.pageIndex + 1;
  const pageRows = table.getRowModel().rows;
  const fromItem =
    filteredContacts.length === 0
      ? 0
      : table.state.pagination.pageIndex * table.state.pagination.pageSize + 1;
  const toItem = Math.min(
    (table.state.pagination.pageIndex + 1) * table.state.pagination.pageSize,
    filteredContacts.length,
  );

  const paginationRange = useMemo(
    () => getPaginationRange(activePage, totalPages),
    [activePage, totalPages],
  );

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Page Header & Executive Summary (design.md v2.0) */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
              <Phone size={20} strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] sm:text-2xl font-semibold text-[#0f172a] dark:text-white tracking-[-0.2px] leading-[1.3]">
                  จัดการหมายเลขโทรศัพท์
                </h1>
                <span className="inline-flex items-center font-mono text-xs font-medium text-[#0369a1] dark:text-sky-300 bg-[#e0f2fe] dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 rounded-full">
                  {contacts.length} หมายเลข
                </span>
                {isFetching && (
                  <CircularProgress size={13} sx={{ color: "#0284c7" }} />
                )}
              </div>
              <p className="text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
                สมุดโทรศัพท์สายตรงและเบอร์ติดต่อภายใน สำนักงานไปรษณีย์เขต 6
                และที่ทำการไปรษณีย์ในสังกัด
              </p>
            </div>
          </div>

          {/* Primary Action or Read-Only Status */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {isAdmin ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white rounded-[10px] text-[13.5px] font-medium shadow-[0_1px_3px_0_rgba(2,132,199,0.28),0_1px_2px_-1px_rgba(15,23,42,0.08)] hover:shadow-[0_6px_16px_-4px_rgba(2,132,199,0.35)] transition-all cursor-pointer shrink-0"
              >
                <PlusCircle size={17} strokeWidth={1.75} />
                <span>เพิ่มหมายเลขโทรศัพท์</span>
              </motion.button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 text-[#64748b] dark:text-slate-300 rounded-[10px] text-xs font-medium border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)]">
                <Shield
                  size={14}
                  strokeWidth={1.75}
                  className="text-[#94a3b8]"
                />
                <span>โหมดดูข้อมูล (Read-Only)</span>
              </div>
            )}
          </div>
        </div>

        {/* Executive KPI Summary Widgets (design.md: dashboard-widget) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                หมายเลขทั้งหมด
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                <Phone size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                {stats.totalContacts}
              </span>
              <span className="text-xs text-[#94a3b8]">หมายเลข</span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                ที่ทำการ / หน่วยงาน
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#eff6ff] dark:bg-blue-950/60 text-[#3b82f6] dark:text-blue-400 flex items-center justify-center shrink-0">
                <Building2 size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                {stats.distinctOffices}
              </span>
              <span className="text-xs text-[#94a3b8]">แห่ง</span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                รหัสไปรษณีย์
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Hash size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                {stats.distinctPostalCodes}
              </span>
              <span className="text-xs text-[#94a3b8]">รหัส</span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                พื้นที่ครอบคลุม (ปข.6)
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 flex items-center justify-center shrink-0">
                <MapPin size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                {stats.coveredProvinces}
              </span>
              <span className="text-xs text-[#94a3b8]">/ 9 จังหวัด</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* 2. Elevated Data Table Container (TanStack Table v9 + design.md) */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden transition-colors">
        {/* Integrated Table Header & Omni-Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#e2e8f0] dark:border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-[17px] sm:text-lg font-semibold text-[#0f172a] dark:text-white flex items-center gap-2 leading-[1.4]">
                <span>สมุดรายชื่อหมายเลขโทรศัพท์</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 font-medium font-mono">
                  {hasActiveFilters
                    ? `พบ ${filteredContacts.length} รายการ`
                    : `ทั้งหมด ${filteredContacts.length} รายการ`}
                </span>
              </h2>
              <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                คลิกที่หมายเลขโทรศัพท์เพื่อคัดลอก
                หรือใช้ตัวกรองรหัสไปรษณีย์เพื่อค้นหาอย่างรวดเร็ว
              </p>
            </div>

            {hasActiveFilters && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-[8px] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                <span>ล้างตัวกรอง</span>
              </motion.button>
            )}
          </div>

          {/* Search & Floating Dropdown Filters */}
          <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
            <div className="relative flex-1 min-w-[240px]">
              <Search
                size={16}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
                placeholder="ค้นหาชื่อที่ทำการ, ตำแหน่ง, จังหวัด, รหัส ปณ., หรือเบอร์โทรศัพท์..."
                className="w-full pl-10 pr-9 py-2 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                  title="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#94a3b8] hover:text-[#334155] hover:bg-slate-200/60 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              )}
            </div>

            <div className="flex items-stretch sm:items-center gap-2.5">
              <CustomSelect
                value={postalFilter}
                onChange={(val) => {
                  setPostalFilter(String(val));
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
                options={postalOptions}
                size="md"
                leadingIcon={<SlidersHorizontal size={15} strokeWidth={1.75} />}
                searchable
                searchPlaceholder="ค้นหารหัสไปรษณีย์..."
                className="w-full sm:w-56"
              />
            </div>
          </div>
        </div>

        {/* Desktop Data Table (md+ — Powered by Native TanStack Table v9) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 text-[12px] font-medium text-[#64748b] dark:text-slate-400 select-none"
                >
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | ContactColumnMeta
                      | undefined;
                    const canSort = header.column.getCanSort();
                    const isSorted = header.column.getIsSorted();
                    const isCenter =
                      meta?.headerClassName?.includes("text-center");

                    return (
                      <th
                        key={header.id}
                        scope="col"
                        onClick={
                          canSort
                            ? header.column.getToggleSortingHandler()
                            : undefined
                        }
                        className={`${meta?.headerClassName || "py-2.5 px-4"} ${
                          canSort
                            ? "cursor-pointer hover:text-[#0f172a] dark:hover:text-white transition-colors"
                            : ""
                        }`}
                      >
                        <div
                          className={`inline-flex items-center gap-1.5 ${
                            isCenter ? "justify-center w-full" : ""
                          } ${
                            isSorted
                              ? "text-[#0284c7] dark:text-sky-400 font-semibold"
                              : ""
                          }`}
                        >
                          {header.isPlaceholder ? null : (
                            <table.FlexRender header={header} />
                          )}
                          {canSort && (
                            <span className="inline-flex items-center">
                              {isSorted === "asc" ? (
                                <ArrowUp size={13} strokeWidth={2} />
                              ) : isSorted === "desc" ? (
                                <ArrowDown size={13} strokeWidth={2} />
                              ) : (
                                <ArrowUpDown size={12} className="opacity-45" />
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-[13.5px]">
              {pageRows.length > 0 ? (
                pageRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150 group"
                  >
                    {row.getAllCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as
                        | ContactColumnMeta
                        | undefined;
                      return (
                        <td
                          key={cell.id}
                          className={meta?.cellClassName || "py-3 px-4"}
                        >
                          <table.FlexRender cell={cell} />
                        </td>
                      );
                    })}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="py-16 px-4 text-center">
                    <div className="max-w-sm mx-auto space-y-3">
                      <div className="w-14 h-14 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] ring-8 ring-slate-100/70 dark:ring-slate-800/40 flex items-center justify-center mx-auto">
                        <Phone size={22} strokeWidth={1.75} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[15px] font-semibold text-[#0f172a] dark:text-slate-200">
                          ไม่พบข้อมูลหมายเลขโทรศัพท์
                        </p>
                        <p className="text-[13px] text-[#64748b] dark:text-slate-400">
                          {hasActiveFilters
                            ? "ลองปรับเปลี่ยนคำค้นหา หรือล้างตัวกรองเพื่อดูรายการทั้งหมด"
                            : isAdmin
                              ? "ยังไม่มีข้อมูลในระบบ เริ่มต้นเพิ่มหมายเลขโทรศัพท์แรกได้เลย"
                              : "ยังไม่มีข้อมูลหมายเลขโทรศัพท์ในระบบ"}
                        </p>
                      </div>
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0284c7] dark:text-sky-400 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={2} />
                          <span>ล้างตัวกรองทั้งหมด</span>
                        </button>
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={handleOpenCreate}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                        >
                          <PlusCircle size={14} strokeWidth={2} />
                          <span>เพิ่มหมายเลขโทรศัพท์</span>
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Responsive Card List (< md — driven by TanStack Table v9 rows) */}
        <div className="md:hidden divide-y divide-[#f1f5f9] dark:divide-slate-800/70">
          {pageRows.length > 0 ? (
            pageRows.map((row) => {
              const contact = row.original;
              const isCopied = copiedId === contact.id;
              const prov = REGION_6_PROVINCES.find(
                (p) => p.prefix === contact.postal_code.slice(0, 2),
              );

              return (
                <div
                  key={row.id}
                  className="p-4 space-y-3 hover:bg-[#f8fafc] dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Building2 size={16} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0f172a] dark:text-white leading-snug">
                          {contact.office_name}
                        </p>
                        <p className="text-xs text-[#64748b] dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <Briefcase size={12} strokeWidth={1.75} />
                          <span className="truncate">
                            {contact.position_name}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#f1f5f9] dark:bg-slate-800 text-[#334155] dark:text-slate-200 font-mono text-xs font-semibold border border-[#e2e8f0] dark:border-slate-700">
                        {prov && (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: prov.color }}
                          />
                        )}
                        {contact.postal_code}
                      </span>
                      {prov && (
                        <span className="block text-[10px] text-[#94a3b8] mt-0.5">
                          จ.{prov.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPhone(contact.phone_number, contact.id)
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] font-mono text-xs font-semibold border transition-colors cursor-pointer ${
                        isCopied
                          ? "bg-[#ecfdf5] text-[#059669] border-emerald-200"
                          : "bg-[#f8fafc] dark:bg-slate-800/70 text-[#0f172a] dark:text-slate-100 border-[#e2e8f0] dark:border-slate-700"
                      }`}
                    >
                      <Phone size={13} strokeWidth={1.75} />
                      <span>{contact.phone_number}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyPhone(contact.phone_number, contact.id)
                        }
                        title="คัดลอก"
                        className={`w-8 h-8 rounded-[6px] flex items-center justify-center transition-colors ${
                          isCopied
                            ? "bg-[#ecfdf5] text-[#10b981]"
                            : "text-slate-400 hover:text-[#0284c7] hover:bg-sky-50"
                        }`}
                      >
                        {isCopied ? (
                          <Check size={15} strokeWidth={2} />
                        ) : (
                          <Copy size={15} strokeWidth={1.75} />
                        )}
                      </button>

                      <a
                        href={`tel:${contact.phone_number.replace(/[^0-9]/g, "")}`}
                        title="โทรออก"
                        className="w-8 h-8 rounded-[6px] flex items-center justify-center text-slate-400 hover:text-[#10b981] hover:bg-[#ecfdf5] transition-colors"
                      >
                        <PhoneCall size={15} strokeWidth={1.75} />
                      </a>

                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(contact)}
                            title="แก้ไข"
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                          >
                            <FileEdit size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(contact)}
                            title="ลบ"
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 size={15} strokeWidth={1.75} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-14 px-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center mx-auto">
                <Phone size={20} strokeWidth={1.75} />
              </div>
              <p className="text-sm font-semibold text-[#0f172a] dark:text-slate-200">
                ไม่พบข้อมูลหมายเลขโทรศัพท์
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-[#f1f5f9] text-[#0284c7] text-xs font-semibold"
                >
                  <RotateCcw size={13} />
                  <span>ล้างตัวกรอง</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pagination Footer (driven by TanStack Table v9 RowPagination) */}
        {filteredContacts.length > 0 && (
          <div className="px-4 sm:px-5 py-3.5 bg-[#f8fafc]/80 dark:bg-slate-800/30 border-t border-[#e2e8f0] dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748b] dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                แสดง{" "}
                <span className="font-semibold text-[#0f172a] dark:text-slate-200 font-mono">
                  {fromItem}–{toItem}
                </span>{" "}
                จากทั้งหมด{" "}
                <span className="font-semibold text-[#0f172a] dark:text-slate-200 font-mono">
                  {filteredContacts.length}
                </span>{" "}
                รายการ
              </span>

              <CustomSelect
                value={table.state.pagination.pageSize}
                onChange={(val) => {
                  table.setPageSize(Number(val));
                  table.setPageIndex(0);
                }}
                options={PAGE_SIZE_OPTIONS}
                size="sm"
                placement="top"
                searchable={false}
                className="w-28"
              />
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-[#334155] dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="หน้าก่อนหน้า"
                >
                  <ChevronLeft size={14} strokeWidth={1.75} />
                  <span className="hidden sm:inline">ก่อนหน้า</span>
                </button>

                <div className="flex items-center gap-1 mx-1">
                  {paginationRange.map((item, idx) =>
                    item === "ellipsis" ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1.5 text-[#94a3b8] select-none"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => table.setPageIndex(item - 1)}
                        className={`min-w-[30px] h-[30px] px-2 rounded-[6px] font-mono text-xs font-medium transition-all cursor-pointer ${
                          activePage === item
                            ? "bg-[#0284c7] text-white shadow-[0_1px_2px_0_rgba(2,132,199,0.3)]"
                            : "text-[#64748b] dark:text-slate-400 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-[#334155] dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="หน้าถัดไป"
                >
                  <span className="hidden sm:inline">ถัดไป</span>
                  <ChevronRight size={14} strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Admin Create / Edit Modal (design.md v2.0) */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => !submitting && setModalOpen(false)}
              className="fixed inset-0 bg-[#0f172a]/45 backdrop-blur-sm"
            />

            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-[20px] shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-[#e2e8f0] dark:border-slate-800 overflow-hidden z-10"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-[#f1f5f9] dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 ring-4 ring-sky-50/80 dark:ring-sky-950/30 flex items-center justify-center shrink-0">
                    {modalMode === "create" ? (
                      <PlusCircle size={20} strokeWidth={1.75} />
                    ) : (
                      <FileEdit size={20} strokeWidth={1.75} />
                    )}
                  </div>
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#0f172a] dark:text-white leading-[1.3]">
                      {modalMode === "create"
                        ? "เพิ่มหมายเลขโทรศัพท์ใหม่"
                        : "แก้ไขข้อมูลหมายเลขโทรศัพท์"}
                    </h2>
                    <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                      ระบุข้อมูลที่ทำการ รหัสไปรษณีย์ ตำแหน่ง และเบอร์โทรศัพท์
                    </p>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => !submitting && setModalOpen(false)}
                  aria-label="ปิดหน้าต่าง"
                  className="w-8 h-8 rounded-full hover:bg-[#f1f5f9] dark:hover:bg-slate-800 flex items-center justify-center text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X size={17} strokeWidth={1.75} />
                </motion.button>
              </div>

              {/* Form Body */}
              <form
                onSubmit={handleSubmitForm}
                className="p-6 space-y-4 overflow-y-auto"
              >
                {/* Office Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    ชื่อที่ทำการ / ส่วนงาน{" "}
                    <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="relative">
                    <Building2
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="text"
                      value={formData.office_name}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          office_name: e.target.value,
                        });
                        if (formErrors.office_name) {
                          setFormErrors({ ...formErrors, office_name: "" });
                        }
                      }}
                      placeholder="เช่น ปณ.พิษณุโลก, สำนักงานไปรษณีย์เขต 6, ปณ.แม่สอด"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 transition-all ${
                        formErrors.office_name
                          ? "border-[#ef4444] focus:ring-rose-500/20 focus:border-[#ef4444]"
                          : "border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] focus:ring-sky-500/20 focus:border-[#0284c7]"
                      }`}
                    />
                  </div>
                  {formErrors.office_name && (
                    <p className="inline-flex items-center gap-1 text-xs text-[#ef4444] font-medium">
                      <AlertCircle size={12} strokeWidth={2} />
                      <span>{formErrors.office_name}</span>
                    </p>
                  )}
                </div>

                {/* Postal Code */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    รหัสไปรษณีย์ (5 หลัก){" "}
                    <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="relative">
                    <Hash
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="text"
                      maxLength={5}
                      value={formData.postal_code}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, "");
                        setFormData({ ...formData, postal_code: val });
                        if (formErrors.postal_code) {
                          setFormErrors({ ...formErrors, postal_code: "" });
                        }
                      }}
                      placeholder="เช่น 65000, 63110"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-[13.5px] font-mono bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 transition-all ${
                        formErrors.postal_code
                          ? "border-[#ef4444] focus:ring-rose-500/20 focus:border-[#ef4444]"
                          : "border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] focus:ring-sky-500/20 focus:border-[#0284c7]"
                      }`}
                    />
                  </div>
                  {formErrors.postal_code && (
                    <p className="inline-flex items-center gap-1 text-xs text-[#ef4444] font-medium">
                      <AlertCircle size={12} strokeWidth={2} />
                      <span>{formErrors.postal_code}</span>
                    </p>
                  )}
                </div>

                {/* Position Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    ตำแหน่ง / แผนก <span className="text-[#ef4444]">*</span>
                  </label>
                  <CustomSelect
                    value={positionSelect}
                    onChange={(val) => handlePositionSelectChange(String(val))}
                    options={POSITION_SELECT_OPTIONS}
                    placeholder="เลือกตำแหน่ง / แผนก..."
                    leadingIcon={<Briefcase size={15} strokeWidth={1.75} />}
                    size="md"
                    fullWidth
                    searchable={false}
                    error={
                      Boolean(formErrors.position_name) &&
                      positionSelect !== OTHER_POSITION_VALUE
                    }
                  />
                  <AnimatePresence initial={false}>
                    {positionSelect === OTHER_POSITION_VALUE && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{
                          duration: 0.18,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="pt-1"
                      >
                        <div className="relative">
                          <PenLine
                            size={15}
                            strokeWidth={1.75}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0284c7] dark:text-sky-400 pointer-events-none"
                          />
                          <input
                            ref={customPositionInputRef}
                            type="text"
                            value={customPosition}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCustomPosition(val);
                              setFormData((prev) => ({
                                ...prev,
                                position_name: val,
                              }));
                              if (formErrors.position_name) {
                                setFormErrors((prev) => ({
                                  ...prev,
                                  position_name: "",
                                }));
                              }
                            }}
                            placeholder="ระบุตำแหน่ง / แผนก เช่น งานบริการลูกค้า, ฝ่ายปฏิบัติการ (รป.)"
                            className={`w-full pl-10 pr-3.5 py-2.5 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 transition-all ${
                              formErrors.position_name
                                ? "border-[#ef4444] focus:ring-rose-500/20 focus:border-[#ef4444]"
                                : "border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] focus:ring-sky-500/20 focus:border-[#0284c7]"
                            }`}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {formErrors.position_name && (
                    <p className="inline-flex items-center gap-1 text-xs text-[#ef4444] font-medium">
                      <AlertCircle size={12} strokeWidth={2} />
                      <span>{formErrors.position_name}</span>
                    </p>
                  )}
                </div>

                {/* Phone Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    หมายเลขโทรศัพท์ติดต่อ{" "}
                    <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="relative">
                    <Phone
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="text"
                      value={formData.phone_number}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          phone_number: e.target.value,
                        });
                        if (formErrors.phone_number) {
                          setFormErrors({ ...formErrors, phone_number: "" });
                        }
                      }}
                      placeholder="เช่น 055-258-001 หรือ 055-258-001 ต่อ 101"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-[13.5px] font-mono bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 transition-all ${
                        formErrors.phone_number
                          ? "border-[#ef4444] focus:ring-rose-500/20 focus:border-[#ef4444]"
                          : "border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] focus:ring-sky-500/20 focus:border-[#0284c7]"
                      }`}
                    />
                  </div>
                  {formErrors.phone_number && (
                    <p className="inline-flex items-center gap-1 text-xs text-[#ef4444] font-medium">
                      <AlertCircle size={12} strokeWidth={2} />
                      <span>{formErrors.phone_number}</span>
                    </p>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-[#f1f5f9] dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={submitting}
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-[13.5px] font-medium text-[#64748b] dark:text-slate-300 hover:text-[#0f172a] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 rounded-[10px] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    ยกเลิก
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white rounded-[10px] text-[13.5px] font-medium shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <CircularProgress size={14} color="inherit" />
                        <span>กำลังบันทึก...</span>
                      </>
                    ) : (
                      <>
                        <Save size={15} strokeWidth={1.75} />
                        <span>บันทึกข้อมูล</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
