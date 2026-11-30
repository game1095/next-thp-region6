"use client";

import React, { useState, useMemo } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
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
  RefreshCw,
  Hash,
  Briefcase,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import {
  type OfficeContactItem,
  type ContactFormData,
  createOfficeContact,
  updateOfficeContact,
  deleteOfficeContact,
} from "@/actions/contacts";
import {
  fadeUpVariants,
  modalBackdropVariants,
  modalDialogVariants,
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

const REGION_6_PROVINCES = [
  { prefix: "65", name: "พิษณุโลก" },
  { prefix: "60", name: "นครสวรรค์" },
  { prefix: "63", name: "ตาก" },
  { prefix: "62", name: "กำแพงเพชร" },
  { prefix: "66", name: "พิจิตร" },
  { prefix: "64", name: "สุโขทัย" },
  { prefix: "53", name: "อุตรดิตถ์" },
  { prefix: "67", name: "เพชรบูรณ์" },
  { prefix: "61", name: "อุทัยธานี" },
];

export default function ContactsClient({
  initialContacts,
}: ContactsClientProps) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

  // Data state
  const [contacts, setContacts] =
    useState<OfficeContactItem[]>(initialContacts);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [postalFilter, setPostalFilter] = useState("all");
  const [sortField, setSortField] = useState<
    "postal_code" | "office_name" | "position_name"
  >("postal_code");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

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
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Copy phone handler
  const handleCopyPhone = (phone: string, id: number) => {
    navigator.clipboard.writeText(phone);
    setCopiedId(id);
    sweetAlertToast("success", "คัดลอกหมายเลขโทรศัพท์แล้ว");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setModalMode("create");
    setSelectedContact(null);
    setFormData({
      office_name: "",
      postal_code: "",
      position_name: "",
      phone_number: "",
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (contact: OfficeContactItem) => {
    setModalMode("edit");
    setSelectedContact(contact);
    setFormData({
      office_name: contact.office_name,
      postal_code: contact.postal_code,
      position_name: contact.position_name,
      phone_number: contact.phone_number,
    });
    setFormErrors({});
    setModalOpen(true);
  };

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
    if (!formData.position_name.trim()) {
      errors.position_name = "กรุณากรอกตำแหน่ง / แผนก / สายงาน";
    }
    if (!formData.phone_number.trim()) {
      errors.phone_number = "กรุณากรอกหมายเลขโทรศัพท์";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save (Create or Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      if (modalMode === "create") {
        const res = await createOfficeContact(formData);
        if (res.success && res.contact) {
          setContacts((prev) => [res.contact, ...prev]);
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
        const res = await updateOfficeContact(selectedContact.id, formData);
        if (res.success && res.contact) {
          setContacts((prev) =>
            prev.map((c) => (c.id === selectedContact.id ? res.contact : c)),
          );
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
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Handler
  const handleDelete = async (contact: OfficeContactItem) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบหมายเลขโทรศัพท์?",
      text: `คุณต้องการลบข้อมูลหมายเลข ${contact.phone_number} (${contact.office_name}) หรือไม่ การกระทำนี้ไม่สามารถย้อนกลับได้`,
      confirmButtonText: "ลบข้อมูล",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
    });

    if (!confirmed) return;

    try {
      const res = await deleteOfficeContact(contact.id);
      if (res.success) {
        setContacts((prev) => prev.filter((c) => c.id !== contact.id));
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
  };

  // Sorting toggle
  const handleSort = (
    field: "postal_code" | "office_name" | "position_name",
  ) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setCurrentPage(1);
  };

  // Distinct postal codes for quick filtering
  const distinctPostalCodes = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => {
      if (c.postal_code) set.add(c.postal_code);
    });
    return Array.from(set).sort();
  }, [contacts]);

  // Filtered & Sorted contacts
  const filteredContacts = useMemo(() => {
    let result = [...contacts];

    // Postal code filter
    if (postalFilter !== "all") {
      result = result.filter((c) => c.postal_code === postalFilter);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.office_name.toLowerCase().includes(q) ||
          c.position_name.toLowerCase().includes(q) ||
          c.phone_number.toLowerCase().includes(q) ||
          c.postal_code.includes(q),
      );
    }

    // Sorting
    result.sort((a, b) => {
      const valA = (a[sortField] || "").toString().toLowerCase();
      const valB = (b[sortField] || "").toString().toLowerCase();
      const cmp = valA.localeCompare(valB, "th");
      return sortOrder === "asc" ? cmp : -cmp;
    });

    return result;
  }, [contacts, postalFilter, searchQuery, sortField, sortOrder]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const paginatedContacts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredContacts.slice(start, start + pageSize);
  }, [filteredContacts, currentPage, pageSize]);

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0 shadow-xs">
              <Phone size={20} strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>จัดการหมายเลขโทรศัพท์</span>
                <span className="font-mono text-xs font-semibold text-sky-600 bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 px-2 py-0.5 rounded-full">
                  {contacts.length} หมายเลข
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                สมุดโทรศัพท์สายตรงและเบอร์ติดต่อภายใน สำนักงานไปรษณีย์เขต 6
                และที่ทำการ ปณ.
              </p>
            </div>
          </div>
        </div>

        {/* Right side controls: Role Badge + Admin Add Button */}
        <div className="flex items-center gap-3">
          {isAdmin ? (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs hover:shadow-md transition-all active:scale-98 cursor-pointer"
            >
              <PlusCircle size={16} strokeWidth={2} />
              <span>เพิ่มหมายเลขโทรศัพท์</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700">
              <Shield size={14} className="text-slate-500" />
              <span>โหมดดูข้อมูล (Read-Only)</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[260px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="ค้นหาชื่อที่ทำการ, ตำแหน่ง, รหัส ปณ., หรือเบอร์โทรศัพท์..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Postal Code Dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={postalFilter}
              onChange={(e) => {
                setPostalFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all cursor-pointer"
            >
              <option value="all">รหัสไปรษณีย์ทั้งหมด</option>
              {distinctPostalCodes.map((code) => {
                const prov = REGION_6_PROVINCES.find(
                  (p) => p.prefix === code.slice(0, 2),
                );
                return (
                  <option key={code} value={code}>
                    {code} {prov ? `(${prov.name})` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          {(searchQuery || postalFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPostalFilter("all");
                setCurrentPage(1);
              }}
              className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg transition-colors text-xs"
              title="ล้างตัวกรอง"
            >
              <RefreshCw size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4 w-32">
                  <button
                    type="button"
                    onClick={() => handleSort("postal_code")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <span>รหัส ปณ.</span>
                    {sortField === "postal_code" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp size={12} className="text-sky-600" />
                      ) : (
                        <ArrowDown size={12} className="text-sky-600" />
                      )
                    ) : (
                      <ArrowUpDown size={11} className="opacity-50" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort("office_name")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <span>ที่ทำการ / หน่วยงาน</span>
                    {sortField === "office_name" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp size={12} className="text-sky-600" />
                      ) : (
                        <ArrowDown size={12} className="text-sky-600" />
                      )
                    ) : (
                      <ArrowUpDown size={11} className="opacity-50" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort("position_name")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <span>ตำแหน่ง</span>
                    {sortField === "position_name" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp size={12} className="text-sky-600" />
                      ) : (
                        <ArrowDown size={12} className="text-sky-600" />
                      )
                    ) : (
                      <ArrowUpDown size={11} className="opacity-50" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4">หมายเลขโทรศัพท์</th>
                <th className="py-3 px-4 text-center w-32">
                  {isAdmin ? "จัดการ" : "การติดต่อ"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-[13px]">
              {paginatedContacts.length > 0 ? (
                paginatedContacts.map((contact, idx) => {
                  const globalIdx = (currentPage - 1) * pageSize + idx + 1;
                  const isCopied = copiedId === contact.id;
                  const prov = REGION_6_PROVINCES.find(
                    (p) => p.prefix === contact.postal_code.slice(0, 2),
                  );

                  return (
                    <tr
                      key={contact.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* Number */}
                      <td className="py-3 px-4 text-center text-slate-400 font-mono text-[11px]">
                        {globalIdx}
                      </td>

                      {/* Postal Code */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border border-slate-200 dark:border-slate-700">
                          <Hash size={11} className="text-slate-400" />
                          <span>{contact.postal_code}</span>
                        </div>
                        {prov && (
                          <span className="block text-[10px] text-slate-400 mt-0.5 font-medium">
                            จ.{prov.name}
                          </span>
                        )}
                      </td>

                      {/* Office Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                            <Building2 size={14} />
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white leading-snug block">
                              {contact.office_name}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Position Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <Briefcase
                            size={13}
                            className="text-slate-400 shrink-0"
                          />
                          <span className="font-medium">
                            {contact.position_name}
                          </span>
                        </div>
                      </td>

                      {/* Phone Number */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm tracking-wide">
                            {contact.phone_number}
                          </span>
                        </div>
                      </td>

                      {/* Action buttons adhering to design.md table-action-group */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          {/* Copy Phone */}
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPhone(contact.phone_number, contact.id)
                            }
                            title="คัดลอกหมายเลขโทรศัพท์"
                            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                              isCopied
                                ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                : "hover:bg-slate-100 text-slate-400 hover:text-sky-600 border-transparent hover:border-slate-200"
                            }`}
                          >
                            {isCopied ? (
                              <Check size={14} />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>

                          {/* Click to Call */}
                          <a
                            href={`tel:${contact.phone_number.replace(/[^0-9]/g, "")}`}
                            title={`โทรออก: ${contact.phone_number}`}
                            className="p-1.5 rounded-md hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 transition-colors border border-transparent hover:border-emerald-200"
                          >
                            <PhoneCall size={14} />
                          </a>

                          {/* Admin Edit & Delete Actions */}
                          {isAdmin && (
                            <>
                              <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(contact)}
                                title="แก้ไขข้อมูล"
                                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                              >
                                <FileEdit size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(contact)}
                                title="ลบทิ้ง"
                                className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="max-w-xs mx-auto space-y-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                        <Phone size={20} />
                      </div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        ไม่พบข้อมูลหมายเลขโทรศัพท์
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {searchQuery || postalFilter !== "all"
                          ? "ลองปรับเปลี่ยนคำค้นหา หรือรีเซ็ตตัวกรอง"
                          : isAdmin
                            ? "ยังไม่มีข้อมูลในระบบ กดปุ่ม 'เพิ่มหมายเลขโทรศัพท์' เพื่อเริ่มต้น"
                            : "ยังไม่มีข้อมูลหมายเลขโทรศัพท์ในระบบ"}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {filteredContacts.length > 0 && (
          <div className="px-4 py-3 bg-slate-50/50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div>
              แสดง {(currentPage - 1) * pageSize + 1} ถึง{" "}
              {Math.min(currentPage * pageSize, filteredContacts.length)}{" "}
              จากทั้งหมด{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {filteredContacts.length}
              </span>{" "}
              รายการ
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="หน้าก่อนหน้า"
              >
                <ChevronLeft size={14} />
              </button>

              <span className="px-2 font-mono font-medium">
                หน้า {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="หน้าถัดไป"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admin Create / Edit Modal adhering to design.md sweet-alert-modal & modal design */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              variants={modalBackdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={() => !submitting && setModalOpen(false)}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            />

            {/* Modal Dialog */}
            <motion.div
              variants={modalDialogVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                    {modalMode === "create" ? (
                      <PlusCircle size={20} strokeWidth={2} />
                    ) : (
                      <FileEdit size={20} strokeWidth={2} />
                    )}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                      {modalMode === "create"
                        ? "เพิ่มหมายเลขโทรศัพท์ใหม่"
                        : "แก้ไขข้อมูลหมายเลขโทรศัพท์"}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ระบุข้อมูลที่ทำการ รหัสไปรษณีย์ ตำแหน่ง และเบอร์โทรศัพท์
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => !submitting && setModalOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
                {/* Office Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    ชื่อที่ทำการ / ส่วนงาน{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.office_name}
                    onChange={(e) => {
                      setFormData({ ...formData, office_name: e.target.value });
                      if (formErrors.office_name) {
                        setFormErrors({ ...formErrors, office_name: "" });
                      }
                    }}
                    placeholder="เช่น ปณ.พิษณุโลก, สำนักงานไปรษณีย์เขต 6, ปณ.แม่สอด"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                  />
                  {formErrors.office_name && (
                    <p className="text-[11px] text-rose-500 font-medium">
                      {formErrors.office_name}
                    </p>
                  )}
                </div>

                {/* Postal Code & Province */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      รหัสไปรษณีย์ (5 หลัก){" "}
                      <span className="text-rose-500">*</span>
                    </label>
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
                      className="w-full px-3.5 py-2 text-xs sm:text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                    />
                    {formErrors.postal_code && (
                      <p className="text-[11px] text-rose-500 font-medium">
                        {formErrors.postal_code}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      จังหวัดที่สังกัด (ตามรหัส)
                    </label>
                    <div className="px-3.5 py-2 text-xs sm:text-sm bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-400">
                      {formData.postal_code.length >= 2
                        ? REGION_6_PROVINCES.find(
                            (p) =>
                              p.prefix === formData.postal_code.slice(0, 2),
                          )?.name || "นอกเขต 9 จังหวัด ปข.6"
                        : "ระบุรหัสไปรษณีย์เพื่อดูจังหวัด"}
                    </div>
                  </div>
                </div>

                {/* Position Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    ตำแหน่ง / แผนก <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.position_name}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        position_name: e.target.value,
                      });
                      if (formErrors.position_name) {
                        setFormErrors({ ...formErrors, position_name: "" });
                      }
                    }}
                    placeholder="เช่น หัวหน้าไปรษณีย์, งานบริการลูกค้า, ฝ่ายปฏิบัติการ (รป.)"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                  />
                  {formErrors.position_name && (
                    <p className="text-[11px] text-rose-500 font-medium">
                      {formErrors.position_name}
                    </p>
                  )}
                </div>

                {/* Phone Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    หมายเลขโทรศัพท์ติดต่อ{" "}
                    <span className="text-rose-500">*</span>
                  </label>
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
                    className="w-full px-3.5 py-2 text-xs sm:text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                  />
                  {formErrors.phone_number && (
                    <p className="text-[11px] text-rose-500 font-medium">
                      {formErrors.phone_number}
                    </p>
                  )}
                </div>

                {/* Footer Buttons adhering to design.md sweet-alert-modal */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-xs hover:shadow-md transition-all active:scale-98 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <CircularProgress size={14} color="inherit" />
                        <span>กำลังบันทึก...</span>
                      </>
                    ) : (
                      <>
                        <Save size={14} />
                        <span>บันทึกข้อมูล</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
