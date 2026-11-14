"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useLegacyTable,
  getCoreRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import LocalPoBadge from "@/components/shared/LocalPoBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import {
  createUserAdmin,
  updateUserAdmin,
  toggleUserStatusAdmin,
  deleteUserAdmin,
  resetUserPasswordAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
  deleteDepartmentAdmin,
  createDocTypeAdmin,
  toggleDocTypeStatusAdmin,
  deleteDocTypeAdmin,
  createSystemCategoryAdmin,
  updateSystemConfigAdmin,
  createLocalPoAdmin,
  updateLocalPoAdmin,
  toggleLocalPoStatusAdmin,
  deleteLocalPoAdmin,
  restoreNewsAdmin,
  hardDeleteNewsAdmin,
  emptyTrashAdmin,
  scanOrphanFilesAdmin,
  cleanOrphanFilesAdmin,
  getAcknowledgementExportDataAdmin,
} from "@/actions/admin";
import {
  Users,
  Building2,
  History,
  SlidersHorizontal,
  Trash2,
  RotateCcw,
  FileText,
  Plus,
  PlusCircle,
  CheckCircle2,
  Ban,
  X,
  Key,
  FileEdit,
  Save,
  MapPin,
  Search,
  FileSpreadsheet,
  HardDrive,
  Bell,
  Download,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Info,
  Shield,
  Eye,
  Check,
  Phone,
  ChevronLeft,
  ChevronRight,
  Clock,
  Calendar,
  ShieldCheck,
  Mail,
  Layers,
  Lock,
  EyeOff,
  User,
  AtSign,
  Sparkles,
  KeyRound,
  UserCheck,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import { restoreDocument, hardDeleteDocument } from "@/actions/documents";
import { motion, AnimatePresence } from "framer-motion";
import {
  fadeUpVariants,
  modalBackdropVariants,
  modalDialogVariants,
} from "@/lib/animations";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { user_role } from "@prisma/client";

interface Department {
  id: number;
  code: string;
  name: string;
  is_active: boolean | null;
}

interface LocalPo {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
  is_active?: boolean | null;
}

interface UserItem {
  id: number;
  username: string;
  full_name: string;
  phone_number: string | null;
  role: user_role | null;
  is_active: boolean | null;
  created_at: Date | string | null;
  departments: Department | null;
  local_pos: LocalPo | null;
  department_id?: number | null;
  local_po_id?: number | null;
}

interface AuditLogItem {
  id: number;
  action: string;
  table_name: string;
  record_id: number | null;
  details: any;
  ip_address?: string | null;
  created_at: Date | string | null;
  users: { id: number; username: string; full_name: string } | null;
}

interface AdminClientProps {
  initialUsers: UserItem[];
  departments: Department[];
  localPos: LocalPo[];
  auditLogs: AuditLogItem[];
  docTypes?: any[];
  systemCategories?: any[];
  systemConfigs?: any[];
  deletedDocuments?: any[];
  deletedNews?: any[];
}

export default function AdminClient({
  initialUsers,
  departments,
  localPos,
  auditLogs,
  docTypes = [],
  systemCategories = [],
  systemConfigs = [],
  deletedDocuments = [],
  deletedNews = [],
}: AdminClientProps) {
  const router = useRouter();

  // Active Tab: 6 tabs according to function.md Section 6
  const [activeTab, setActiveTab] = useState<
    "users" | "depts" | "trash" | "customization" | "logs" | "export"
  >("users");

  const [loading, setLoading] = useState(false);

  // -------------------------------------------------------------
  // Modals state
  // -------------------------------------------------------------
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editUserModalOpen, setEditUserModalOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] =
    useState<UserItem | null>(null);

  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editDeptModalOpen, setEditDeptModalOpen] = useState(false);
  const [selectedDeptForEdit, setSelectedDeptForEdit] =
    useState<Department | null>(null);

  const [resetPasswordModalOpen, setResetPasswordModalOpen] = useState(false);
  const [selectedUserForReset, setSelectedUserForReset] =
    useState<UserItem | null>(null);

  const [localPoModalOpen, setLocalPoModalOpen] = useState(false);
  const [editLocalPoModalOpen, setEditLocalPoModalOpen] = useState(false);
  const [selectedLocalPoForEdit, setSelectedLocalPoForEdit] =
    useState<LocalPo | null>(null);

  // -------------------------------------------------------------
  // User Form State
  // -------------------------------------------------------------
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [role, setRole] = useState<user_role>("department_user");
  const [deptId, setDeptId] = useState<number | "">(departments[0]?.id || "");
  const [localPoId, setLocalPoId] = useState<number | "">("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("ALL");
  const [showPassword, setShowPassword] = useState(false);

  // Reset Password Form
  const [newPassword, setNewPassword] = useState("");

  // -------------------------------------------------------------
  // Department Form State
  // -------------------------------------------------------------
  const [deptCode, setDeptCode] = useState("");
  const [deptName, setDeptName] = useState("");

  // -------------------------------------------------------------
  // Local PO Form State
  // -------------------------------------------------------------
  const [poCode, setPoCode] = useState("");
  const [poName, setPoName] = useState("");
  const [poProvince, setPoProvince] = useState("");
  const [poPostcode, setPoPostcode] = useState("");
  const [poContactInfo, setPoContactInfo] = useState("");
  const [localPoSearch, setLocalPoSearch] = useState("");

  // -------------------------------------------------------------
  // Trash & Storage Maintenance State
  // -------------------------------------------------------------
  const [trashSubTab, setTrashSubTab] = useState<"docs" | "news">("docs");
  const [orphanScanning, setOrphanScanning] = useState(false);
  const [orphanCleaning, setOrphanCleaning] = useState(false);
  const [orphanResult, setOrphanResult] = useState<{
    scanned: boolean;
    files: { name: string; sizeKb: number; path: string }[];
    totalSizeKb: number;
  }>({ scanned: false, files: [], totalSizeKb: 0 });

  // -------------------------------------------------------------
  // System Customization State
  // -------------------------------------------------------------
  const [newDocTypeName, setNewDocTypeName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDeptId, setNewCategoryDeptId] = useState<number | "">(
    departments[0]?.id || "",
  );

  const [maxFileSize, setMaxFileSize] = useState(
    systemConfigs.find((c) => c.config_key === "max_file_size_mb")
      ?.config_value || "20",
  );
  const [allowedTypes, setAllowedTypes] = useState(
    systemConfigs.find((c) => c.config_key === "allowed_file_types")
      ?.config_value || "pdf,doc,docx,xls,xlsx,zip,jpg,png",
  );
  const [autoArchiveDays, setAutoArchiveDays] = useState(
    systemConfigs.find((c) => c.config_key === "auto_archive_days")
      ?.config_value || "365",
  );

  // Broadcast Announcement State
  const [broadcastEnabled, setBroadcastEnabled] = useState(
    systemConfigs.find((c) => c.config_key === "broadcast_enabled")
      ?.config_value === "true",
  );
  const [broadcastMessage, setBroadcastMessage] = useState(
    systemConfigs.find((c) => c.config_key === "broadcast_message")
      ?.config_value || "",
  );
  const [broadcastType, setBroadcastType] = useState<
    "info" | "warning" | "danger"
  >(
    (systemConfigs.find((c) => c.config_key === "broadcast_type")
      ?.config_value as any) || "info",
  );

  // -------------------------------------------------------------
  // Audit Logs State
  // -------------------------------------------------------------
  const [logActionFilter, setLogActionFilter] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logPageSize, setLogPageSize] = useState(15);

  // -------------------------------------------------------------
  // Export State
  // -------------------------------------------------------------
  const [exportLoading, setExportLoading] = useState(false);
  const [exportData, setExportData] = useState<any[]>([]);
  const [exportLoaded, setExportLoaded] = useState(false);
  const [exportSearch, setExportSearch] = useState("");

  // -------------------------------------------------------------
  // Select Options (design.md compliant)
  // -------------------------------------------------------------
  const userRoleFilterOptions: SelectOption[] = [
    {
      value: "ALL",
      label: "ทุกระดับสิทธิ์",
      icon: <Users size={13} className="text-slate-400" />,
    },
    {
      value: "admin",
      label: "ผู้ดูแลระบบ (Admin)",
      dotColor: "#dc2626",
      icon: (
        <ShieldCheck size={13} className="text-rose-600 dark:text-rose-400" />
      ),
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
          Admin
        </span>
      ),
    },
    {
      value: "department_user",
      label: "เจ้าหน้าที่ส่วนงาน",
      dotColor: "#0284c7",
      icon: <Building2 size={13} className="text-sky-600 dark:text-sky-400" />,
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
          ส่วนงาน
        </span>
      ),
    },
    {
      value: "local_po_user",
      label: "เจ้าหน้าที่ ปณ. ปลายทาง",
      dotColor: "#10b981",
      icon: (
        <Mail size={13} className="text-emerald-600 dark:text-emerald-400" />
      ),
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
          ปณ. ปลายทาง
        </span>
      ),
    },
  ];

  const roleOptions: SelectOption[] = [
    {
      value: "department_user",
      label: "เจ้าหน้าที่ส่วนงาน (Department User)",
      subLabel: "จัดการเอกสารและระบบงานประจำฝ่าย",
      dotColor: "#0284c7",
      icon: <Building2 size={14} className="text-sky-600 dark:text-sky-400" />,
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
          ส่วนงาน
        </span>
      ),
    },
    {
      value: "local_po_user",
      label: "เจ้าหน้าที่ ปณ. ปลายทาง (Local PO User)",
      subLabel: "ลงนามรับทราบคำสั่งการและเปิดอ่านคู่มือ",
      dotColor: "#10b981",
      icon: (
        <Mail size={14} className="text-emerald-600 dark:text-emerald-400" />
      ),
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          ปณ. ปลายทาง
        </span>
      ),
    },
    {
      value: "admin",
      label: "ผู้ดูแลระบบ (Admin)",
      subLabel: "สิทธิ์สูงสุดในการจัดการระบบทั้งหมด",
      dotColor: "#dc2626",
      icon: (
        <ShieldCheck size={14} className="text-rose-600 dark:text-rose-400" />
      ),
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          ผู้ดูแลระบบ
        </span>
      ),
    },
  ];

  const deptOptions: SelectOption[] = useMemo(() => {
    return departments.map((d) => ({
      value: d.id,
      label: `ฝ่าย ${d.code} - ${d.name}`,
      dotColor: departmentColors[d.code]?.color || "#0284c7",
      badge: <DepartmentBadge code={d.code} />,
    }));
  }, [departments]);

  const localPoOptions: SelectOption[] = useMemo(
    () => [
      { value: "", label: "-- กรุณาเลือกที่ทำการไปรษณีย์ --" },
      ...localPos.map((p) => ({
        value: p.id,
        label: `${p.po_code} ปณ.${p.name}`,
        subLabel: p.province
          ? `จ.${p.province}${p.postcode ? ` ${p.postcode}` : ""}`
          : undefined,
        dotColor: "#10b981",
      })),
    ],
    [localPos],
  );

  const categoryDeptOptions: SelectOption[] = useMemo(() => {
    return departments.map((d) => ({
      value: d.id,
      label: `ฝ่าย ${d.code} - ${d.name}`,
      dotColor: departmentColors[d.code]?.color || "#0284c7",
      badge: <DepartmentBadge code={d.code} />,
    }));
  }, [departments]);

  const broadcastTypeOptions: SelectOption[] = [
    {
      value: "info",
      label: "ข้อมูลทั่วไป (Info / สีฟ้า)",
      subLabel: "สำหรับแจ้งข่าวสารและประกาศทั่วไป",
      dotColor: "#0284c7",
      icon: <Info size={14} className="text-sky-600 dark:text-sky-400" />,
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 rounded">
          สีฟ้า
        </span>
      ),
    },
    {
      value: "warning",
      label: "แจ้งเตือนเฝ้าระวัง (Warning / สีส้ม)",
      subLabel: "สำหรับการบำรุงรักษาและกำหนดการสำคัญ",
      dotColor: "#f59e0b",
      icon: <AlertTriangle size={14} className="text-amber-500" />,
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 rounded">
          สีส้ม
        </span>
      ),
    },
    {
      value: "danger",
      label: "แจ้งเตือนฉุกเฉิน / ปิดระบบ (Danger / สีแดง)",
      subLabel: "สำหรับเหตุฉุกเฉินหรือระบบขัดข้อง",
      dotColor: "#ef4444",
      icon: <AlertCircle size={14} className="text-rose-500" />,
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded">
          สีแดง
        </span>
      ),
    },
  ];

  const autoArchiveOptions: SelectOption[] = [
    {
      value: "90",
      label: "90 วัน (3 เดือน)",
      icon: <Clock size={14} className="text-slate-400" />,
    },
    {
      value: "180",
      label: "180 วัน (6 เดือน)",
      icon: <Clock size={14} className="text-slate-400" />,
    },
    {
      value: "365",
      label: "365 วัน (1 ปี)",
      subLabel: "ค่ามาตรฐานที่แนะนำ",
      dotColor: "#0284c7",
      icon: <Calendar size={14} className="text-sky-500" />,
      badge: (
        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 rounded">
          แนะนำ
        </span>
      ),
    },
    {
      value: "730",
      label: "730 วัน (2 ปี)",
      icon: <Calendar size={14} className="text-slate-400" />,
    },
    {
      value: "0",
      label: "ปิดการจัดเก็บอัตโนมัติ (ไม่จำกัดเวลา)",
      dotColor: "#94a3b8",
      icon: <Ban size={14} className="text-slate-400" />,
    },
  ];

  const logPageSizeOptions: SelectOption[] = [
    { value: 10, label: "10 แถว" },
    { value: 15, label: "15 แถว" },
    { value: 25, label: "25 แถว" },
    { value: 50, label: "50 แถว" },
    { value: 100, label: "100 แถว" },
  ];

  // -------------------------------------------------------------
  // Handlers: User Management (function.md 6.1)
  // -------------------------------------------------------------
  const handleOpenCreateUser = () => {
    setUsername("");
    setPassword("");
    setFullName("");
    setPhoneNumber("");
    setRole("department_user");
    setDeptId(departments[0]?.id || "");
    setLocalPoId(localPos[0]?.id || "");
    setShowPassword(false);
    setUserModalOpen(true);
  };

  const handleGeneratePassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const newPass = `Thp6@${randomDigits}`;
    setPassword(newPass);
    setShowPassword(true);
    sweetAlertToast("info", `สร้างรหัสผ่านเริ่มต้น: ${newPass}`);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !fullName) return;

    if (role === "department_user" && !deptId) {
      await sweetAlertError("ข้อมูลไม่ครบถ้วน", "กรุณาเลือกสังกัดส่วนงาน");
      return;
    }
    if (role === "local_po_user" && !localPoId) {
      await sweetAlertError(
        "ข้อมูลไม่ครบถ้วน",
        "กรุณาเลือกที่ทำการไปรษณีย์ปลายทาง",
      );
      return;
    }

    setLoading(true);
    try {
      await createUserAdmin({
        username: username.trim(),
        password: password.trim(),
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim() || undefined,
        role,
        department_id:
          role === "department_user" && deptId ? Number(deptId) : undefined,
        local_po_id:
          role === "local_po_user" && localPoId ? Number(localPoId) : undefined,
      });
      setUserModalOpen(false);
      await sweetAlertSuccess("สำเร็จ", "สร้างบัญชีผู้ใช้งานใหม่เรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการสร้างผู้ใช้งาน",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditUser = (u: UserItem) => {
    setSelectedUserForEdit(u);
    setFullName(u.full_name);
    setPhoneNumber(u.phone_number || "");
    setRole(u.role || "department_user");
    setDeptId(u.departments?.id || u.department_id || departments[0]?.id || "");
    setLocalPoId(u.local_pos?.id || u.local_po_id || localPos[0]?.id || "");
    setEditUserModalOpen(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForEdit || !fullName.trim()) return;

    if (role === "department_user" && !deptId) {
      await sweetAlertError("ข้อมูลไม่ครบถ้วน", "กรุณาเลือกสังกัดส่วนงาน");
      return;
    }
    if (role === "local_po_user" && !localPoId) {
      await sweetAlertError(
        "ข้อมูลไม่ครบถ้วน",
        "กรุณาเลือกที่ทำการไปรษณีย์ปลายทาง",
      );
      return;
    }

    setLoading(true);
    try {
      await updateUserAdmin(selectedUserForEdit.id, {
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim() || undefined,
        role,
        department_id:
          role === "department_user" && deptId ? Number(deptId) : null,
        local_po_id:
          role === "local_po_user" && localPoId ? Number(localPoId) : null,
      });
      setEditUserModalOpen(false);
      setSelectedUserForEdit(null);
      await sweetAlertSuccess("สำเร็จ", "แก้ไขข้อมูลผู้ใช้งานเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถแก้ไขข้อมูลได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (
    userId: number,
    currentStatus: boolean,
    name: string,
  ) => {
    const confirmed = await sweetAlertConfirm({
      title: currentStatus ? "ยืนยันระงับการใช้งาน?" : "ยืนยันเปิดใช้งานบัญชี?",
      text: `คุณต้องการ${currentStatus ? "ระงับ" : "เปิด"}สิทธิ์การใช้งานของ "${name}" หรือไม่?`,
      confirmButtonText: currentStatus ? "ระงับการใช้งาน" : "เปิดใช้งาน",
      isDanger: currentStatus,
      icon: currentStatus ? "warning" : "question",
    });

    if (!confirmed) return;

    try {
      await toggleUserStatusAdmin(userId, !currentStatus);
      await sweetAlertSuccess(
        "อัปเดตสถานะสำเร็จ",
        currentStatus ? "ระงับการใช้งานบัญชีนี้แล้ว" : "เปิดใช้งานบัญชีนี้แล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการเปลี่ยนสถานะ",
      );
    }
  };

  const handleOpenResetPassword = (user: UserItem) => {
    setSelectedUserForReset(user);
    setNewPassword("");
    setResetPasswordModalOpen(true);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForReset || !newPassword) return;

    setLoading(true);
    try {
      await resetUserPasswordAdmin(selectedUserForReset.id, newPassword);
      setResetPasswordModalOpen(false);
      setNewPassword("");
      await sweetAlertSuccess(
        "รีเซ็ตรหัสผ่านสำเร็จ",
        `ตั้งรหัสผ่านใหม่สำหรับผู้ใช้ "${selectedUserForReset.username}" เรียบร้อยแล้ว`,
      );
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถรีเซ็ตรหัสผ่านได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (
    userId: number,
    targetUsername: string,
    targetFullName: string,
  ) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบผู้ใช้งาน?",
      text: `คุณต้องการลบบัญชีผู้ใช้ "@${targetUsername}" (${targetFullName}) ออกจากระบบหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      confirmButtonText: "ลบบัญชีผู้ใช้",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    setLoading(true);
    try {
      await deleteUserAdmin(userId);
      await sweetAlertSuccess(
        "ลบผู้ใช้งานสำเร็จ",
        `ลบบัญชีผู้ใช้ "@${targetUsername}" ออกจากระบบเรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถลบผู้ใช้งานได้",
      );
    } finally {
      setLoading(false);
    }
  };

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return initialUsers.filter((u) => {
      const matchSearch =
        !userSearch.trim() ||
        u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.phone_number && u.phone_number.includes(userSearch));

      const matchRole = userRoleFilter === "ALL" || u.role === userRoleFilter;
      return matchSearch && matchRole;
    });
  }, [initialUsers, userSearch, userRoleFilter]);

  // TanStack Table: Users Table (architecture.md)
  const userColumns = useMemo<LegacyColumnDef<UserItem>[]>(
    () => [
      {
        id: "username",
        header: "ชื่อผู้ใช้ (Username)",
        cell: ({ row }) => (
          <span className="font-mono font-medium text-slate-900 dark:text-white">
            @{row.original.username}
          </span>
        ),
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3 px-4" },
      },
      {
        id: "full_name",
        header: "ชื่อ-นามสกุล",
        cell: ({ row }) => (
          <span className="text-slate-800 dark:text-slate-200 font-medium">
            {row.original.full_name}
          </span>
        ),
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3 px-4" },
      },
      {
        id: "role",
        header: "ระดับสิทธิ์",
        cell: ({ row }) => {
          const u = row.original;
          return (
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${
                u.role === "admin"
                  ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200/60"
                  : u.role === "local_po_user"
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60"
                    : "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/60"
              }`}
            >
              {u.role}
            </span>
          );
        },
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3 px-4" },
      },
      {
        id: "department_or_po",
        header: "สังกัด",
        cell: ({ row }) => {
          const u = row.original;
          return u.role === "local_po_user" && u.local_pos ? (
            <LocalPoBadge
              name={u.local_pos.name}
              province={u.local_pos.province}
            />
          ) : u.role === "department_user" && u.departments ? (
            <DepartmentBadge
              code={u.departments.code}
              name={u.departments.name}
              showName
            />
          ) : u.local_pos ? (
            <LocalPoBadge
              name={u.local_pos.name}
              province={u.local_pos.province}
            />
          ) : u.departments ? (
            <DepartmentBadge
              code={u.departments.code}
              name={u.departments.name}
              showName
            />
          ) : (
            <span className="text-slate-400 font-mono">-</span>
          );
        },
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3 px-4" },
      },
      {
        id: "phone_number",
        header: "เบอร์โทรศัพท์",
        cell: ({ row }) => (
          <span className="text-slate-500 font-mono text-[11px]">
            {row.original.phone_number || "-"}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3 px-4 text-slate-500 font-mono text-[11px]",
        },
      },
      {
        id: "is_active",
        header: () => <div className="text-center">สถานะ</div>,
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="text-center">
              {u.is_active ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  <CheckCircle2 size={12} strokeWidth={2} />
                  <span>ใช้งานได้</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-rose-500 font-semibold bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200/60">
                  <Ban size={12} strokeWidth={2} />
                  <span>ระงับการใช้</span>
                </span>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 text-center",
          cellClassName: "py-3 px-4 text-center",
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">การจัดการ</div>,
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => handleOpenEditUser(u)}
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                title="แก้ไขข้อมูลผู้ใช้"
              >
                <FileEdit size={14} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => handleOpenResetPassword(u)}
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-amber-600 hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                title="รีเซ็ตรหัสผ่าน"
              >
                <Key size={14} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleStatus(u.id, !!u.is_active, u.full_name)
                }
                className={`w-8 h-8 rounded-lg border transition-colors flex items-center justify-center cursor-pointer shadow-2xs ${
                  u.is_active
                    ? "border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-600 hover:text-white"
                    : "border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 hover:bg-emerald-600 hover:text-white"
                }`}
                title={u.is_active ? "ระงับการใช้งาน" : "เปิดใช้งาน"}
              >
                {u.is_active ? (
                  <Ban size={14} strokeWidth={1.75} />
                ) : (
                  <Check size={14} strokeWidth={2} />
                )}
              </button>

              {u.username !== "admin" && (
                <button
                  type="button"
                  onClick={() =>
                    handleDeleteUser(u.id, u.username, u.full_name)
                  }
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                  title="ลบผู้ใช้งานออกจากระบบ"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 text-right",
          cellClassName: "py-3 px-4 text-right whitespace-nowrap",
        },
      },
    ],
    [],
  );

  const usersTable = useLegacyTable({
    data: filteredUsers,
    columns: userColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  // -------------------------------------------------------------
  // Handlers: Department Management (function.md 6.1)
  // -------------------------------------------------------------
  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptCode || !deptName) return;

    setLoading(true);
    try {
      await createDepartmentAdmin(deptCode.trim(), deptName.trim());
      setDeptModalOpen(false);
      setDeptCode("");
      setDeptName("");
      await sweetAlertSuccess("สำเร็จ", "เพิ่มส่วนงานใหม่เรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการสร้างส่วนงาน",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditDept = (d: Department) => {
    setSelectedDeptForEdit(d);
    setDeptCode(d.code);
    setDeptName(d.name);
    setEditDeptModalOpen(true);
  };

  const handleUpdateDeptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptForEdit || !deptCode || !deptName) return;

    setLoading(true);
    try {
      await updateDepartmentAdmin(
        selectedDeptForEdit.id,
        deptCode.trim(),
        deptName.trim(),
      );
      setEditDeptModalOpen(false);
      await sweetAlertSuccess("สำเร็จ", "แก้ไขข้อมูลส่วนงานเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการแก้ไขส่วนงาน",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDept = async (
    deptId: number,
    code: string,
    name: string,
  ) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบส่วนงาน?",
      text: `คุณต้องการลบส่วนงาน "${code} - ${name}" ใช่หรือไม่? หากมีเอกสารหรือผู้ใช้สังกัดส่วนงานนี้ ระบบจะปลดการเชื่อมโยงสังกัดให้อัตโนมัติ`,
      confirmButtonText: "ลบส่วนงาน",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    setLoading(true);
    try {
      await deleteDepartmentAdmin(deptId);
      await sweetAlertSuccess(
        "ลบส่วนงานสำเร็จ",
        `ลบส่วนงาน "${code} - ${name}" เรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถลบส่วนงานได้",
      );
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Handlers: Local PO Directory (function.md 6.1)
  // -------------------------------------------------------------
  const handleOpenEditLocalPo = (po: LocalPo) => {
    setSelectedLocalPoForEdit(po);
    setPoCode(po.po_code || po.postcode || "");
    setPoName(po.name);
    setPoProvince(po.province || "");
    setPoPostcode(po.postcode || po.po_code || "");
    setPoContactInfo(po.contact_info || "");
    setEditLocalPoModalOpen(true);
  };

  const handleCreateLocalPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poCode.trim() || !poName.trim()) return;

    setLoading(true);
    try {
      await createLocalPoAdmin({
        po_code: poCode.trim(),
        name: poName.trim(),
        province: poProvince.trim() || undefined,
        postcode: poCode.trim(),
        contact_info: poContactInfo.trim() || undefined,
      });
      setLocalPoModalOpen(false);
      setPoCode("");
      setPoName("");
      setPoProvince("");
      setPoPostcode("");
      setPoContactInfo("");
      await sweetAlertSuccess(
        "สำเร็จ",
        "เพิ่มที่ทำการไปรษณีย์ใหม่เรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถเพิ่มที่ทำการไปรษณีย์ได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateLocalPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLocalPoForEdit || !poCode.trim() || !poName.trim()) return;

    setLoading(true);
    try {
      await updateLocalPoAdmin({
        id: selectedLocalPoForEdit.id,
        po_code: poCode.trim(),
        name: poName.trim(),
        province: poProvince.trim() || undefined,
        postcode: poCode.trim(),
        contact_info: poContactInfo.trim() || undefined,
      });
      setEditLocalPoModalOpen(false);
      setSelectedLocalPoForEdit(null);
      await sweetAlertSuccess(
        "สำเร็จ",
        "แก้ไขข้อมูลที่ทำการไปรษณีย์เรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถแก้ไขข้อมูลได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLocalPoStatus = async (
    id: number,
    currentStatus: boolean,
    name: string,
  ) => {
    const confirmed = await sweetAlertConfirm({
      title: currentStatus ? "ยืนยันระงับที่ทำการนี้?" : "ยืนยันเปิดใช้งาน?",
      text: `คุณต้องการ${currentStatus ? "ระงับการใช้งาน" : "เปิดใช้งาน"} "${name}" หรือไม่?`,
      confirmButtonText: currentStatus ? "ระงับ" : "เปิดใช้งาน",
      isDanger: currentStatus,
      icon: currentStatus ? "warning" : "question",
    });
    if (!confirmed) return;

    try {
      await toggleLocalPoStatusAdmin(id, !currentStatus);
      await sweetAlertSuccess(
        "อัปเดตสถานะสำเร็จ",
        currentStatus
          ? "ระงับการใช้งานที่ทำการนี้แล้ว"
          : "เปิดใช้งานที่ทำการนี้แล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถเปลี่ยนสถานะได้",
      );
    }
  };

  const handleDeleteLocalPo = async (
    poId: number,
    poCode: string,
    name: string,
  ) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบที่ทำการไปรษณีย์?",
      text: `คุณต้องการลบ "${name}" (รหัส ${poCode}) ออกจากระบบหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      confirmButtonText: "ลบที่ทำการ",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    setLoading(true);
    try {
      await deleteLocalPoAdmin(poId);
      await sweetAlertSuccess(
        "ลบสำเร็จ",
        `ลบที่ทำการไปรษณีย์ "${name}" เรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถลบที่ทำการไปรษณีย์ได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredLocalPos = useMemo(() => {
    return localPos.filter((po) => {
      if (!localPoSearch.trim()) return true;
      const q = localPoSearch.toLowerCase();
      return (
        po.po_code.toLowerCase().includes(q) ||
        po.name.toLowerCase().includes(q) ||
        (po.province && po.province.toLowerCase().includes(q)) ||
        (po.postcode && po.postcode.toLowerCase().includes(q)) ||
        (po.contact_info && po.contact_info.toLowerCase().includes(q))
      );
    });
  }, [localPos, localPoSearch]);

  // TanStack Table: Local POs Table (architecture.md)
  const localPoColumns = useMemo<LegacyColumnDef<LocalPo>[]>(
    () => [
      {
        id: "po_code",
        header: "รหัสไปรษณีย์",
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
            {row.original.po_code || row.original.postcode}
          </span>
        ),
        meta: {
          headerClassName: "py-2.5 px-3.5",
          cellClassName:
            "py-2.5 px-3.5 font-mono font-semibold text-sky-700 dark:text-sky-300",
        },
      },
      {
        id: "name",
        header: "ชื่อที่ทำการไปรษณีย์",
        cell: ({ row }) => (
          <span className="font-medium text-slate-900 dark:text-white">
            {row.original.name}
          </span>
        ),
        meta: {
          headerClassName: "py-2.5 px-3.5",
          cellClassName:
            "py-2.5 px-3.5 font-medium text-slate-900 dark:text-white",
        },
      },
      {
        id: "province",
        header: "จังหวัด",
        cell: ({ row }) => {
          const po = row.original;
          return po.province ? (
            <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
              <MapPin size={12} className="text-slate-400 shrink-0" />
              <span>{po.province}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono">-</span>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3.5",
          cellClassName: "py-2.5 px-3.5 text-slate-600 dark:text-slate-300",
        },
      },
      {
        id: "contact_info",
        header: "เบอร์โทรศัพท์ / ช่องทางติดต่อ",
        cell: ({ row }) => {
          const po = row.original;
          return po.contact_info ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <Phone size={11} className="text-slate-400 shrink-0" />
              <span className="truncate">{po.contact_info}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono">-</span>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3.5",
          cellClassName:
            "py-2.5 px-3.5 text-slate-600 dark:text-slate-300 max-w-xs truncate",
        },
      },
      {
        id: "is_active",
        header: () => <div className="text-center">สถานะ</div>,
        cell: ({ row }) => {
          const po = row.original;
          return (
            <div className="text-center">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  po.is_active !== false
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                }`}
              >
                {po.is_active !== false ? "เปิดใช้งาน" : "ระงับใช้งาน"}
              </span>
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3.5 text-center",
          cellClassName: "py-2.5 px-3.5 text-center",
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">การจัดการ</div>,
        cell: ({ row }) => {
          const po = row.original;
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => handleOpenEditLocalPo(po)}
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                title="แก้ไขข้อมูลที่ทำการ"
              >
                <FileEdit size={14} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleLocalPoStatus(
                    po.id,
                    po.is_active !== false,
                    po.name,
                  )
                }
                className={`w-8 h-8 rounded-lg border transition-colors flex items-center justify-center cursor-pointer shadow-2xs ${
                  po.is_active !== false
                    ? "border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-600 hover:text-white"
                    : "border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 hover:bg-emerald-600 hover:text-white"
                }`}
                title={po.is_active !== false ? "ระงับการใช้งาน" : "เปิดใช้งาน"}
              >
                {po.is_active !== false ? (
                  <Ban size={14} strokeWidth={1.75} />
                ) : (
                  <Check size={14} strokeWidth={2} />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDeleteLocalPo(
                    po.id,
                    po.po_code || po.postcode || "",
                    po.name,
                  )
                }
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                title="ลบที่ทำการไปรษณีย์"
              >
                <Trash2 size={14} strokeWidth={1.75} />
              </button>
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3.5 text-right",
          cellClassName: "py-2.5 px-3.5 text-right whitespace-nowrap",
        },
      },
    ],
    [],
  );

  const localPosTable = useLegacyTable({
    data: filteredLocalPos,
    columns: localPoColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  // -------------------------------------------------------------
  // Handlers: Data Lifecycle & Trash (function.md 6.2)
  // -------------------------------------------------------------
  const handleEmptyTrash = async () => {
    const totalDeleted = deletedDocuments.length + deletedNews.length;
    if (totalDeleted === 0) {
      await sweetAlertToast("info", "ถังขยะว่างเปล่า ไม่มีข้อมูลให้ลบ");
      return;
    }

    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันล้างถังขยะระบบถาวร?",
      text: `ข้อมูลเอกสาร (${deletedDocuments.length}) และข่าวสาร (${deletedNews.length}) ในถังขยะ พร้อมไฟล์แนบทั้งหมดจะถูกลบทำลายทิ้งถาวรจากฐานข้อมูลและเซิร์ฟเวอร์ โดยไม่สามารถกู้คืนได้อีก`,
      confirmButtonText: "ล้างถังขยะถาวร (Delete All)",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    setLoading(true);
    try {
      const res = await emptyTrashAdmin();
      await sweetAlertSuccess(
        "ล้างถังขยะสำเร็จ",
        `ลบเอกสารแล้ว ${res.deletedDocsCount} ฉบับ และข่าวสาร ${res.deletedNewsCount} รายการถาวรเรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถล้างถังขยะได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreDoc = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "กู้คืนเอกสารนี้?",
      text: `คุณต้องการกู้คืนเอกสาร "${title}" กลับสู่ระบบปกติหรือไม่?`,
      confirmButtonText: "กู้คืนเอกสาร",
      isDanger: false,
      icon: "question",
    });
    if (!confirmed) return;

    try {
      await restoreDocument(id);
      await sweetAlertSuccess(
        "กู้คืนสำเร็จ",
        "กู้คืนเอกสารกลับสู่ระบบเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถกู้คืนได้",
      );
    }
  };

  const handleHardDeleteDoc = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ลบเอกสารนี้ถาวร?",
      text: `คำเตือน: เอกสาร "${title}" และไฟล์แนบทั้งหมดจะถูกลบออกจากฐานข้อมูลอย่างถาวร ไม่สามารถกู้คืนได้อีก!`,
      confirmButtonText: "ลบถาวร",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "error",
    });
    if (!confirmed) return;

    try {
      await hardDeleteDocument(id);
      await sweetAlertSuccess(
        "ลบถาวรสำเร็จ",
        "ลบเอกสารและไฟล์แนบออกจากระบบอย่างถาวรแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError("เกิดข้อผิดพลาด", err.message || "ไม่สามารถลบได้");
    }
  };

  const handleRestoreNews = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "กู้คืนข่าวสารนี้?",
      text: `คุณต้องการกู้คืนข่าวสาร "${title}" กลับสู่ระบบปกติหรือไม่?`,
      confirmButtonText: "กู้คืน",
      isDanger: false,
      icon: "question",
    });
    if (!confirmed) return;

    try {
      await restoreNewsAdmin(id);
      await sweetAlertSuccess(
        "กู้คืนสำเร็จ",
        "กู้คืนข่าวสารกลับสู่ระบบเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถกู้คืนได้",
      );
    }
  };

  const handleHardDeleteNews = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ลบข่าวสารนี้ถาวร?",
      text: `คุณต้องการทำลายข่าวสาร "${title}" และรูปภาพหน้าปกทิ้งถาวรหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`,
      confirmButtonText: "ลบถาวร",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await hardDeleteNewsAdmin(id);
      await sweetAlertSuccess(
        "ลบถาวรสำเร็จ",
        "ทำลายข้อมูลข่าวสารเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถลบข้อมูลได้",
      );
    }
  };

  const handleScanOrphans = async () => {
    setOrphanScanning(true);
    try {
      const res = await scanOrphanFilesAdmin();
      setOrphanResult({
        scanned: true,
        files: res.orphanFiles,
        totalSizeKb: res.totalSizeKb,
      });
      await sweetAlertToast(
        "success",
        `สแกนเสร็จสิ้น พบไฟล์ขยะ ${res.orphanFiles.length} ไฟล์ (${res.totalSizeKb} KB)`,
      );
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถสแกนไดรฟ์จัดเก็บได้",
      );
    } finally {
      setOrphanScanning(false);
    }
  };

  const handleCleanOrphans = async () => {
    if (orphanResult.files.length === 0) {
      await sweetAlertToast("info", "ไม่พบไฟล์ขยะที่ต้องล้าง");
      return;
    }

    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันล้างไฟล์ขยะบนเซิร์ฟเวอร์?",
      text: `คุณต้องการลบไฟล์แนบที่ไม่มีเอกสารอ้างอิงจำนวน ${orphanResult.files.length} ไฟล์ (${orphanResult.totalSizeKb} KB) ออกจากเซิร์ฟเวอร์หรือไม่?`,
      confirmButtonText: "ล้างไฟล์ขยะ",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    setOrphanCleaning(true);
    try {
      const res = await cleanOrphanFilesAdmin();
      setOrphanResult({ scanned: true, files: [], totalSizeKb: 0 });
      await sweetAlertSuccess(
        "ล้างไฟล์ขยะสำเร็จ",
        `ลบไฟล์ขยะออกจากเซิร์ฟเวอร์แล้ว ${res.cleanedCount} ไฟล์ ได้พื้นที่คืน ${res.freedKb} KB`,
      );
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถลบไฟล์ขยะได้",
      );
    } finally {
      setOrphanCleaning(false);
    }
  };

  // -------------------------------------------------------------
  // Handlers: System Control & Announcement (function.md 6.3)
  // -------------------------------------------------------------
  const handleSaveConfigs = async () => {
    setLoading(true);
    try {
      await updateSystemConfigAdmin("max_file_size_mb", maxFileSize.trim());
      await updateSystemConfigAdmin("allowed_file_types", allowedTypes.trim());
      await updateSystemConfigAdmin(
        "auto_archive_days",
        autoArchiveDays.trim(),
      );

      await updateSystemConfigAdmin(
        "broadcast_enabled",
        broadcastEnabled ? "true" : "false",
      );
      await updateSystemConfigAdmin(
        "broadcast_message",
        broadcastMessage.trim(),
      );
      await updateSystemConfigAdmin("broadcast_type", broadcastType);

      await sweetAlertSuccess("สำเร็จ", "บันทึกการตั้งค่าระบบเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถบันทึกการตั้งค่าได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDocType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTypeName.trim()) return;

    setLoading(true);
    try {
      await createDocTypeAdmin(newDocTypeName.trim());
      setNewDocTypeName("");
      await sweetAlertSuccess("สำเร็จ", "เพิ่มประเภทบันทึกข้อความสำเร็จ");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError("เกิดข้อผิดพลาด", err.message || "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDocType = async (
    id: number,
    currentStatus: boolean,
    name: string,
  ) => {
    try {
      await toggleDocTypeStatusAdmin(id, !currentStatus);
      await sweetAlertToast("success", `อัปเดตสถานะประเภท "${name}" แล้ว`);
      router.refresh();
    } catch (err: any) {
      await sweetAlertError("เกิดข้อผิดพลาด", err.message);
    }
  };

  const handleDeleteDocType = async (id: number, name: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันลบประเภทบันทึกนี้?",
      text: `คุณต้องการลบประเภท "${name}" หรือไม่? หากมีเอกสารอ้างอิงอยู่ระบบจะไม่อนุญาตให้ลบ`,
      confirmButtonText: "ลบประเภท",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await deleteDocTypeAdmin(id);
      await sweetAlertSuccess("ลบสำเร็จ", "ลบประเภทเอกสารเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError("ไม่สามารถลบได้", err.message);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim() || !newCategoryDeptId) return;

    setLoading(true);
    try {
      await createSystemCategoryAdmin(
        newCategoryName.trim(),
        Number(newCategoryDeptId),
      );
      setNewCategoryName("");
      await sweetAlertSuccess("สำเร็จ", "เพิ่มหมวดหมู่ระบบงานสำเร็จ");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError("เกิดข้อผิดพลาด", err.message || "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  // Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchAction =
        logActionFilter === "ALL" || log.action === logActionFilter;
      const matchSearch =
        !logSearch.trim() ||
        log.action.toLowerCase().includes(logSearch.toLowerCase()) ||
        log.table_name.toLowerCase().includes(logSearch.toLowerCase()) ||
        (log.ip_address && log.ip_address.includes(logSearch)) ||
        (log.users?.full_name &&
          log.users.full_name
            .toLowerCase()
            .includes(logSearch.toLowerCase())) ||
        (log.users?.username &&
          log.users.username.toLowerCase().includes(logSearch.toLowerCase()));

      return matchAction && matchSearch;
    });
  }, [auditLogs, logActionFilter, logSearch]);

  // Audit Logs Pagination & TanStack Table (architecture.md compliant)
  const logTotal = filteredAuditLogs.length;
  const logTotalPages = Math.max(1, Math.ceil(logTotal / logPageSize));
  const logFrom = logTotal === 0 ? 0 : (logPage - 1) * logPageSize + 1;
  const logTo = Math.min(logPage * logPageSize, logTotal);

  const paginatedAuditLogs = useMemo(() => {
    const start = (logPage - 1) * logPageSize;
    return filteredAuditLogs.slice(start, start + logPageSize);
  }, [filteredAuditLogs, logPage, logPageSize]);

  const auditLogColumns = useMemo<LegacyColumnDef<AuditLogItem>[]>(
    () => [
      {
        id: "created_at",
        header: "วัน-เวลา",
        accessorFn: (row) =>
          row.created_at ? new Date(row.created_at).getTime() : 0,
        cell: ({ row }) => (
          <span className="text-slate-500 whitespace-nowrap font-mono text-[11px]">
            {row.original.created_at
              ? new Date(row.original.created_at).toLocaleString("th-TH", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })
              : "-"}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4 w-40 whitespace-nowrap",
          cellClassName: "py-3 px-4 whitespace-nowrap",
        },
      },
      {
        id: "user",
        header: "ผู้ดำเนินการ",
        accessorFn: (row) => row.users?.full_name || "ระบบ",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-semibold text-slate-900 dark:text-white text-xs">
              {row.original.users?.full_name || "ระบบส่วนกลาง"}
            </span>
            {row.original.users?.username && (
              <span className="font-mono text-[10px] text-slate-400">
                @{row.original.users.username}
              </span>
            )}
          </div>
        ),
        meta: {
          headerClassName: "py-3 px-4 min-w-[150px]",
          cellClassName: "py-3 px-4",
        },
      },
      {
        id: "ip_address",
        header: "หมายเลข IP",
        accessorFn: (row) => row.ip_address || "",
        cell: ({ row }) => {
          const ip = row.original.ip_address;
          return ip ? (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
              {ip}
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-[11px]">-</span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 w-28 whitespace-nowrap",
          cellClassName: "py-3 px-4 whitespace-nowrap",
        },
      },
      {
        id: "action",
        header: "การกระทำ (Action)",
        accessorFn: (row) => row.action,
        cell: ({ row }) => {
          const action = row.original.action;
          const isDanger =
            action.includes("DELETE") || action.includes("EMPTY");
          const isSuccess =
            action.includes("CREATE") ||
            action.includes("RESTORE") ||
            action.includes("ACKNOWLEDGE");
          const isWarning =
            action.includes("UPDATE") ||
            action.includes("EDIT") ||
            action.includes("TOGGLE");

          return (
            <span
              className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${
                isDanger
                  ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/60"
                  : isSuccess
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60"
                    : isWarning
                      ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60"
                      : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/60"
              }`}
            >
              {action}
            </span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 w-32 whitespace-nowrap",
          cellClassName: "py-3 px-4 whitespace-nowrap",
        },
      },
      {
        id: "table_name",
        header: "ตารางข้อมูล (Table)",
        accessorFn: (row) => row.table_name,
        cell: ({ row }) => (
          <span className="font-mono text-slate-600 dark:text-slate-300 text-xs px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 whitespace-nowrap">
            {row.original.table_name}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4 w-36 whitespace-nowrap",
          cellClassName: "py-3 px-4 whitespace-nowrap",
        },
      },
      {
        id: "record_id",
        header: () => <div className="text-center">ID รายการ</div>,
        accessorFn: (row) => row.record_id || 0,
        cell: ({ row }) => (
          <div className="text-center">
            <span className="font-mono text-slate-500 dark:text-slate-400 font-semibold text-xs">
              {row.original.record_id ? `#${row.original.record_id}` : "-"}
            </span>
          </div>
        ),
        meta: {
          headerClassName: "py-3 px-4 w-24 text-center whitespace-nowrap",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
        },
      },
      {
        id: "details",
        header: "รายละเอียดเพิ่มเติม",
        enableSorting: false,
        cell: ({ row }) => {
          const details = row.original.details;
          if (!details)
            return (
              <span className="text-slate-400 font-mono text-[11px]">-</span>
            );
          const jsonStr =
            typeof details === "string" ? details : JSON.stringify(details);
          return (
            <span
              className="text-slate-600 dark:text-slate-300 max-w-sm truncate font-mono text-[11px] block"
              title={jsonStr}
            >
              {jsonStr}
            </span>
          );
        },
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3 px-4" },
      },
    ],
    [],
  );

  const auditLogsTable = useLegacyTable({
    data: paginatedAuditLogs,
    columns: auditLogColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  useEffect(() => {
    setLogPage(1);
  }, [logSearch, logActionFilter, logPageSize]);

  useEffect(() => {
    if (logPage > logTotalPages && logTotalPages > 0) {
      setLogPage(logTotalPages);
    }
  }, [logTotalPages, logPage]);

  // -------------------------------------------------------------
  // Handlers: Export Report (function.md 6.4)
  // -------------------------------------------------------------
  const handleLoadExportData = async () => {
    setExportLoading(true);
    try {
      const data = await getAcknowledgementExportDataAdmin();
      setExportData(data);
      setExportLoaded(true);
      await sweetAlertToast(
        "success",
        `โหลดข้อมูลพร้อมส่งออก ${data.length} รายการ`,
      );
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถดึงข้อมูลรายงานได้",
      );
    } finally {
      setExportLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    if (exportData.length === 0) return;

    const headers = [
      "ID",
      "เลขที่เอกสาร",
      "ชื่อเรื่อง",
      "ลงวันที่",
      "ส่วนงานเจ้าของเรื่อง",
      "ประเภทบันทึก",
      "ผู้จัดทำ",
      "ชั้นความเร็ว",
      "จำนวน ปณ. ปลายทาง",
      "รับทราบแล้ว (แห่ง)",
      "ยังค้างรับทราบ (แห่ง)",
      "เปอร์เซ็นต์รับทราบ",
      "รายชื่อ ปณ. ที่รับทราบแล้ว",
      "รายชื่อ ปณ. ที่ยังค้างรับทราบ",
    ];

    const rows = exportData.map((d) => [
      d.id,
      `"${d.doc_no.replace(/"/g, '""')}"`,
      `"${d.title.replace(/"/g, '""')}"`,
      `"${d.doc_date}"`,
      `"${d.department}"`,
      `"${d.doc_type}"`,
      `"${d.creator}"`,
      `"${d.priority}"`,
      d.target_count,
      d.ack_count,
      d.pending_count,
      `"${d.percentage}"`,
      `"${d.acknowledged_pos.replace(/"/g, '""')}"`,
      `"${d.pending_pos.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `รายงานสรุปการรับทราบคำสั่งการ_ปณภ6_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    sweetAlertToast("success", "ดาวน์โหลดไฟล์ CSV เรียบร้อยแล้ว");
  };

  const filteredExportRows = useMemo(() => {
    return exportData.filter((r) => {
      if (!exportSearch.trim()) return true;
      const q = exportSearch.toLowerCase();
      return (
        r.doc_no.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.creator.toLowerCase().includes(q)
      );
    });
  }, [exportData, exportSearch]);

  // Unique actions in audit logs for filter dropdown
  const uniqueAuditActions = useMemo(() => {
    const set = new Set(auditLogs.map((l) => l.action));
    return Array.from(set).sort();
  }, [auditLogs]);

  // Audit log action options for CustomSelect (design.md)
  const logActionOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "ALL",
        label: "ทุกการกระทำ (All Actions)",
        icon: <SlidersHorizontal size={13} className="text-slate-400" />,
      },
      ...uniqueAuditActions.map((action) => {
        let dotColor = "#64748b";
        if (action.includes("DELETE") || action.includes("HARD_DELETE")) {
          dotColor = "#ef4444";
        } else if (action.includes("CREATE") || action.includes("RESTORE")) {
          dotColor = "#10b981";
        } else if (action.includes("UPDATE") || action.includes("RESET")) {
          dotColor = "#f59e0b";
        } else if (action.includes("LOGIN") || action.includes("AUTH")) {
          dotColor = "#0284c7";
        }
        return {
          value: action,
          label: action,
          dotColor,
        };
      }),
    ],
    [uniqueAuditActions],
  );

  // Executive Top Stats
  const activeUsersCount = initialUsers.filter(
    (u) => u.is_active !== false,
  ).length;
  const totalTrashCount = deletedDocuments.length + deletedNews.length;

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Admin Header & Executive Summary (design.md v2.0) */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300">
                <Shield size={20} strokeWidth={2} />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                ระบบสำหรับผู้ดูแลระบบ
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              ศูนย์ควบคุมและบริหารจัดการโครงสร้างข้อมูล ผู้ใช้งาน
              สิทธิ์การเข้าถึง และความปลอดภัยระบบ ปณภ.6
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.refresh()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer font-medium"
              title="รีเฟรชข้อมูลล่าสุด"
            >
              <RefreshCw size={13} strokeWidth={2} />
              <span>รีเฟรช</span>
            </button>
          </div>
        </div>

        {/* Quick Executive Stats Widgets (design.md Notion/Linear Style) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              ผู้ใช้งานทั้งหมด
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-slate-900 dark:text-white">
                {initialUsers.length}
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold">
                (ใช้งาน {activeUsersCount})
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              ส่วนงาน & ปณ. ปลายทาง
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-sky-600 dark:text-sky-400">
                {departments.length}
              </span>
              <span className="text-xs text-slate-400">
                ส่วนงาน / {localPos.length} ปณ.
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              ถังขยะระบบส่วนกลาง
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={`text-xl font-bold ${totalTrashCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-700 dark:text-slate-300"}`}
              >
                {totalTrashCount}
              </span>
              <span className="text-xs text-slate-400">ฉบับค้างลบ</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              ความปลอดภัย (Audit Logs)
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-slate-900 dark:text-white">
                {auditLogs.length}
              </span>
              <span className="text-[10px] text-sky-600 dark:text-sky-400 font-mono">
                บันทึก IP ครบ
              </span>
            </div>
          </div>
        </div>

        {/* 2. Sleek Segmented Control Tabs (design.md Modern Enterprise & Linear Ergonomics) */}
        <div className="p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/70 shadow-2xs flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {/* Tab 1: Users */}
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "users"
                ? "text-sky-700 dark:text-sky-300 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50"
            }`}
          >
            {activeTab === "users" && (
              <motion.div
                layoutId="admin-active-tab-pill"
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-700/80"
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Users
                size={15}
                strokeWidth={1.75}
                className={
                  activeTab === "users"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-slate-400"
                }
              />
              <span>ผู้ใช้งานและสิทธิ์</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors ${
                  activeTab === "users"
                    ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/80"
                    : "bg-slate-200/70 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400"
                }`}
              >
                {initialUsers.length}
              </span>
            </span>
          </button>

          {/* Tab 2: Depts */}
          <button
            type="button"
            onClick={() => setActiveTab("depts")}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "depts"
                ? "text-sky-700 dark:text-sky-300 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50"
            }`}
          >
            {activeTab === "depts" && (
              <motion.div
                layoutId="admin-active-tab-pill"
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-700/80"
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Building2
                size={15}
                strokeWidth={1.75}
                className={
                  activeTab === "depts"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-slate-400"
                }
              />
              <span>โครงสร้างองค์กร & ทำเนียบ ปณ.</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors ${
                  activeTab === "depts"
                    ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/80"
                    : "bg-slate-200/70 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400"
                }`}
              >
                {departments.length}/{localPos.length}
              </span>
            </span>
          </button>

          {/* Tab 3: Trash */}
          <button
            type="button"
            onClick={() => setActiveTab("trash")}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "trash"
                ? "text-amber-700 dark:text-amber-400 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50"
            }`}
          >
            {activeTab === "trash" && (
              <motion.div
                layoutId="admin-active-tab-pill"
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-700/80"
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Trash2
                size={15}
                strokeWidth={1.75}
                className={
                  activeTab === "trash"
                    ? "text-amber-600 dark:text-amber-400"
                    : totalTrashCount > 0
                      ? "text-amber-500"
                      : "text-slate-400"
                }
              />
              <span>ถังขยะและพื้นที่จัดเก็บ</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors ${
                  totalTrashCount > 0
                    ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/80"
                    : "bg-slate-200/70 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400"
                }`}
              >
                {totalTrashCount}
              </span>
            </span>
          </button>

          {/* Tab 4: Customization */}
          <button
            type="button"
            onClick={() => setActiveTab("customization")}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "customization"
                ? "text-sky-700 dark:text-sky-300 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50"
            }`}
          >
            {activeTab === "customization" && (
              <motion.div
                layoutId="admin-active-tab-pill"
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-700/80"
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <SlidersHorizontal
                size={15}
                strokeWidth={1.75}
                className={
                  activeTab === "customization"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-slate-400"
                }
              />
              <span>ปรับแต่งและควบคุมระบบ</span>
            </span>
          </button>

          {/* Tab 5: Logs */}
          <button
            type="button"
            onClick={() => setActiveTab("logs")}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "logs"
                ? "text-sky-700 dark:text-sky-300 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50"
            }`}
          >
            {activeTab === "logs" && (
              <motion.div
                layoutId="admin-active-tab-pill"
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-700/80"
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <History
                size={15}
                strokeWidth={1.75}
                className={
                  activeTab === "logs"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-slate-400"
                }
              />
              <span>Audit Logs</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors ${
                  activeTab === "logs"
                    ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/80"
                    : "bg-slate-200/70 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400"
                }`}
              >
                {auditLogs.length}
              </span>
            </span>
          </button>

          {/* Tab 6: Export */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("export");
              if (!exportLoaded) handleLoadExportData();
            }}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "export"
                ? "text-emerald-700 dark:text-emerald-300 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50"
            }`}
          >
            {activeTab === "export" && (
              <motion.div
                layoutId="admin-active-tab-pill"
                className="absolute inset-0 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-700/80"
                transition={{ type: "spring", stiffness: 400, damping: 28 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <FileSpreadsheet
                size={15}
                strokeWidth={1.75}
                className={
                  activeTab === "export"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-400"
                }
              />
              <span>รายงานและส่งออก (Export)</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors ${
                  activeTab === "export"
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/80"
                    : "bg-slate-200/70 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400"
                }`}
              >
                Excel
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* Tab 1: User Management (function.md 6.1 & 6.2)              */}
      {/* ========================================================= */}
      {activeTab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อผู้ใช้, ชื่อ-สกุล, เบอร์โทร..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 shadow-2xs"
                />
              </div>

              <CustomSelect
                value={userRoleFilter}
                onChange={(val) => setUserRoleFilter(String(val))}
                options={userRoleFilterOptions}
                size="sm"
                className="w-48 sm:w-56 shrink-0"
                leadingIcon={<Shield size={13} strokeWidth={1.75} />}
              />
            </div>

            <button
              onClick={handleOpenCreateUser}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer shrink-0"
            >
              <PlusCircle size={15} strokeWidth={1.75} />
              <span>เพิ่มผู้ใช้งานใหม่</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  {usersTable.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        const meta = header.column.columnDef.meta as
                          | { headerClassName?: string }
                          | undefined;
                        return (
                          <th
                            key={header.id}
                            className={meta?.headerClassName || "py-3 px-4"}
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {usersTable.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={userColumns.length}
                        className="py-8 text-center text-slate-400"
                      >
                        ไม่พบข้อมูลผู้ใช้งานที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  ) : (
                    usersTable.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {row.getVisibleCells().map((cell) => {
                          const meta = cell.column.columnDef.meta as
                            | { cellClassName?: string }
                            | undefined;
                          return (
                            <td
                              key={cell.id}
                              className={meta?.cellClassName || "py-3 px-4"}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 2: Organization & Directory (function.md 6.1)          */}
      {/* ========================================================= */}
      {activeTab === "depts" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Departments Configurator (4 Cols on lg) */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Building2
                    size={16}
                    className="text-sky-600 dark:text-sky-400 shrink-0"
                  />
                  <span>ส่วนงานในสังกัด ปณภ.6</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-semibold font-mono">
                    {departments.length}
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  ฝ่ายและส่วนงานสำหรับจัดการเอกสารและสิทธิ์
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeptCode("");
                  setDeptName("");
                  setDeptModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Plus size={14} strokeWidth={2} />
                <span>เพิ่ม</span>
              </button>
            </div>

            {/* Department List */}
            <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
              {departments.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  ยังไม่มีส่วนงานในระบบ
                </div>
              ) : (
                departments.map((d) => {
                  const deptColor = departmentColors[d.code] || {
                    color: "#0369a1",
                    bg: "#e0f2fe",
                    border: "#bae6fd",
                  };
                  return (
                    <div
                      key={d.id}
                      className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 hover:bg-white dark:hover:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex items-center justify-between gap-2.5 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-lg font-bold flex items-center justify-center text-xs shrink-0 border shadow-2xs font-mono"
                          style={{
                            backgroundColor: deptColor.bg,
                            borderColor: deptColor.border,
                            color: deptColor.color,
                          }}
                        >
                          {d.code}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                            {d.name}
                          </h3>
                          <p className="text-[10px] text-slate-400 font-mono">
                            รหัส:{" "}
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              {d.code}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditDept(d)}
                          className="w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                          title="แก้ไขชื่อส่วนงาน"
                        >
                          <FileEdit size={13} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDept(d.id, d.code, d.name)}
                          className="w-7 h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                          title="ลบส่วนงานนี้"
                        >
                          <Trash2 size={13} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Local Post Office Directory (8 Cols on lg) */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MapPin
                    size={16}
                    className="text-sky-600 dark:text-sky-400 shrink-0"
                  />
                  <span>ทำเนียบที่ทำการไปรษณีย์ปลายทาง</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-semibold font-mono">
                    {localPos.length} แห่ง
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  จัดการรายชื่อที่ทำการไปรษณีย์ปลายทางในเขต 6
                  สำหรับส่งต่อคำสั่งและติดตามการรับทราบ
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPoCode("");
                  setPoName("");
                  setPoProvince("");
                  setPoPostcode("");
                  setPoContactInfo("");
                  setLocalPoModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Plus size={14} strokeWidth={2} />
                <span>เพิ่มที่ทำการไปรษณีย์</span>
              </button>
            </div>

            {/* Search Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="ค้นหารหัส, ชื่อ ปณ., จังหวัด, ข้อมูลติดต่อ..."
                  value={localPoSearch}
                  onChange={(e) => setLocalPoSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
                {localPoSearch && (
                  <button
                    type="button"
                    onClick={() => setLocalPoSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                แสดง {filteredLocalPos.length} จาก {localPos.length} แห่ง
              </span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                  {localPosTable.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        const meta = header.column.columnDef.meta as
                          | { headerClassName?: string }
                          | undefined;
                        return (
                          <th
                            key={header.id}
                            className={meta?.headerClassName || "py-2.5 px-3.5"}
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {localPosTable.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={localPoColumns.length}
                        className="py-8 text-center text-slate-400"
                      >
                        ไม่พบข้อมูลที่ทำการไปรษณีย์ที่ค้นหา
                      </td>
                    </tr>
                  ) : (
                    localPosTable.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {row.getVisibleCells().map((cell) => {
                          const meta = cell.column.columnDef.meta as
                            | { cellClassName?: string }
                            | undefined;
                          return (
                            <td
                              key={cell.id}
                              className={meta?.cellClassName || "py-2.5 px-3.5"}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 3: Data Lifecycle & Storage (function.md 6.2)          */}
      {/* ========================================================= */}
      {activeTab === "trash" && (
        <div className="space-y-6">
          {/* Section 1: System Trash Bin */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Trash2
                    size={16}
                    className="text-amber-600 dark:text-amber-400"
                  />
                  <span>1. ศูนย์กลางถังขยะรวม</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold">
                    รวม {totalTrashCount} รายการ
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  รายการเอกสารและข่าวสารที่ถูกลบแบบ Soft Delete ในระบบ
                  สามารถกู้คืนรายชิ้น หรือสั่งกวาดล้างถาวร (Empty Trash)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleEmptyTrash}
                  disabled={totalTrashCount === 0 || loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  title="ทำลายข้อมูลในถังขยะทิ้งถาวรทั้งหมด"
                >
                  <Trash2 size={14} strokeWidth={2} />
                  <span>ล้างถังขยะทั้งหมดถาวร</span>
                </button>
              </div>
            </div>

            {/* Trash Sub-tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <button
                type="button"
                onClick={() => setTrashSubTab("docs")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  trashSubTab === "docs"
                    ? "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900"
                    : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                บันทึกข้อความและคำสั่ง ({deletedDocuments.length})
              </button>
              <button
                type="button"
                onClick={() => setTrashSubTab("news")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  trashSubTab === "news"
                    ? "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900"
                    : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                ข่าวสารประชาสัมพันธ์ ({deletedNews.length})
              </button>
            </div>

            {/* Documents Trash Table */}
            {trashSubTab === "docs" && (
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3.5">เลขที่ / เรื่อง</th>
                      <th className="py-2.5 px-3.5">ส่วนงาน</th>
                      <th className="py-2.5 px-3.5">ผู้สร้าง</th>
                      <th className="py-2.5 px-3.5">วันที่ถูกลบ</th>
                      <th className="py-2.5 px-3.5 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {deletedDocuments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-slate-400"
                        >
                          ไม่มีบันทึกข้อความในถังขยะ
                        </td>
                      </tr>
                    ) : (
                      deletedDocuments.map((doc) => (
                        <tr
                          key={doc.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-3.5 max-w-sm">
                            <span className="font-mono text-[11px] text-slate-400 block">
                              {doc.doc_no || "ไม่ระบุเลขที่"}
                            </span>
                            <span className="font-medium text-slate-900 dark:text-white line-clamp-1">
                              {doc.title}
                            </span>
                          </td>
                          <td className="py-3 px-3.5">
                            {doc.departments ? (
                              <DepartmentBadge
                                code={doc.departments.code}
                                name={doc.departments.name}
                              />
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300">
                            {doc.users?.full_name || "-"}
                          </td>
                          <td className="py-3 px-3.5 font-mono text-slate-500 whitespace-nowrap">
                            {doc.deleted_at
                              ? new Date(doc.deleted_at).toLocaleString(
                                  "th-TH",
                                  {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  },
                                )
                              : "-"}
                          </td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleRestoreDoc(doc.id, doc.title)
                                }
                                className="w-8 h-8 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                                title="กู้คืนเอกสาร (Restore)"
                              >
                                <RotateCcw size={14} strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleHardDeleteDoc(doc.id, doc.title)
                                }
                                className="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                                title="ลบถาวร (Permanent Delete)"
                              >
                                <Trash2 size={14} strokeWidth={1.75} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* News Trash Table */}
            {trashSubTab === "news" && (
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3.5">หัวข้อข่าวสาร</th>
                      <th className="py-2.5 px-3.5">ส่วนงานที่รับผิดชอบ</th>
                      <th className="py-2.5 px-3.5">ผู้สร้าง</th>
                      <th className="py-2.5 px-3.5">วันที่ถูกลบ</th>
                      <th className="py-2.5 px-3.5 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {deletedNews.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-slate-400"
                        >
                          ไม่มีข่าวสารในถังขยะ
                        </td>
                      </tr>
                    ) : (
                      deletedNews.map((n) => (
                        <tr
                          key={n.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-3.5 max-w-sm">
                            <span className="font-medium text-slate-900 dark:text-white line-clamp-1">
                              {n.title}
                            </span>
                          </td>
                          <td className="py-3 px-3.5">
                            {n.departments ? (
                              <DepartmentBadge
                                code={n.departments.code}
                                name={n.departments.name}
                              />
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-slate-600 dark:text-slate-300">
                            {n.users?.full_name || "-"}
                          </td>
                          <td className="py-3 px-3.5 font-mono text-slate-500 whitespace-nowrap">
                            {n.deleted_at
                              ? new Date(n.deleted_at).toLocaleString("th-TH", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })
                              : "-"}
                          </td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleRestoreNews(n.id, n.title)}
                                className="w-8 h-8 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                                title="กู้คืนข่าวสาร"
                              >
                                <RotateCcw size={14} strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleHardDeleteNews(n.id, n.title)
                                }
                                className="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                                title="ลบถาวร"
                              >
                                <Trash2 size={14} strokeWidth={1.75} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: Storage Maintenance & Orphan File Cleaner */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <HardDrive
                    size={16}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>
                    2. ตัวสแกนและล้างไฟล์ขยะบนเซิร์ฟเวอร์ (Orphan File Cleaner)
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  ตรวจสอบและล้างไฟล์แนบในไดรฟ์จัดเก็บ
                  (`/public/uploads/documents`)
                  ที่ไม่มีเอกสารในฐานข้อมูลอ้างอิงถึง
                  เพื่อประหยัดพื้นที่จัดเก็บของเซิร์ฟเวอร์
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleScanOrphans}
                  disabled={orphanScanning}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {orphanScanning ? (
                    <CircularProgress size={12} color="inherit" />
                  ) : (
                    <Search size={14} strokeWidth={2} />
                  )}
                  <span>
                    {orphanScanning ? "กำลังสแกน..." : "สแกนหาไฟล์ขยะ"}
                  </span>
                </button>

                {orphanResult.scanned && orphanResult.files.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCleanOrphans}
                    disabled={orphanCleaning}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {orphanCleaning ? (
                      <CircularProgress size={12} color="inherit" />
                    ) : (
                      <Trash2 size={14} strokeWidth={2} />
                    )}
                    <span>ล้างไฟล์ขยะ ({orphanResult.files.length} ไฟล์)</span>
                  </button>
                )}
              </div>
            </div>

            {orphanResult.scanned && (
              <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    ผลการสแกนพื้นที่จัดเก็บ:
                  </span>
                  <span className="text-slate-500 font-mono">
                    พบ {orphanResult.files.length} ไฟล์ขยะ (รวม{" "}
                    {orphanResult.totalSizeKb} KB)
                  </span>
                </div>

                {orphanResult.files.length === 0 ? (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium py-1">
                    ✓ ไดรฟ์จัดเก็บสะอาดสมบูรณ์ ไม่มีไฟล์ขยะตกค้างในระบบ
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
                    {orphanResult.files.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px] p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                      >
                        <span className="truncate max-w-md font-mono">
                          {f.name}
                        </span>
                        <span className="font-mono text-slate-400 shrink-0">
                          {f.sizeKb} KB
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 4: System Control & Customization (function.md 6.3)    */}
      {/* ========================================================= */}
      {activeTab === "customization" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Card 1: System Broadcast Announcement */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Bell
                    size={16}
                    className="text-sky-600 dark:text-sky-400 shrink-0"
                  />
                  <span>แถบประกาศแจ้งเตือนด่วน</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  แสดงแถบ Banner แจ้งเตือนด่วนที่ด้านบนของทุกหน้า
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcastEnabled}
                  onChange={(e) => setBroadcastEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5.5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-sky-600"></div>
                <span className="ml-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {broadcastEnabled ? "เปิดแสดง" : "ปิด"}
                </span>
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ประเภทการแจ้งเตือน
                </label>
                <CustomSelect
                  value={broadcastType}
                  onChange={(val) => setBroadcastType(val as any)}
                  options={broadcastTypeOptions}
                  fullWidth
                  size="md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ข้อความประกาศ
                </label>
                <input
                  type="text"
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="เช่น ระบบจะปิดปรับปรุงชั่วคราวในวันเสาร์ที่ 15 เวลา 22.00 - 24.00 น."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>
            </div>

            {/* Live Preview Box */}
            {broadcastEnabled && broadcastMessage.trim() && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-semibold text-slate-400 block">
                  ตัวอย่างการแสดงผลจริง (Live Preview):
                </span>
                <div
                  className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                    broadcastType === "danger"
                      ? "bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800"
                      : broadcastType === "warning"
                        ? "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800"
                        : "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800"
                  }`}
                >
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                      broadcastType === "danger"
                        ? "bg-rose-200 text-rose-900 dark:bg-rose-900 dark:text-rose-200"
                        : broadcastType === "warning"
                          ? "bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200"
                          : "bg-sky-200 text-sky-900 dark:bg-sky-900 dark:text-sky-200"
                    }`}
                  >
                    {broadcastType === "danger"
                      ? "แจ้งเตือนด่วน"
                      : broadcastType === "warning"
                        ? "แจ้งเตือนระบบ"
                        : "ประกาศระบบ"}
                  </span>
                  <span className="font-medium truncate">
                    {broadcastMessage}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Document Types & Classifications */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText
                    size={16}
                    className="text-sky-600 dark:text-sky-400 shrink-0"
                  />
                  <span>ประเภทบันทึกข้อความและคำสั่ง</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold font-mono">
                    {docTypes.length}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  กำหนดประเภทเอกสารสารบรรณสำหรับจำแนกรายการคำสั่ง
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 max-h-[140px] overflow-y-auto pr-1">
              {docTypes.map((dt) => (
                <div
                  key={dt.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    dt.is_active !== false
                      ? "bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                      : "bg-rose-50/50 dark:bg-rose-950/30 text-rose-500 border-rose-200 dark:border-rose-900/60 line-through"
                  }`}
                >
                  <FileText
                    size={12}
                    strokeWidth={1.75}
                    className="text-slate-400"
                  />
                  <span>{dt.name}</span>
                  <div className="inline-flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-1.5 ml-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleDocType(
                          dt.id,
                          dt.is_active !== false,
                          dt.name,
                        )
                      }
                      className="text-[10px] text-slate-400 hover:text-sky-600 transition-colors cursor-pointer"
                      title={
                        dt.is_active !== false ? "ระงับการใช้งาน" : "เปิดใช้งาน"
                      }
                    >
                      {dt.is_active !== false ? "ระงับ" : "เปิด"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDocType(dt.id, dt.name)}
                      className="text-[10px] text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="ลบประเภทนี้"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateDocType} className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="ชื่อประเภทบันทึกใหม่ เช่น ประกาศ, ระเบียบ..."
                value={newDocTypeName}
                onChange={(e) => setNewDocTypeName(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                เพิ่มประเภท
              </button>
            </form>
          </div>

          {/* Card 3: Upload Constraints & Auto-Archive Policy */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <HardDrive
                    size={16}
                    className="text-sky-600 dark:text-sky-400 shrink-0"
                  />
                  <span>นโยบายจัดเก็บและจำกัดขนาดไฟล์</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  กำหนดขนาดไฟล์ นามสกุลที่อนุญาต และอายุการจัดเก็บ
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ขนาดไฟล์สูงสุด (MB)
                </label>
                <input
                  type="number"
                  value={maxFileSize}
                  onChange={(e) => setMaxFileSize(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  การจัดเก็บอัตโนมัติ (Auto-Archive)
                </label>
                <CustomSelect
                  value={autoArchiveDays}
                  onChange={(val) => setAutoArchiveDays(String(val))}
                  options={autoArchiveOptions}
                  fullWidth
                  size="md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ประเภทไฟล์แนบที่อนุญาต (คั่นด้วยจุลภาค)
                </label>
                <input
                  type="text"
                  value={allowedTypes}
                  onChange={(e) => setAllowedTypes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleSaveConfigs}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <Save size={14} strokeWidth={1.75} />
                <span>บันทึกการตั้งค่าระบบ</span>
              </button>
            </div>
          </div>

          {/* Card 4: System Categories */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <SlidersHorizontal
                    size={16}
                    className="text-sky-600 dark:text-sky-400 shrink-0"
                  />
                  <span>หมวดหมู่ระบบงานและคู่มือ</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold font-mono">
                    {systemCategories.length}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  จัดหมวดหมู่ระบบงานและคู่มือจำแนกตามส่วนงาน
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[140px] overflow-y-auto pr-1">
              {systemCategories.length === 0 ? (
                <div className="col-span-2 py-4 text-center text-slate-400 text-xs">
                  ยังไม่มีหมวดหมู่ระบบงาน
                </div>
              ) : (
                systemCategories.map((sc: any) => (
                  <div
                    key={sc.id}
                    className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs"
                  >
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {sc.name}
                    </p>
                    <span className="text-[10px] text-sky-600 dark:text-sky-400 font-medium truncate block mt-0.5">
                      ส่วน: {sc.departments?.code || "ทั่วไป"} (
                      {sc.departments?.name || ""})
                    </span>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleCreateCategory}
              className="flex flex-col sm:flex-row gap-2 pt-1"
            >
              <input
                type="text"
                placeholder="ชื่อหมวดหมู่ใหม่ เช่น ระบบงานพัสดุ POS..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
              <CustomSelect
                value={newCategoryDeptId}
                onChange={(val) => setNewCategoryDeptId(Number(val))}
                options={categoryDeptOptions}
                size="sm"
                className="w-full sm:w-40 shrink-0"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                เพิ่มหมวดหมู่
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 5: Audit Trail & Security Logs (function.md 6.3)       */}
      {/* ========================================================= */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History size={16} className="text-sky-600 dark:text-sky-400" />
                <span>
                  ประวัติกิจกรรมและความปลอดภัยของระบบ (Audit Trail & Security
                  Logs)
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                ตรวจสอบประวัติกิจกรรมย้อนหลังอย่างละเอียด (ใคร, ทำอะไร, ตารางใด,
                เลข IP, เวลาใด)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="ค้นหา Action, IP, ผู้ใช้..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>

              <CustomSelect
                value={logActionFilter}
                onChange={(val) => setLogActionFilter(String(val))}
                options={logActionOptions}
                size="sm"
                className="w-48 sm:w-60 shrink-0"
                searchable={uniqueAuditActions.length > 5}
                searchPlaceholder="ค้นหา Action..."
                leadingIcon={<SlidersHorizontal size={13} strokeWidth={1.75} />}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  {auditLogsTable.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        const meta = header.column.columnDef.meta as
                          | { headerClassName?: string }
                          | undefined;
                        return (
                          <th
                            key={header.id}
                            className={meta?.headerClassName || "py-3 px-4"}
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogsTable.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={auditLogColumns.length}
                        className="py-8 text-center text-slate-400"
                      >
                        ไม่พบประวัติกิจกรรมที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  ) : (
                    auditLogsTable.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {row.getVisibleCells().map((cell) => {
                          const meta = cell.column.columnDef.meta as
                            | { cellClassName?: string }
                            | undefined;
                          return (
                            <td
                              key={cell.id}
                              className={meta?.cellClassName || "py-3 px-4"}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls (design.md & architecture.md compliant) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
                <span>
                  แสดง{" "}
                  <strong className="font-semibold text-slate-900 dark:text-white font-mono">
                    {logFrom}
                  </strong>{" "}
                  ถึง{" "}
                  <strong className="font-semibold text-slate-900 dark:text-white font-mono">
                    {logTo}
                  </strong>{" "}
                  จากทั้งหมด{" "}
                  <strong className="font-semibold text-slate-900 dark:text-white font-mono">
                    {logTotal}
                  </strong>{" "}
                  รายการ
                  {logTotalPages > 1 && (
                    <span className="ml-1 text-slate-400 font-normal">
                      (หน้า {logPage} จาก {logTotalPages})
                    </span>
                  )}
                </span>

                <div className="flex items-center gap-1.5 pl-2 sm:border-l border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">
                    แถวต่อหน้า:
                  </span>
                  <CustomSelect
                    value={logPageSize}
                    onChange={(val) => {
                      setLogPageSize(Number(val));
                      setLogPage(1);
                    }}
                    options={logPageSizeOptions}
                    size="sm"
                    className="w-24 sm:w-28"
                    menuWidth="min-w-[110px] w-auto"
                    align="right"
                    placement="top"
                  />
                </div>
              </div>

              {logTotalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  {/* Previous Button */}
                  <button
                    type="button"
                    onClick={() => setLogPage((prev) => Math.max(1, prev - 1))}
                    disabled={logPage <= 1}
                    className="px-2.5 py-1.5 rounded-md border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer text-xs"
                  >
                    <ChevronLeft size={14} strokeWidth={1.75} />
                    <span>ก่อนหน้า</span>
                  </button>

                  {/* Page Numbers */}
                  <div className="flex items-center gap-1">
                    {Array.from({ length: logTotalPages }, (_, i) => i + 1)
                      .filter((p) => {
                        return (
                          p === 1 ||
                          p === logTotalPages ||
                          Math.abs(p - logPage) <= 1
                        );
                      })
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        const showEllipsis = prev && p - prev > 1;
                        return (
                          <React.Fragment key={p}>
                            {showEllipsis && (
                              <span className="px-1 text-slate-400 select-none">
                                ...
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setLogPage(p)}
                              className={`w-7 h-7 rounded-md text-xs font-semibold transition-all select-none flex items-center justify-center cursor-pointer ${
                                p === logPage
                                  ? "bg-sky-600 text-white shadow-xs"
                                  : "bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-500/40 hover:text-sky-700 dark:hover:text-sky-300 shadow-2xs"
                              }`}
                            >
                              {p}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={() =>
                      setLogPage((prev) => Math.min(logTotalPages, prev + 1))
                    }
                    disabled={logPage >= logTotalPages}
                    className="px-2.5 py-1.5 rounded-md border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer text-xs"
                  >
                    <span>ถัดไป</span>
                    <ChevronRight size={14} strokeWidth={1.75} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 6: Reporting & Exporting (function.md 6.4)             */}
      {/* ========================================================= */}
      {activeTab === "export" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileSpreadsheet
                    size={16}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                  <span>
                    ส่งออกรายงานการรับทราบเอกสารสั่งการ (Acknowledgement Export)
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  ส่งออกรายงานสรุปการรับทราบคำสั่งการของ ปณ.
                  ปลายทางทุกแห่งเป็นไฟล์ Excel (.csv) สำหรับนำเสนอผู้บริหาร
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadExportData}
                  disabled={exportLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 text-xs font-semibold transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} strokeWidth={2} />
                  <span>{exportLoading ? "กำลังโหลด..." : "รีเฟรชข้อมูล"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={exportData.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <Download size={14} strokeWidth={2} />
                  <span>ดาวน์โหลดไฟล์ Excel (.csv)</span>
                </button>
              </div>
            </div>

            {/* Filter Search */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="ค้นหาเลขที่, ชื่อเรื่อง, ส่วนงาน, ผู้จัดทำ..."
                  value={exportSearch}
                  onChange={(e) => setExportSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
              <span className="text-xs text-slate-400">
                พร้อมส่งออก {filteredExportRows.length} ฉบับ
              </span>
            </div>

            {/* Export Preview Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3.5">เลขที่ / เรื่อง</th>
                    <th className="py-2.5 px-3.5">ส่วนงาน</th>
                    <th className="py-2.5 px-3.5">ลงวันที่</th>
                    <th className="py-2.5 px-3.5 text-center">
                      เป้าหมาย (ปณ.)
                    </th>
                    <th className="py-2.5 px-3.5 text-center">รับทราบแล้ว</th>
                    <th className="py-2.5 px-3.5 text-center">ค้างรับทราบ</th>
                    <th className="py-2.5 px-3.5">ความคืบหน้า</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {exportLoading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-slate-400"
                      >
                        <CircularProgress size={20} className="mb-2" />
                        <p>กำลังรวบรวมข้อมูลรายงาน...</p>
                      </td>
                    </tr>
                  ) : filteredExportRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-slate-400"
                      >
                        ไม่พบข้อมูลสำหรับส่งออกรายงาน
                      </td>
                    </tr>
                  ) : (
                    filteredExportRows.map((r) => {
                      const pct = parseInt(r.percentage, 10) || 0;
                      return (
                        <tr
                          key={r.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-3.5 max-w-xs">
                            <span className="font-mono text-[11px] text-slate-400 block">
                              {r.doc_no}
                            </span>
                            <span className="font-medium text-slate-900 dark:text-white truncate block">
                              {r.title}
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {r.department}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                            {r.doc_date}
                          </td>
                          <td className="py-2.5 px-3.5 text-center font-semibold text-slate-700 dark:text-slate-300">
                            {r.target_count}
                          </td>
                          <td className="py-2.5 px-3.5 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                            {r.ack_count}
                          </td>
                          <td className="py-2.5 px-3.5 text-center font-semibold text-amber-600 dark:text-amber-400">
                            {r.pending_count}
                          </td>
                          <td className="py-2.5 px-3.5 min-w-[140px]">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  {r.percentage}
                                </span>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    pct === 100
                                      ? "bg-emerald-500"
                                      : pct >= 50
                                        ? "bg-sky-500"
                                        : "bg-amber-500"
                                  }`}
                                  style={{ width: `${pct}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* Modals Dialogs (SweetAlert2 & Framer Motion - design.md)   */}
      {/* ========================================================= */}

      {/* Modal 1: Create User (design.md & ux.md Ergonomics) */}
      <AnimatePresence>
        {userModalOpen && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto"
            >
              {/* Header with Icon Badge */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-100 dark:border-sky-900/40 shrink-0 shadow-2xs">
                    <PlusCircle size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                      เพิ่มผู้ใช้งานใหม่
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      สร้างบัญชีผู้ใช้และกำหนดระดับสิทธิ์สำหรับเจ้าหน้าที่ ปข.6
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                {/* Section 1: ข้อมูลบัญชีผู้ใช้ */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <KeyRound size={12} className="text-sky-500" />
                    <span>ข้อมูลบัญชีและรหัสผ่าน (Credentials)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Username */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        ชื่อผู้ใช้งาน (Username){" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <AtSign
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="เช่น user_rp, user_tk"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all placeholder:font-sans placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    {/* Initial Password */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          รหัสผ่านเริ่มต้น{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="text-[11px] text-sky-600 hover:text-sky-700 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer font-medium"
                          title="สุ่มรหัสผ่านอัตโนมัติ"
                        >
                          <Sparkles size={11} />
                          <span>สุ่มรหัส</span>
                        </button>
                      </div>
                      <div className="relative">
                        <Lock
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="อย่างน้อย 6 ตัวอักษร"
                          className="w-full pl-9 pr-9 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-mono placeholder:font-sans placeholder:text-slate-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                          tabIndex={-1}
                          title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                        >
                          {showPassword ? (
                            <EyeOff size={14} />
                          ) : (
                            <Eye size={14} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: ข้อมูลส่วนตัวและการติดต่อ */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <UserCheck size={12} className="text-sky-500" />
                    <span>ข้อมูลส่วนตัวและการติดต่อ (Personal Info)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <User
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="เช่น สมศรี มีสุข"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        เบอร์โทรศัพท์ติดต่อ
                      </label>
                      <div className="relative">
                        <Phone
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="เช่น 055-123456 ต่อ 101"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: สิทธิ์การเข้าถึงและหน่วยงานสังกัด */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <ShieldCheck size={12} className="text-sky-500" />
                    <span>
                      สิทธิ์การเข้าถึงและหน่วยงานสังกัด (Role & Scope)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                    {/* Role Selection */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        ระดับสิทธิ์ (Role){" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <CustomSelect
                        value={role}
                        onChange={(val) => {
                          const newRole = val as user_role;
                          setRole(newRole);
                          if (newRole === "department_user") {
                            setLocalPoId("");
                            if (!deptId) setDeptId(departments[0]?.id || "");
                          } else if (newRole === "local_po_user") {
                            setDeptId("");
                            if (!localPoId) setLocalPoId(localPos[0]?.id || "");
                          } else {
                            setDeptId("");
                            setLocalPoId("");
                          }
                        }}
                        options={roleOptions}
                        fullWidth
                        size="md"
                      />
                    </div>

                    {/* Department or Local PO or Admin notice */}
                    <div>
                      {role === "department_user" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            สังกัดส่วนงาน{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <CustomSelect
                            value={deptId}
                            onChange={(val) => setDeptId(Number(val))}
                            options={deptOptions}
                            fullWidth
                            size="md"
                            searchable={deptOptions.length > 5}
                            searchPlaceholder="ค้นหาส่วนงาน..."
                          />
                        </div>
                      )}

                      {role === "local_po_user" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            สังกัดที่ทำการไปรษณีย์ปลายทาง{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <CustomSelect
                            value={localPoId}
                            onChange={(val) => setLocalPoId(Number(val))}
                            options={localPoOptions}
                            fullWidth
                            size="md"
                            searchable={true}
                            searchPlaceholder="ค้นหาชื่อ ปณ., รหัส หรือจังหวัด..."
                          />
                        </div>
                      )}

                      {role === "admin" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            ขอบเขตสิทธิ์
                          </label>
                          <div className="rounded-[10px] p-2.5 bg-sky-50/70 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 flex items-start gap-2">
                            <ShieldCheck
                              size={15}
                              className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5"
                            />
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-0.5">
                                ผู้ดูแลระบบส่วนกลาง
                              </span>
                              บริหารจัดการทุกข้อมูลใน ปข.6
                              โดยไม่ต้องเลือกสังกัดเฉพาะ
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Info size={13} className="text-slate-400 shrink-0" />
                    <span>
                      เจ้าหน้าที่สามารถเปลี่ยนรหัสผ่านได้หลังเข้าสู่ระบบครั้งแรก
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setUserModalOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {loading && (
                        <CircularProgress size={12} color="inherit" />
                      )}
                      <span>
                        {loading ? "กำลังสร้าง..." : "สร้างผู้ใช้งาน"}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Edit User (design.md & ux.md Ergonomics) */}
      <AnimatePresence>
        {editUserModalOpen && selectedUserForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto"
            >
              {/* Header with Icon Badge */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-100 dark:border-sky-900/40 shrink-0 shadow-2xs">
                    <FileEdit size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                      แก้ไขข้อมูลผู้ใช้งาน
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      บัญชี:{" "}
                      <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                        @{selectedUserForEdit.username}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditUserModalOpen(false);
                    setSelectedUserForEdit(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleUpdateUser} className="space-y-4">
                {/* Section 1: ข้อมูลส่วนตัวและการติดต่อ */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <UserCheck size={12} className="text-sky-500" />
                    <span>ข้อมูลส่วนตัวและการติดต่อ (Personal Info)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <User
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="เช่น สมศรี มีสุข"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        เบอร์โทรศัพท์ติดต่อ
                      </label>
                      <div className="relative">
                        <Phone
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="เช่น 055-123456 ต่อ 101"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: สิทธิ์การเข้าถึงและหน่วยงานสังกัด */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <ShieldCheck size={12} className="text-sky-500" />
                    <span>
                      สิทธิ์การเข้าถึงและหน่วยงานสังกัด (Role & Scope)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                    {/* Role Selection */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        ระดับสิทธิ์ (Role){" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <CustomSelect
                        value={role}
                        onChange={(val) => {
                          const newRole = val as user_role;
                          setRole(newRole);
                          if (newRole === "department_user") {
                            setLocalPoId("");
                            if (!deptId) setDeptId(departments[0]?.id || "");
                          } else if (newRole === "local_po_user") {
                            setDeptId("");
                            if (!localPoId) setLocalPoId(localPos[0]?.id || "");
                          } else {
                            setDeptId("");
                            setLocalPoId("");
                          }
                        }}
                        options={roleOptions}
                        fullWidth
                        size="md"
                      />
                    </div>

                    {/* Department or Local PO or Admin notice */}
                    <div>
                      {role === "department_user" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            สังกัดส่วนงาน{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <CustomSelect
                            value={deptId}
                            onChange={(val) => setDeptId(Number(val))}
                            options={deptOptions}
                            fullWidth
                            size="md"
                            searchable={deptOptions.length > 5}
                            searchPlaceholder="ค้นหาส่วนงาน..."
                          />
                        </div>
                      )}

                      {role === "local_po_user" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            สังกัดที่ทำการไปรษณีย์ปลายทาง{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <CustomSelect
                            value={localPoId}
                            onChange={(val) => setLocalPoId(Number(val))}
                            options={localPoOptions}
                            fullWidth
                            size="md"
                            searchable={true}
                            searchPlaceholder="ค้นหาชื่อ ปณ., รหัส หรือจังหวัด..."
                          />
                        </div>
                      )}

                      {role === "admin" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            ขอบเขตสิทธิ์
                          </label>
                          <div className="rounded-[10px] p-2.5 bg-sky-50/70 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 flex items-start gap-2">
                            <ShieldCheck
                              size={15}
                              className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5"
                            />
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-0.5">
                                ผู้ดูแลระบบส่วนกลาง
                              </span>
                              บริหารจัดการทุกข้อมูลใน ปข.6
                              โดยไม่ต้องเลือกสังกัดเฉพาะ
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Info size={13} className="text-slate-400 shrink-0" />
                    <span>
                      หากต้องการเปลี่ยนรหัสผ่าน ให้ใช้ฟังก์ชัน
                      &quot;รีเซ็ตรหัสผ่าน&quot; ในตาราง
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditUserModalOpen(false);
                        setSelectedUserForEdit(null);
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {loading && (
                        <CircularProgress size={12} color="inherit" />
                      )}
                      <span>
                        {loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Reset Password */}
      <AnimatePresence>
        {resetPasswordModalOpen && selectedUserForReset && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Key
                    size={18}
                    className="text-amber-600 dark:text-amber-400"
                  />
                  <span>รีเซ็ตรหัสผ่าน</span>
                </h2>
                <button
                  onClick={() => setResetPasswordModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
                คุณกำลังตั้งรหัสผ่านใหม่ให้แก่ผู้ใช้: <br />
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {selectedUserForReset.full_name} (@
                  {selectedUserForReset.username})
                </strong>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    รหัสผ่านใหม่ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetPasswordModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading || newPassword.length < 6}
                    className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <CircularProgress size={12} color="inherit" />}
                    <span>ยืนยันเปลี่ยนรหัสผ่าน</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 4: Create Department */}
      <AnimatePresence>
        {deptModalOpen && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2
                    size={18}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>เพิ่มส่วนงานใหม่</span>
                </h2>
                <button
                  onClick={() => setDeptModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleCreateDept} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    รหัสส่วนงาน (Code) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    placeholder="เช่น รป., ทข."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อส่วนงาน (Name) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    placeholder="เช่น ส่วนบริการลูกค้าและการตลาด"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeptModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <CircularProgress size={12} color="inherit" />}
                    <span>{loading ? "กำลังบันทึก..." : "เพิ่มส่วนงาน"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 5: Edit Department */}
      <AnimatePresence>
        {editDeptModalOpen && selectedDeptForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <FileEdit
                    size={18}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>แก้ไขข้อมูลส่วนงาน</span>
                </h2>
                <button
                  onClick={() => setEditDeptModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleUpdateDeptSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    รหัสส่วนงาน (Code) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อส่วนงาน (Name) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditDeptModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <CircularProgress size={12} color="inherit" />}
                    <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 6: Create Local PO */}
      <AnimatePresence>
        {localPoModalOpen && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <MapPin
                    size={18}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>เพิ่มที่ทำการไปรษณีย์ใหม่</span>
                </h2>
                <button
                  onClick={() => setLocalPoModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleCreateLocalPo} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      รหัสไปรษณีย์ (รหัส ปณ.){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={poCode}
                      onChange={(e) => {
                        setPoCode(e.target.value);
                        setPoPostcode(e.target.value);
                      }}
                      placeholder="เช่น 65000"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      จังหวัด
                    </label>
                    <input
                      type="text"
                      value={poProvince}
                      onChange={(e) => setPoProvince(e.target.value)}
                      placeholder="เช่น พิษณุโลก, ตาก, สุโขทัย..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อที่ทำการไปรษณีย์ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={poName}
                    onChange={(e) => setPoName(e.target.value)}
                    placeholder="เช่น ที่ทำการไปรษณีย์พิษณุโลก"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ข้อมูลติดต่อ (เบอร์โทร / อีเมล)
                  </label>
                  <input
                    type="text"
                    value={poContactInfo}
                    onChange={(e) => setPoContactInfo(e.target.value)}
                    placeholder="เช่น 055-258-001 หรือ phitsanulok@thailandpost.com"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setLocalPoModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <CircularProgress size={12} color="inherit" />}
                    <span>{loading ? "กำลังบันทึก..." : "เพิ่มที่ทำการ"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 7: Edit Local PO */}
      <AnimatePresence>
        {editLocalPoModalOpen && selectedLocalPoForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <MapPin
                    size={18}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>แก้ไขข้อมูลที่ทำการไปรษณีย์</span>
                </h2>
                <button
                  onClick={() => {
                    setEditLocalPoModalOpen(false);
                    setSelectedLocalPoForEdit(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleUpdateLocalPo} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      รหัสไปรษณีย์ (รหัส ปณ.){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={poCode}
                      onChange={(e) => {
                        setPoCode(e.target.value);
                        setPoPostcode(e.target.value);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      จังหวัด
                    </label>
                    <input
                      type="text"
                      value={poProvince}
                      onChange={(e) => setPoProvince(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อที่ทำการไปรษณีย์ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={poName}
                    onChange={(e) => setPoName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ข้อมูลติดต่อ (เบอร์โทร / อีเมล)
                  </label>
                  <input
                    type="text"
                    value={poContactInfo}
                    onChange={(e) => setPoContactInfo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditLocalPoModalOpen(false);
                      setSelectedLocalPoForEdit(null);
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <CircularProgress size={12} color="inherit" />}
                    <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
