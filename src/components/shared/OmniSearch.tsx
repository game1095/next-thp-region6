"use client";

import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Search,
  FileText,
  BookMarked,
  CalendarClock,
  Megaphone,
  BookOpen,
  Users,
  Building2,
  Trash2,
  SlidersHorizontal,
  UploadCloud,
  Sparkles,
  Award,
  History,
  FileSpreadsheet,
  Database,
  X,
  LayoutGrid,
  Globe,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, dropdownPopVariants } from "@/lib/animations";

interface OmniSearchProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function OmniSearch({
  open: controlledOpen,
  onOpenChange,
}: OmniSearchProps) {
  const { data: session } = useSession();
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const isAdmin = session?.user?.role === "admin";
  const isDepartmentUser = session?.user?.role === "department_user";
  const isLocalPoUser = session?.user?.role === "local_po_user";
  const canAccessNews = !isLocalPoUser;
  const canTrackDocuments =
    isAdmin || isDepartmentUser || isLocalPoUser;

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = onOpenChange || setInternalOpen;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [isOpen, setIsOpen]);

  const navigate = (path: string) => {
    setIsOpen(false);
    router.push(path);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          <motion.div
            variants={dropdownPopVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <Command
              label="Omni Search"
              className="flex flex-col w-full focus:outline-none"
            >
              <div className="flex items-center px-4 border-b border-slate-100 dark:border-slate-800">
                <Search
                  size={18}
                  strokeWidth={1.75}
                  className="text-slate-400 mr-2 shrink-0"
                />
                <Command.Input
                  value={query}
                  onValueChange={setQuery}
                  placeholder="พิมพ์เพื่อค้นหาทุกอย่างในระบบ (เอกสาร, ข่าว, คู่มือ, เมนู)..."
                  className="w-full py-4 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  autoFocus
                />
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md cursor-pointer"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <Command.List className="max-h-80 overflow-y-auto p-2">
                <Command.Empty className="py-6 text-center text-sm text-slate-500">
                  ไม่พบผลลัพธ์ที่ตรงกับคำค้นหา
                </Command.Empty>

                <Command.Group
                  heading="เมนูหลัก"
                  className="px-2 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider"
                >
                  <Command.Item
                    onSelect={() => navigate("/dashboard")}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-medium"
                  >
                    <LayoutGrid
                      size={16}
                      strokeWidth={1.75}
                      className="text-sky-600"
                    />
                    <span>แดชบอร์ดบริหารงาน (Dashboard)</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => navigate("/")}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Globe
                      size={16}
                      strokeWidth={1.75}
                      className="text-slate-400"
                    />
                    <span>หน้าแรก</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => navigate("/documents")}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <FileText
                      size={16}
                      strokeWidth={1.75}
                      className="text-sky-600"
                    />
                    <span>บันทึกข้อความและคำสั่ง (Documents)</span>
                  </Command.Item>
                  {(isAdmin || isDepartmentUser) && (
                    <Command.Item
                      onSelect={() => navigate("/documents/registry")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <BookMarked
                        size={16}
                        strokeWidth={1.75}
                        className="text-indigo-600"
                      />
                      <span>ทะเบียนเลขที่ออก / บันทึกเรื่องตามเลขที่ (Registry)</span>
                    </Command.Item>
                  )}
                  {canTrackDocuments && (
                    <Command.Item
                      onSelect={() => navigate("/documents/tracking")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <CalendarClock
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>
                        {isLocalPoUser
                          ? "ปฏิทินงานที่ต้องส่ง (Due Date Calendar)"
                          : "ปฏิทินติดตามกำหนดส่งงาน (Due Date Tracking)"}
                      </span>
                    </Command.Item>
                  )}
                  {canAccessNews && (
                    <Command.Item
                      onSelect={() => navigate("/news")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Megaphone
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ข่าวประชาสัมพันธ์ (News)</span>
                    </Command.Item>
                  )}
                  <Command.Item
                    onSelect={() => navigate("/systems")}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <BookOpen
                      size={16}
                      strokeWidth={1.75}
                      className="text-sky-600"
                    />
                    <span>ระบบงานและคู่มือปฏิบัติหน้าที่</span>
                  </Command.Item>
                </Command.Group>

                {isDepartmentUser && (
                  <Command.Group
                    heading="จัดการเนื้อหาหน้าแรก"
                    className="mt-2 px-2 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider"
                  >
                    <Command.Item
                      onSelect={() => navigate("/admin/popups")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Sparkles
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ป๊อปอัปต้อนรับหน้าแรก</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/executives")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Award
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ทำเนียบผู้บริหาร ปข.6</span>
                    </Command.Item>
                  </Command.Group>
                )}

                {isAdmin && (
                  <Command.Group
                    heading="ระบบบริหารจัดการของผู้ดูแล"
                    className="mt-2 px-2 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider"
                  >
                    <Command.Item
                      onSelect={() => navigate("/admin/users")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Users
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ผู้ใช้งานและสิทธิ์</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/departments")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Building2
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ส่วนงานและที่ทำการ ปข.6</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/popups")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Sparkles
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ป๊อปอัปต้อนรับหน้าแรก</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/executives")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Award
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ทำเนียบผู้บริหาร ปข.6</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/settings")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <SlidersHorizontal
                        size={16}
                        strokeWidth={1.75}
                        className="text-slate-500"
                      />
                      <span>ประเภทบันทึกข้อความ & คู่มือ</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/uploads")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <UploadCloud
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>ตั้งค่าการอัปโหลดไฟล์</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/trash")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2
                        size={16}
                        strokeWidth={1.75}
                        className="text-amber-500"
                      />
                      <span>ถังขยะและพื้นที่จัดเก็บ</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/logs")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <History
                        size={16}
                        strokeWidth={1.75}
                        className="text-slate-500"
                      />
                      <span>ประวัติการใช้งาน</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/export")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <FileSpreadsheet
                        size={16}
                        strokeWidth={1.75}
                        className="text-emerald-600"
                      />
                      <span>รายงานและส่งออก (Export Excel)</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => navigate("/admin/architecture")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Database
                        size={16}
                        strokeWidth={1.75}
                        className="text-sky-600"
                      />
                      <span>
                        โครงสร้างฐานข้อมูล & คู่มือติดตั้ง (ER-Diagram / Setup)
                      </span>
                    </Command.Item>
                  </Command.Group>
                )}
              </Command.List>

              <div className="flex items-center justify-between px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                <span>
                  กด{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[10px]">
                    ↑
                  </kbd>{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[10px]">
                    ↓
                  </kbd>{" "}
                  เพื่อเลือก
                </span>
                <span>
                  กด{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[10px]">
                    Enter
                  </kbd>{" "}
                  เพื่อยืนยัน
                </span>
                <span>
                  กด{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[10px]">
                    ESC
                  </kbd>{" "}
                  เพื่อปิด
                </span>
              </div>
            </Command>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
