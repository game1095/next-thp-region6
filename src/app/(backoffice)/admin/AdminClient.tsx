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
  updateDocTypeAdmin,
  toggleDocTypeStatusAdmin,
  deleteDocTypeAdmin,
  createSystemCategoryAdmin,
  updateSystemCategoryAdmin,
  deleteSystemCategoryAdmin,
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
  Hash,
  Megaphone,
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

const REGION_6_PROVINCES = [
  "พิษณุโลก",
  "นครสวรรค์",
  "ตาก",
  "กำแพงเพชร",
  "พิจิตร",
  "สุโขทัย",
  "เพชรบูรณ์",
  "อุทัยธานี",
  "ส่วนกลาง",
];

const formatProvinceLabel = (province: string) =>
  province.trim() === "ส่วนกลาง" ? "ส่วนกลาง" : `จ.${province.trim()}`;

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

export type AdminSection =
  | "users"
  | "depts"
  | "trash"
  | "customization"
  | "logs"
  | "export";

interface AdminClientProps {
  section: AdminSection;
  initialUsers?: UserItem[];
  departments?: Department[];
  localPos?: LocalPo[];
  auditLogs?: AuditLogItem[];
  docTypes?: any[];
  systemCategories?: any[];
  systemConfigs?: any[];
  deletedDocuments?: any[];
  deletedNews?: any[];
  initialExportData?: any[];
}

export default function AdminClient({
  section,
  initialUsers = [],
  departments = [],
  localPos = [],
  auditLogs = [],
  docTypes = [],
  systemCategories = [],
  systemConfigs = [],
  deletedDocuments = [],
  deletedNews = [],
  initialExportData,
}: AdminClientProps) {
  const router = useRouter();

  // Active Section driven by dedicated sidebar routes (/admin/[section])
  const activeTab = section;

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

  const [editDocTypeModalOpen, setEditDocTypeModalOpen] = useState(false);
  const [selectedDocTypeForEdit, setSelectedDocTypeForEdit] =
    useState<any | null>(null);
  const [editDocTypeName, setEditDocTypeName] = useState("");

  const [editCategoryModalOpen, setEditCategoryModalOpen] = useState(false);
  const [selectedCategoryForEdit, setSelectedCategoryForEdit] =
    useState<any | null>(null);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [editCategoryDeptId, setEditCategoryDeptId] = useState<number | "">("");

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
  const [deptSearch, setDeptSearch] = useState("");

  // -------------------------------------------------------------
  // Local PO Form State
  // -------------------------------------------------------------
  const [poCode, setPoCode] = useState("");
  const [poName, setPoName] = useState("");
  const [poProvince, setPoProvince] = useState("");
  const [poPostcode, setPoPostcode] = useState("");
  const [poContactInfo, setPoContactInfo] = useState("");
  const [localPoSearch, setLocalPoSearch] = useState("");
  const [localPoProvinceFilter, setLocalPoProvinceFilter] = useState("ALL");
  const [localPoStatusFilter, setLocalPoStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");
  const [localPoPage, setLocalPoPage] = useState(1);
  const localPoPageSize = 10;

  // -------------------------------------------------------------
  // Trash & Storage Maintenance State
  // -------------------------------------------------------------
  const [trashSubTab, setTrashSubTab] = useState<"docs" | "news">("docs");
  const [trashSearch, setTrashSearch] = useState("");
  const [trashDeptFilter, setTrashDeptFilter] = useState("ALL");
  const [trashPage, setTrashPage] = useState(1);
  const trashPageSize = 10;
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
  const [docTypeStatusFilter, setDocTypeStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDeptId, setNewCategoryDeptId] = useState<number | "">(
    departments[0]?.id || "",
  );
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryDeptFilter, setCategoryDeptFilter] = useState("ALL");

  // -------------------------------------------------------------
  // Audit Logs State
  // -------------------------------------------------------------
  const [logActionFilter, setLogActionFilter] = useState("ALL");
  const [logTableFilter, setLogTableFilter] = useState("ALL");
  const [logSeverityFilter, setLogSeverityFilter] = useState<
    "ALL" | "SUCCESS" | "WARNING" | "DANGER"
  >("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logPageSize, setLogPageSize] = useState(15);
  const [selectedLogForDetail, setSelectedLogForDetail] =
    useState<AuditLogItem | null>(null);

  // -------------------------------------------------------------
  // Export State
  // -------------------------------------------------------------
  const [exportLoading, setExportLoading] = useState(false);
  const [exportData, setExportData] = useState<any[]>(initialExportData ?? []);
  const [exportSearch, setExportSearch] = useState("");

  useEffect(() => {
    if (initialExportData !== undefined) {
      setExportData(initialExportData);
    }
  }, [initialExportData]);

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
      label: `ส่วน ${d.code}`,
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
          ? `${formatProvinceLabel(p.province)}${p.postcode ? ` ${p.postcode}` : ""}`
          : undefined,
        dotColor: "#10b981",
      })),
    ],
    [localPos],
  );

  const categoryDeptOptions: SelectOption[] = useMemo(() => {
    return departments.map((d) => ({
      value: d.id,
      label: d.code,
      dotColor: departmentColors[d.code]?.color || "#0284c7",
      subLabel: d.name,
    }));
  }, [departments]);

  const categoryFilterDeptOptions: SelectOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    systemCategories.forEach((sc: any) => {
      if (sc.departments?.code) {
        counts.set(
          sc.departments.code,
          (counts.get(sc.departments.code) || 0) + 1,
        );
      }
    });
    const sorted = Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "th"),
    );
    return [
      {
        value: "ALL",
        label: "ทุกส่วนงาน",
        icon: <Building2 size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {systemCategories.length}
          </span>
        ),
      },
      ...sorted.map(([code, count]) => ({
        value: code,
        label: code,
        dotColor: departmentColors[code]?.color || "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {count}
          </span>
        ),
      })),
    ];
  }, [systemCategories]);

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

  const filteredDepartments = useMemo(() => {
    if (!deptSearch.trim()) return departments;
    const q = deptSearch.toLowerCase().trim();
    return departments.filter(
      (d) =>
        d.code.toLowerCase().includes(q) || d.name.toLowerCase().includes(q),
    );
  }, [departments, deptSearch]);

  const localPoProvinceOptions: SelectOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    localPos.forEach((po) => {
      if (po.province?.trim()) {
        const p = po.province.trim();
        counts.set(p, (counts.get(p) || 0) + 1);
      }
    });
    const sorted = Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "th"),
    );
    return [
      {
        value: "ALL",
        label: "ทุกจังหวัดในเขต 6",
        icon: <MapPin size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {localPos.length}
          </span>
        ),
      },
      ...sorted.map(([prov, count]) => ({
        value: prov,
        label: formatProvinceLabel(prov),
        dotColor: "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {count}
          </span>
        ),
      })),
    ];
  }, [localPos]);

  const filteredLocalPos = useMemo(() => {
    return localPos.filter((po) => {
      const matchProvince =
        localPoProvinceFilter === "ALL" ||
        (po.province || "").trim() === localPoProvinceFilter;
      const isActive = po.is_active !== false;
      const matchStatus =
        localPoStatusFilter === "ALL" ||
        (localPoStatusFilter === "ACTIVE" && isActive) ||
        (localPoStatusFilter === "INACTIVE" && !isActive);

      if (!matchProvince || !matchStatus) return false;

      if (!localPoSearch.trim()) return true;
      const q = localPoSearch.toLowerCase().trim();
      return (
        po.po_code.toLowerCase().includes(q) ||
        po.name.toLowerCase().includes(q) ||
        (po.province && po.province.toLowerCase().includes(q)) ||
        (po.postcode && po.postcode.toLowerCase().includes(q)) ||
        (po.contact_info && po.contact_info.toLowerCase().includes(q))
      );
    });
  }, [localPos, localPoSearch, localPoProvinceFilter, localPoStatusFilter]);

  const localPoTotalPages = Math.max(
    1,
    Math.ceil(filteredLocalPos.length / localPoPageSize),
  );
  const paginatedLocalPos = useMemo(() => {
    const start = (localPoPage - 1) * localPoPageSize;
    return filteredLocalPos.slice(start, start + localPoPageSize);
  }, [filteredLocalPos, localPoPage]);

  useEffect(() => {
    setLocalPoPage(1);
  }, [localPoSearch, localPoProvinceFilter, localPoStatusFilter]);

  useEffect(() => {
    if (localPoPage > localPoTotalPages && localPoTotalPages > 0) {
      setLocalPoPage(localPoTotalPages);
    }
  }, [localPoTotalPages, localPoPage]);

  // TanStack Table: Local POs Table (design.md v2.0 data-table-container & table-action-group)
  const localPoColumns = useMemo<LegacyColumnDef<LocalPo>[]>(
    () => [
      {
        id: "po_code",
        header: "รหัสไปรษณีย์",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
            {row.original.po_code || row.original.postcode}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "name",
        header: "ชื่อที่ทำการไปรษณีย์",
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70">
              <Mail size={14} strokeWidth={1.75} />
            </div>
            <span className="font-semibold text-[13.5px] text-slate-900 dark:text-white truncate">
              {row.original.name}
            </span>
          </div>
        ),
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "province",
        header: "จังหวัด",
        cell: ({ row }) => {
          const po = row.original;
          return po.province ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200/70 dark:border-slate-700/70">
              <MapPin
                size={12}
                strokeWidth={1.75}
                className="text-sky-600 dark:text-sky-400 shrink-0"
              />
              <span>{formatProvinceLabel(po.province)}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-xs">-</span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "contact_info",
        header: "เบอร์โทรศัพท์ / ช่องทางติดต่อ",
        cell: ({ row }) => {
          const po = row.original;
          return po.contact_info ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              <Phone
                size={12}
                strokeWidth={1.75}
                className="text-slate-400 shrink-0"
              />
              <span className="truncate max-w-[220px]">{po.contact_info}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-xs">-</span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "is_active",
        header: () => <div className="text-center">สถานะ</div>,
        cell: ({ row }) => {
          const po = row.original;
          const isActive = po.is_active !== false;
          return (
            <div className="text-center">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                    : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                <span>{isActive ? "เปิดใช้งาน" : "ระงับใช้งาน"}</span>
              </span>
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 text-center",
          cellClassName: "py-3.5 px-4 text-center whitespace-nowrap",
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">การจัดการ</div>,
        cell: ({ row }) => {
          const po = row.original;
          const isActive = po.is_active !== false;
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => handleOpenEditLocalPo(po)}
                className="p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                title="แก้ไขข้อมูลที่ทำการ"
              >
                <FileEdit size={16} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleLocalPoStatus(po.id, isActive, po.name)
                }
                className={`p-2 rounded-md transition-colors cursor-pointer ${
                  isActive
                    ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                    : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                }`}
                title={isActive ? "ระงับการใช้งาน" : "เปิดใช้งาน"}
              >
                {isActive ? (
                  <Ban size={16} strokeWidth={1.75} />
                ) : (
                  <CheckCircle2 size={16} strokeWidth={1.75} />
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
                className="p-2 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                title="ลบที่ทำการไปรษณีย์"
              >
                <Trash2 size={16} strokeWidth={1.75} />
              </button>
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 text-right",
          cellClassName: "py-3.5 px-4 text-right whitespace-nowrap",
        },
      },
    ],
    [],
  );

  const localPosTable = useLegacyTable({
    data: paginatedLocalPos,
    columns: localPoColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  // -------------------------------------------------------------
  // Handlers: Data Lifecycle & Trash (function.md 6.2)
  // -------------------------------------------------------------
  const trashDeptOptions: SelectOption[] = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    const activeItems = trashSubTab === "docs" ? deletedDocuments : deletedNews;
    activeItems.forEach((item: any) => {
      if (item.departments?.code) {
        const code = item.departments.code;
        const prev = map.get(code);
        map.set(code, {
          name: item.departments.name || code,
          count: (prev?.count || 0) + 1,
        });
      }
    });
    const sorted = Array.from(map.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "th"),
    );
    return [
      {
        value: "ALL",
        label: "ทุกส่วนงาน",
        icon: <Building2 size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {activeItems.length}
          </span>
        ),
      },
      ...sorted.map(([code, info]) => ({
        value: code,
        label: code,
        dotColor: departmentColors[code]?.color || "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {info.count}
          </span>
        ),
      })),
    ];
  }, [trashSubTab, deletedDocuments, deletedNews]);

  const filteredDeletedDocs = useMemo(() => {
    return deletedDocuments.filter((doc: any) => {
      const matchDept =
        trashDeptFilter === "ALL" || doc.departments?.code === trashDeptFilter;
      if (!matchDept) return false;
      if (!trashSearch.trim()) return true;
      const q = trashSearch.toLowerCase().trim();
      return (
        (doc.doc_no && doc.doc_no.toLowerCase().includes(q)) ||
        (doc.title && doc.title.toLowerCase().includes(q)) ||
        (doc.departments?.code &&
          doc.departments.code.toLowerCase().includes(q)) ||
        (doc.departments?.name &&
          doc.departments.name.toLowerCase().includes(q)) ||
        (doc.users?.full_name && doc.users.full_name.toLowerCase().includes(q))
      );
    });
  }, [deletedDocuments, trashSearch, trashDeptFilter]);

  const filteredDeletedNews = useMemo(() => {
    return deletedNews.filter((n: any) => {
      const matchDept =
        trashDeptFilter === "ALL" || n.departments?.code === trashDeptFilter;
      if (!matchDept) return false;
      if (!trashSearch.trim()) return true;
      const q = trashSearch.toLowerCase().trim();
      return (
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.departments?.code && n.departments.code.toLowerCase().includes(q)) ||
        (n.departments?.name && n.departments.name.toLowerCase().includes(q)) ||
        (n.users?.full_name && n.users.full_name.toLowerCase().includes(q))
      );
    });
  }, [deletedNews, trashSearch, trashDeptFilter]);

  const activeTrashList =
    trashSubTab === "docs" ? filteredDeletedDocs : filteredDeletedNews;
  const trashTotalPages = Math.max(
    1,
    Math.ceil(activeTrashList.length / trashPageSize),
  );
  const paginatedTrashList = useMemo(() => {
    const start = (trashPage - 1) * trashPageSize;
    return activeTrashList.slice(start, start + trashPageSize);
  }, [activeTrashList, trashPage]);

  useEffect(() => {
    setTrashPage(1);
  }, [trashSubTab, trashSearch, trashDeptFilter]);

  useEffect(() => {
    if (trashPage > trashTotalPages && trashTotalPages > 0) {
      setTrashPage(trashTotalPages);
    }
  }, [trashTotalPages, trashPage]);

  const formatFileSize = (sizeKb: number) =>
    sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${sizeKb} KB`;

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
  // Handlers: System Customization (Document Types & Categories)
  // -------------------------------------------------------------
  const activeDocTypesCount = docTypes.filter(
    (dt: any) => dt.is_active !== false,
  ).length;
  const inactiveDocTypesCount = docTypes.length - activeDocTypesCount;

  const filteredDocTypes = useMemo(() => {
    return docTypes.filter((dt: any) => {
      const isActive = dt.is_active !== false;
      if (docTypeStatusFilter === "ACTIVE") return isActive;
      if (docTypeStatusFilter === "INACTIVE") return !isActive;
      return true;
    });
  }, [docTypes, docTypeStatusFilter]);

  const filteredSystemCategories = useMemo(() => {
    return systemCategories.filter((sc: any) => {
      const matchDept =
        categoryDeptFilter === "ALL" ||
        sc.departments?.code === categoryDeptFilter;
      if (!matchDept) return false;
      if (!categorySearch.trim()) return true;
      const q = categorySearch.toLowerCase().trim();
      return (
        (sc.name && sc.name.toLowerCase().includes(q)) ||
        (sc.departments?.code &&
          sc.departments.code.toLowerCase().includes(q)) ||
        (sc.departments?.name && sc.departments.name.toLowerCase().includes(q))
      );
    });
  }, [systemCategories, categoryDeptFilter, categorySearch]);

  const uniqueCategoryDeptsCount = useMemo(
    () =>
      new Set(
        systemCategories.map((sc: any) => sc.departments?.code).filter(Boolean),
      ).size,
    [systemCategories],
  );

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

  const handleOpenEditDocType = (dt: any) => {
    setSelectedDocTypeForEdit(dt);
    setEditDocTypeName(dt.name || "");
    setEditDocTypeModalOpen(true);
  };

  const handleUpdateDocType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocTypeForEdit || !editDocTypeName.trim()) return;

    setLoading(true);
    try {
      await updateDocTypeAdmin(
        selectedDocTypeForEdit.id,
        editDocTypeName.trim(),
      );
      setEditDocTypeModalOpen(false);
      setSelectedDocTypeForEdit(null);
      await sweetAlertSuccess("สำเร็จ", "แก้ไขชื่อประเภทบันทึกข้อความเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถแก้ไขประเภทเอกสารได้",
      );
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

  const handleOpenEditCategory = (sc: any) => {
    setSelectedCategoryForEdit(sc);
    setEditCategoryName(sc.name || "");
    setEditCategoryDeptId(
      sc.department_id || sc.departments?.id || departments[0]?.id || "",
    );
    setEditCategoryModalOpen(true);
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !selectedCategoryForEdit ||
      !editCategoryName.trim() ||
      !editCategoryDeptId
    )
      return;

    setLoading(true);
    try {
      await updateSystemCategoryAdmin(
        selectedCategoryForEdit.id,
        editCategoryName.trim(),
        Number(editCategoryDeptId),
      );
      setEditCategoryModalOpen(false);
      setSelectedCategoryForEdit(null);
      await sweetAlertSuccess("สำเร็จ", "แก้ไขหมวดหมู่ระบบงานเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถแก้ไขหมวดหมู่ระบบงานได้",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันลบหมวดหมู่ระบบงาน?",
      text: `คุณต้องการลบหมวดหมู่ "${name}" ออกจากระบบหรือไม่? หากมีระบบงานหรือคู่มืออ้างอิงอยู่ระบบจะไม่อนุญาตให้ลบ`,
      confirmButtonText: "ลบหมวดหมู่",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await deleteSystemCategoryAdmin(id);
      await sweetAlertSuccess("ลบสำเร็จ", "ลบหมวดหมู่ระบบงานเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: any) {
      await sweetAlertError("ไม่สามารถลบได้", err.message);
    }
  };

  const getLogSeverity = (action: string) => {
    if (
      action.includes("DELETE") ||
      action.includes("EMPTY") ||
      action.includes("CLEAN") ||
      action.includes("DISABLE")
    ) {
      return "DANGER" as const;
    }
    if (
      action.includes("CREATE") ||
      action.includes("RESTORE") ||
      action.includes("ACKNOWLEDGE") ||
      action.includes("ENABLE")
    ) {
      return "SUCCESS" as const;
    }
    if (
      action.includes("UPDATE") ||
      action.includes("EDIT") ||
      action.includes("TOGGLE") ||
      action.includes("RESET")
    ) {
      return "WARNING" as const;
    }
    return "INFO" as const;
  };

  const logSeverityStats = useMemo(() => {
    let success = 0;
    let warning = 0;
    let danger = 0;
    auditLogs.forEach((log) => {
      const sev = getLogSeverity(log.action);
      if (sev === "SUCCESS") success++;
      else if (sev === "WARNING") warning++;
      else if (sev === "DANGER") danger++;
    });
    return { success, warning, danger };
  }, [auditLogs]);

  const logTableOptions: SelectOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    auditLogs.forEach((l) => {
      if (l.table_name) {
        counts.set(l.table_name, (counts.get(l.table_name) || 0) + 1);
      }
    });
    const sorted = Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    );
    return [
      {
        value: "ALL",
        label: "ทุกตารางข้อมูล",
        icon: <Layers size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {auditLogs.length}
          </span>
        ),
      },
      ...sorted.map(([tbl, count]) => ({
        value: tbl,
        label: tbl,
        dotColor: "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {count}
          </span>
        ),
      })),
    ];
  }, [auditLogs]);

  // Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchAction =
        logActionFilter === "ALL" || log.action === logActionFilter;
      const matchTable =
        logTableFilter === "ALL" || log.table_name === logTableFilter;
      const matchSeverity =
        logSeverityFilter === "ALL" ||
        getLogSeverity(log.action) === logSeverityFilter;
      if (!matchAction || !matchTable || !matchSeverity) return false;

      if (!logSearch.trim()) return true;
      const q = logSearch.toLowerCase().trim();
      const detailsStr = log.details
        ? typeof log.details === "string"
          ? log.details.toLowerCase()
          : JSON.stringify(log.details).toLowerCase()
        : "";
      return (
        log.action.toLowerCase().includes(q) ||
        log.table_name.toLowerCase().includes(q) ||
        (log.ip_address && log.ip_address.toLowerCase().includes(q)) ||
        (log.users?.full_name &&
          log.users.full_name.toLowerCase().includes(q)) ||
        (log.users?.username && log.users.username.toLowerCase().includes(q)) ||
        detailsStr.includes(q)
      );
    });
  }, [auditLogs, logActionFilter, logTableFilter, logSeverityFilter, logSearch]);

  // Audit Logs Pagination & TanStack Table (design.md v2.0 compliant)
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
          <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 whitespace-nowrap font-mono text-xs">
            <Clock size={12} strokeWidth={1.75} className="text-slate-400 shrink-0" />
            <span>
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
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4 whitespace-nowrap",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "user",
        header: "ผู้ดำเนินการ",
        accessorFn: (row) => row.users?.full_name || "ระบบ",
        cell: ({ row }) => {
          const fullName = row.original.users?.full_name || "ระบบส่วนกลาง";
          const initial = fullName[0] || "S";
          return (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70 flex items-center justify-center font-bold text-xs shrink-0">
                {initial}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-slate-900 dark:text-white text-[13.5px] truncate">
                  {fullName}
                </span>
                {row.original.users?.username && (
                  <span className="font-mono text-[11px] text-slate-400 truncate">
                    @{row.original.users.username}
                  </span>
                )}
              </div>
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 min-w-[170px]",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "action",
        header: "การกระทำ (Action)",
        accessorFn: (row) => row.action,
        cell: ({ row }) => {
          const action = row.original.action;
          const sev = getLogSeverity(action);

          return (
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${
                sev === "DANGER"
                  ? "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/60"
                  : sev === "SUCCESS"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60"
                    : sev === "WARNING"
                      ? "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60"
                      : "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/60"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  sev === "DANGER"
                    ? "bg-rose-500"
                    : sev === "SUCCESS"
                      ? "bg-emerald-500"
                      : sev === "WARNING"
                        ? "bg-amber-500"
                        : "bg-sky-500"
                }`}
              />
              <span>{action}</span>
            </span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 whitespace-nowrap",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "table_name",
        header: "ตาราง / รหัสรายการ",
        accessorFn: (row) => row.table_name,
        cell: ({ row }) => (
          <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-mono text-slate-700 dark:text-slate-200 text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
              {row.original.table_name}
            </span>
            {row.original.record_id ? (
              <span className="font-mono text-sky-700 dark:text-sky-300 font-semibold text-xs">
                #{row.original.record_id}
              </span>
            ) : null}
          </div>
        ),
        meta: {
          headerClassName: "py-3 px-4 whitespace-nowrap",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "details",
        header: "รายละเอียดเพิ่มเติม",
        enableSorting: false,
        cell: ({ row }) => {
          const details = row.original.details;
          if (!details) {
            return (
              <span className="text-slate-400 font-mono text-xs">-</span>
            );
          }
          const jsonStr =
            typeof details === "string" ? details : JSON.stringify(details);
          return (
            <button
              type="button"
              onClick={() => setSelectedLogForDetail(row.original)}
              className="text-left text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 max-w-xs truncate font-mono text-xs block cursor-pointer transition-colors"
              title="คลิกเพื่อดูรายละเอียดทั้งหมด"
            >
              {jsonStr}
            </button>
          );
        },
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3.5 px-4" },
      },
      {
        id: "inspect",
        header: () => <div className="text-right">ดูข้อมูล</div>,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="text-right">
            <button
              type="button"
              onClick={() => setSelectedLogForDetail(row.original)}
              className="p-2 rounded-md text-slate-400 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/40 dark:hover:text-sky-400 transition-colors cursor-pointer"
              title="ดูรายละเอียดเหตุการณ์"
            >
              <Eye size={16} strokeWidth={1.75} />
            </button>
          </div>
        ),
        meta: {
          headerClassName: "py-3 px-4 text-right whitespace-nowrap",
          cellClassName: "py-3.5 px-4 text-right whitespace-nowrap",
        },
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
  }, [logSearch, logActionFilter, logTableFilter, logSeverityFilter, logPageSize]);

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
      "ส่วน",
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

  // Contextual Section Metrics
  const activeUsersCount = initialUsers.filter(
    (u) => u.is_active !== false,
  ).length;
  const adminUsersCount = initialUsers.filter((u) => u.role === "admin").length;
  const deptUsersCount = initialUsers.filter(
    (u) => u.role === "department_user",
  ).length;
  const localPoUsersCount = initialUsers.filter(
    (u) => u.role === "local_po_user",
  ).length;
  const activeLocalPosCount = localPos.filter(
    (p) => p.is_active !== false,
  ).length;
  const inactiveLocalPosCount = localPos.length - activeLocalPosCount;
  const uniqueProvincesCount = new Set(
    localPos.map((p) => p.province?.trim()).filter(Boolean),
  ).size;
  const totalTrashCount = deletedDocuments.length + deletedNews.length;

  const sectionHeaderConfig: Record<
    AdminSection,
    {
      title: string;
      subtitle: string;
      badge: string;
      badgeClass: string;
      iconBgClass: string;
      icon: React.ReactNode;
    }
  > = {
    users: {
      title: "ผู้ใช้งานและสิทธิ์",
      subtitle:
        "จัดการบัญชีผู้ใช้งาน กำหนดระดับสิทธิ์การเข้าถึง สังกัด และการรีเซ็ตรหัสผ่าน ปข.6",
      badge: `${initialUsers.length} บัญชี`,
      badgeClass:
        "text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
      iconBgClass:
        "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60",
      icon: <Users size={20} strokeWidth={1.75} />,
    },
    depts: {
      title: "ส่วนงานในสังกัด ปข.6 / ที่ทำการในสังกัด ปข.6",
      subtitle:
        "บริหารโครงสร้างฝ่ายงานส่วนกลางและฐานข้อมูลที่ทำการไปรษณีย์ปลายทางในสังกัดเขต 6",
      badge: `${departments.length} ส่วนงาน · ${localPos.length} ปณ.`,
      badgeClass:
        "text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
      iconBgClass:
        "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60",
      icon: <Building2 size={20} strokeWidth={1.75} />,
    },
    trash: {
      title: "ถังขยะและพื้นที่จัดเก็บ",
      subtitle:
        "กู้คืนหรือลบถาวรเอกสารและข่าวประชาสัมพันธ์ พร้อมสแกนและล้างไฟล์ตกค้างในเซิร์ฟเวอร์",
      badge: `${totalTrashCount} รายการค้างลบ`,
      badgeClass:
        totalTrashCount > 0
          ? "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800"
          : "text-slate-600 bg-slate-100 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      iconBgClass:
        totalTrashCount > 0
          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
      icon: <Trash2 size={20} strokeWidth={1.75} />,
    },
    customization: {
      title: "ปรับแต่งและควบคุมระบบ",
      subtitle:
        "จัดการประเภทบันทึกข้อความและคำสั่ง รวมถึงหมวดหมู่ระบบงานและคู่มือปฏิบัติงาน ปข.6",
      badge: `${docTypes.length} ประเภท · ${systemCategories.length} หมวดหมู่`,
      badgeClass:
        "text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
      iconBgClass:
        "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60",
      icon: <SlidersHorizontal size={20} strokeWidth={1.75} />,
    },
    logs: {
      title: "ประวัติการใช้งาน (Audit Logs)",
      subtitle:
        "ตรวจสอบบันทึกกิจกรรมการเข้าใช้งาน การเปลี่ยนแปลงข้อมูล และหมายเลข IP เพื่อความปลอดภัย",
      badge: `${auditLogs.length} รายการล่าสุด`,
      badgeClass:
        "text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
      iconBgClass:
        "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60",
      icon: <History size={20} strokeWidth={1.75} />,
    },
    export: {
      title: "รายงานและส่งออก (Export)",
      subtitle:
        "สรุปและส่งออกข้อมูลการรับทราบคำสั่งการของ ปณ. ปลายทางเป็นไฟล์ Excel (.csv)",
      badge: "Excel (.csv)",
      badgeClass:
        "text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
      iconBgClass:
        "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60",
      icon: <FileSpreadsheet size={20} strokeWidth={1.75} />,
    },
  };

  const currentHeader = sectionHeaderConfig[activeTab];

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Dedicated Section Header & Contextual Summary (design.md v2.0) */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${currentHeader.iconBgClass}`}
            >
              {currentHeader.icon}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {currentHeader.title}
                </h1>
                <span
                  className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${currentHeader.badgeClass}`}
                >
                  {currentHeader.badge}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {currentHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                activeTab === "export"
                  ? handleLoadExportData()
                  : router.refresh()
              }
              disabled={activeTab === "export" && exportLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-slate-300 transition-all shadow-2xs cursor-pointer font-medium disabled:opacity-50"
              title="รีเฟรชข้อมูลล่าสุด"
            >
              <RefreshCw
                size={13}
                strokeWidth={1.75}
                className={
                  activeTab === "export" && exportLoading ? "animate-spin" : ""
                }
              />
              <span>รีเฟรช</span>
            </button>
          </div>
        </div>

        {/* Contextual Mini KPI Widgets per Admin Section (design.md dashboard-widget) */}
        {activeTab === "users" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                ผู้ใช้งานทั้งหมด
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {initialUsers.length}
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  (ใช้งาน {activeUsersCount})
                </span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                ผู้ดูแลระบบ (Admin)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-xl font-bold text-purple-600 dark:text-purple-400">
                  {adminUsersCount}
                </span>
                <span className="text-xs text-slate-400">บัญชี</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                เจ้าหน้าที่ส่วนงาน
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-xl font-bold text-sky-600 dark:text-sky-400">
                  {deptUsersCount}
                </span>
                <span className="text-xs text-slate-400">บัญชี</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                เจ้าหน้าที่ ปณ. ปลายทาง
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {localPoUsersCount}
                </span>
                <span className="text-xs text-slate-400">บัญชี</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "depts" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ส่วนงานในสังกัด ปข.6
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {departments.length}
                  </span>
                  <span className="text-xs text-slate-400">ส่วนงาน</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <Building2 size={18} strokeWidth={1.75} />
              </div>
            </div>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ที่ทำการไปรษณีย์ (ปณ.)
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 tracking-tight">
                    {localPos.length}
                  </span>
                  <span className="text-xs text-slate-400">แห่ง</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <MapPin size={18} strokeWidth={1.75} />
              </div>
            </div>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  พร้อมใช้งาน / ระงับ
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                    {activeLocalPosCount}
                  </span>
                  {inactiveLocalPosCount > 0 ? (
                    <span className="text-xs font-semibold text-rose-500">
                      / ระงับ {inactiveLocalPosCount}
                    </span>
                  ) : (
                    <span className="text-xs text-emerald-600/80 dark:text-emerald-400/80 font-medium">
                      ครบทุกแห่ง
                    </span>
                  )}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                <CheckCircle2 size={18} strokeWidth={1.75} />
              </div>
            </div>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ครอบคลุมพื้นที่จังหวัด
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {uniqueProvincesCount}
                  </span>
                  <span className="text-xs text-slate-400">จังหวัดในเขต 6</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                <Layers size={18} strokeWidth={1.75} />
              </div>
            </div>
          </div>
        )}

        {activeTab === "trash" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => {
                setTrashSubTab("docs");
                setTrashDeptFilter("ALL");
              }}
              className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                trashSubTab === "docs"
                  ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  เอกสารในถังขยะ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {deletedDocuments.length}
                  </span>
                  <span className="text-xs text-slate-400">ฉบับ</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <FileText size={18} strokeWidth={1.75} />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTrashSubTab("news");
                setTrashDeptFilter("ALL");
              }}
              className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                trashSubTab === "news"
                  ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ข่าวประชาสัมพันธ์ในถังขยะ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {deletedNews.length}
                  </span>
                  <span className="text-xs text-slate-400">รายการ</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <Megaphone size={18} strokeWidth={1.75} />
              </div>
            </button>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  รวมรายการค้างลบ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span
                    className={`text-2xl font-bold tracking-tight ${
                      totalTrashCount > 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {totalTrashCount}
                  </span>
                  <span className="text-xs text-slate-400">
                    {totalTrashCount > 0 ? "รายการ" : "ถังขยะว่าง"}
                  </span>
                </div>
              </div>
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  totalTrashCount > 0
                    ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
                    : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60"
                }`}
              >
                {totalTrashCount > 0 ? (
                  <Trash2 size={18} strokeWidth={1.75} />
                ) : (
                  <CheckCircle2 size={18} strokeWidth={1.75} />
                )}
              </div>
            </div>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ไฟล์ตกค้างบนเซิร์ฟเวอร์
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  {!orphanResult.scanned ? (
                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      รอการสแกน
                    </span>
                  ) : orphanResult.files.length === 0 ? (
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      สะอาดสมบูรณ์
                    </span>
                  ) : (
                    <>
                      <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight">
                        {orphanResult.files.length}
                      </span>
                      <span className="text-xs text-slate-400 font-mono truncate">
                        ({formatFileSize(orphanResult.totalSizeKb)})
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  !orphanResult.scanned
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700"
                    : orphanResult.files.length === 0
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60"
                      : "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-800/60"
                }`}
              >
                <HardDrive size={18} strokeWidth={1.75} />
              </div>
            </div>
          </div>
        )}

        {activeTab === "customization" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ประเภทบันทึกข้อความและคำสั่ง
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 tracking-tight">
                    {docTypes.length}
                  </span>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    (เปิดใช้ {activeDocTypesCount})
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <FileText size={18} strokeWidth={1.75} />
              </div>
            </div>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  หมวดหมู่ระบบงานและคู่มือ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {systemCategories.length}
                  </span>
                  <span className="text-xs text-slate-400">หมวดหมู่</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <Layers size={18} strokeWidth={1.75} />
              </div>
            </div>

            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ส่วนงานที่มีหมวดหมู่คู่มือ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                    {uniqueCategoryDeptsCount}
                  </span>
                  <span className="text-xs text-slate-400">
                    จาก {departments.length} ส่วนงาน
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                <Building2 size={18} strokeWidth={1.75} />
              </div>
            </div>
          </div>
        )}

        {activeTab === "logs" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setLogSeverityFilter("ALL")}
              className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                logSeverityFilter === "ALL"
                  ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  บันทึกกิจกรรมทั้งหมด
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {auditLogs.length}
                  </span>
                  <span className="text-xs text-slate-400">รายการ</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <History size={18} strokeWidth={1.75} />
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setLogSeverityFilter((prev) =>
                  prev === "SUCCESS" ? "ALL" : "SUCCESS",
                )
              }
              className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                logSeverityFilter === "SUCCESS"
                  ? "border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/15"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  สร้าง / กู้คืน / รับทราบ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                    {logSeverityStats.success}
                  </span>
                  <span className="text-xs text-slate-400">รายการ</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                <CheckCircle2 size={18} strokeWidth={1.75} />
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setLogSeverityFilter((prev) =>
                  prev === "WARNING" ? "ALL" : "WARNING",
                )
              }
              className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                logSeverityFilter === "WARNING"
                  ? "border-amber-300 dark:border-amber-700 ring-2 ring-amber-500/15"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  แก้ไข / ปรับเปลี่ยน
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 tracking-tight">
                    {logSeverityStats.warning}
                  </span>
                  <span className="text-xs text-slate-400">รายการ</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800/60 flex items-center justify-center shrink-0">
                <FileEdit size={18} strokeWidth={1.75} />
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setLogSeverityFilter((prev) =>
                  prev === "DANGER" ? "ALL" : "DANGER",
                )
              }
              className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                logSeverityFilter === "DANGER"
                  ? "border-rose-300 dark:border-rose-700 ring-2 ring-rose-500/15"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  ลบ / ล้าง / ระงับ
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight">
                    {logSeverityStats.danger}
                  </span>
                  <span className="text-xs text-slate-400">รายการ</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-800/60 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} strokeWidth={1.75} />
              </div>
            </button>
          </div>
        )}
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
      {/* Tab 2: Organization & Directory (design.md v2.0 Rework)    */}
      {/* ========================================================= */}
      {activeTab === "depts" && (
        <div className="space-y-6">
          {/* Section 1: Central Departments Card Grid (Full Width) */}
          <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
            {/* Panel Header */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                  <Building2 size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                      ส่วนงานในสังกัด ปข.6
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                      {departments.length} ส่วนงาน
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    โครงสร้างฝ่ายงานส่วนกลาง สำนักงานไปรษณีย์เขต 6
                    สำหรับจัดหมวดหมู่เอกสาร ข่าวสาร และผู้ใช้งาน
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 self-stretch sm:self-auto">
                {departments.length > 4 && (
                  <div className="relative flex-1 sm:w-52">
                    <Search
                      size={14}
                      strokeWidth={1.75}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      placeholder="ค้นหาส่วนงาน..."
                      value={deptSearch}
                      onChange={(e) => setDeptSearch(e.target.value)}
                      className="w-full pl-8 pr-7 py-2 bg-[#f8fafc] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-[10px] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                    />
                    {deptSearch && (
                      <button
                        type="button"
                        onClick={() => setDeptSearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDeptCode("");
                    setDeptName("");
                    setDeptModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer shrink-0"
                >
                  <PlusCircle size={16} strokeWidth={1.75} />
                  <span>เพิ่มส่วนงานใหม่</span>
                </button>
              </div>
            </div>

            {/* Department Cards Grid */}
            <div className="p-5 sm:p-6">
              {filteredDepartments.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                    <Building2 size={22} strokeWidth={1.75} />
                  </div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {deptSearch
                      ? "ไม่พบส่วนงานที่ตรงกับคำค้นหา"
                      : "ยังไม่มีส่วนงานในระบบ"}
                  </p>
                  <p className="text-xs text-slate-400">
                    คลิก &ldquo;เพิ่มส่วนงานใหม่&rdquo;
                    เพื่อเริ่มต้นสร้างโครงสร้างฝ่ายงาน
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {filteredDepartments.map((d) => {
                    const deptColor = departmentColors[d.code] || {
                      color: "#0369a1",
                      bg: "#e0f2fe",
                      border: "#bae6fd",
                    };
                    return (
                      <div
                        key={d.id}
                        className="group relative p-4 rounded-[14px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div
                            className="w-11 h-11 rounded-xl font-bold flex items-center justify-center text-sm shrink-0 border font-mono shadow-2xs"
                            style={{
                              backgroundColor: deptColor.bg,
                              borderColor: deptColor.border,
                              color: deptColor.color,
                            }}
                          >
                            {d.code}
                          </div>

                          {/* Ghost Action Group (design.md table-action-group) */}
                          <div className="inline-flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenEditDept(d)}
                              className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                              title="แก้ไขข้อมูลส่วนงาน"
                            >
                              <FileEdit size={15} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteDept(d.id, d.code, d.name)
                              }
                              className="p-1.5 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                              title="ลบส่วนงานนี้"
                            >
                              <Trash2 size={15} strokeWidth={1.75} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h3 className="font-semibold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {d.name}
                          </h3>
                          <div className="flex items-center gap-2 pt-0.5">
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border"
                              style={{
                                backgroundColor: deptColor.bg,
                                borderColor: deptColor.border,
                                color: deptColor.color,
                              }}
                            >
                              ฝ่าย {d.code}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              ใช้งานอยู่
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Section 2: Local Post Office Directory (Full-Width Elevated Data Table) */}
          <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
            {/* Panel Header */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                  <MapPin size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                      ที่ทำการไปรษณีย์ในสังกัด / หน่วยงานปลายทางเอกสาร
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                      {localPos.length} แห่ง
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    ฐานข้อมูลที่ทำการไปรษณีย์ปลายทางในเขต 6
                    สำหรับส่งต่อบันทึกคำสั่งและติดตามสถานะการรับทราบ
                  </p>
                </div>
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
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <PlusCircle size={16} strokeWidth={1.75} />
                <span>เพิ่มที่ทำการไปรษณีย์</span>
              </button>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
                  <Search
                    size={15}
                    strokeWidth={1.75}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="ค้นหารหัสไปรษณีย์, ชื่อ ปณ., จังหวัด, เบอร์ติดต่อ..."
                    value={localPoSearch}
                    onChange={(e) => setLocalPoSearch(e.target.value)}
                    className="w-full pl-10 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
                  />
                  {localPoSearch && (
                    <button
                      type="button"
                      onClick={() => setLocalPoSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Province Floating Dropdown (design.md floating-dropdown) */}
                <CustomSelect
                  value={localPoProvinceFilter}
                  onChange={(val) => setLocalPoProvinceFilter(String(val))}
                  options={localPoProvinceOptions}
                  size="md"
                  className="w-full sm:w-56 shrink-0"
                  leadingIcon={<MapPin size={14} strokeWidth={1.75} />}
                />
              </div>

              {/* Status Segmented Filter Pills */}
              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
                  {(
                    [
                      { key: "ALL", label: "ทั้งหมด", count: localPos.length },
                      {
                        key: "ACTIVE",
                        label: "เปิดใช้งาน",
                        count: activeLocalPosCount,
                      },
                      {
                        key: "INACTIVE",
                        label: "ระงับ",
                        count: inactiveLocalPosCount,
                      },
                    ] as const
                  ).map((item) => {
                    const selected = localPoStatusFilter === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setLocalPoStatusFilter(item.key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          selected
                            ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                            selected
                              ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                              : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Elevated Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
                  {localPosTable.getHeaderGroups().map((headerGroup) => (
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
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {localPosTable.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={localPoColumns.length}
                        className="py-14 text-center"
                      >
                        <div className="space-y-2">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                            <MapPin size={22} strokeWidth={1.75} />
                          </div>
                          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                            ไม่พบข้อมูลที่ทำการไปรษณีย์ตามเงื่อนไขที่เลือก
                          </p>
                          {(localPoSearch ||
                            localPoProvinceFilter !== "ALL" ||
                            localPoStatusFilter !== "ALL") && (
                            <button
                              type="button"
                              onClick={() => {
                                setLocalPoSearch("");
                                setLocalPoProvinceFilter("ALL");
                                setLocalPoStatusFilter("ALL");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                            >
                              <RotateCcw size={13} strokeWidth={1.75} />
                              <span>ล้างตัวกรองทั้งหมด</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    localPosTable.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                      >
                        {row.getVisibleCells().map((cell) => {
                          const meta = cell.column.columnDef.meta as
                            | { cellClassName?: string }
                            | undefined;
                          return (
                            <td
                              key={cell.id}
                              className={meta?.cellClassName || "py-3.5 px-4"}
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

            {/* Table Pagination Footer */}
            {filteredLocalPos.length > 0 && (
              <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/60 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono">
                  แสดง {(localPoPage - 1) * localPoPageSize + 1}–
                  {Math.min(
                    localPoPage * localPoPageSize,
                    filteredLocalPos.length,
                  )}{" "}
                  จาก {filteredLocalPos.length} แห่ง
                  {filteredLocalPos.length !== localPos.length &&
                    ` (ทั้งหมด ${localPos.length} แห่ง)`}
                </span>

                {localPoTotalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLocalPoPage((p) => Math.max(1, p - 1))}
                      disabled={localPoPage === 1}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft size={14} strokeWidth={1.75} />
                      <span>ก่อนหน้า</span>
                    </button>
                    <span className="px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono font-semibold border border-sky-200/70 dark:border-sky-800/70">
                      {localPoPage} / {localPoTotalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLocalPoPage((p) =>
                          Math.min(localPoTotalPages, p + 1),
                        )
                      }
                      disabled={localPoPage === localPoTotalPages}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <span>ถัดไป</span>
                      <ChevronRight size={14} strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 3: Data Lifecycle & Storage (design.md v2.0 Rework)    */}
      {/* ========================================================= */}
      {activeTab === "trash" && (
        <div className="space-y-6">
          {/* Section 1: System Trash Bin (Full-Width Elevated Data Table) */}
          <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
            {/* Panel Header */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                    totalTrashCount > 0
                      ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700"
                  }`}
                >
                  <Trash2 size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                      ศูนย์กลางถังขยะรวม
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                        totalTrashCount > 0
                          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/70"
                          : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/70"
                      }`}
                    >
                      รวม {totalTrashCount} รายการ
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    เอกสารและข่าวประชาสัมพันธ์ที่ถูกลบแบบ Soft Delete —
                    สามารถกู้คืนกลับมาใช้งานได้ทันทีหรือสั่งลบถาวร
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleEmptyTrash}
                disabled={totalTrashCount === 0 || loading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0 self-start sm:self-auto"
                title="ทำลายข้อมูลในถังขยะทิ้งถาวรทั้งหมด"
              >
                <Trash2 size={15} strokeWidth={1.75} />
                <span>ล้างถังขยะทั้งหมดถาวร</span>
              </button>
            </div>

            {/* Ergonomic Toolbar: Segmented Sub-Tabs + Search + Dept Filter */}
            <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              {/* Segmented Control Sub-Tabs */}
              <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start">
                <button
                  type="button"
                  onClick={() => {
                    setTrashSubTab("docs");
                    setTrashDeptFilter("ALL");
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer ${
                    trashSubTab === "docs"
                      ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <FileText size={14} strokeWidth={1.75} />
                  <span>บันทึกข้อความและคำสั่ง</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                      trashSubTab === "docs"
                        ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70"
                        : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {deletedDocuments.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTrashSubTab("news");
                    setTrashDeptFilter("ALL");
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer ${
                    trashSubTab === "news"
                      ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Megaphone size={14} strokeWidth={1.75} />
                  <span>ข่าวประชาสัมพันธ์</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                      trashSubTab === "news"
                        ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70"
                        : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {deletedNews.length}
                  </span>
                </button>
              </div>

              {/* Search & Department Filter */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 xl:max-w-xl xl:justify-end">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    strokeWidth={1.75}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder={
                      trashSubTab === "docs"
                        ? "ค้นหาเลขที่เอกสาร, ชื่อเรื่อง, ผู้สร้าง..."
                        : "ค้นหาหัวข้อข่าวสาร, ส่วนงาน, ผู้สร้าง..."
                    }
                    value={trashSearch}
                    onChange={(e) => setTrashSearch(e.target.value)}
                    className="w-full pl-10 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
                  />
                  {trashSearch && (
                    <button
                      type="button"
                      onClick={() => setTrashSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <CustomSelect
                  value={trashDeptFilter}
                  onChange={(val) => setTrashDeptFilter(String(val))}
                  options={trashDeptOptions}
                  size="md"
                  align="right"
                  className="w-full sm:w-44 shrink-0"
                  leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
                />
              </div>
            </div>

            {/* Documents Trash Table */}
            {trashSubTab === "docs" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">เลขที่ / เรื่องเอกสาร</th>
                      <th className="py-3 px-4">ส่วนงาน</th>
                      <th className="py-3 px-4">ผู้สร้าง</th>
                      <th className="py-3 px-4">วันที่ถูกลบ</th>
                      <th className="py-3 px-4 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {paginatedTrashList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-14 text-center">
                          <div className="space-y-2">
                            <div
                              className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
                                deletedDocuments.length === 0
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                              }`}
                            >
                              {deletedDocuments.length === 0 ? (
                                <CheckCircle2 size={22} strokeWidth={1.75} />
                              ) : (
                                <Search size={22} strokeWidth={1.75} />
                              )}
                            </div>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                              {deletedDocuments.length === 0
                                ? "ถังขยะเอกสารว่างเปล่า ไม่มีบันทึกข้อความค้างลบ"
                                : "ไม่พบเอกสารที่ตรงกับคำค้นหาหรือส่วนงานที่เลือก"}
                            </p>
                            {(trashSearch || trashDeptFilter !== "ALL") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTrashSearch("");
                                  setTrashDeptFilter("ALL");
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                              >
                                <RotateCcw size={13} strokeWidth={1.75} />
                                <span>ล้างตัวกรองทั้งหมด</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedTrashList.map((doc: any) => (
                        <tr
                          key={doc.id}
                          className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                        >
                          <td className="py-3.5 px-4 max-w-md">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70 mt-0.5">
                                <FileText size={15} strokeWidth={1.75} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
                                    {doc.doc_no || "ไม่ระบุเลขที่"}
                                  </span>
                                  {doc.document_types?.name && (
                                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60">
                                      {doc.document_types.name}
                                    </span>
                                  )}
                                </div>
                                <p className="font-semibold text-[13.5px] text-slate-900 dark:text-white line-clamp-1">
                                  {doc.title}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {doc.departments ? (
                              <DepartmentBadge
                                code={doc.departments.code}
                                name={doc.departments.name}
                              />
                            ) : (
                              <span className="text-slate-400 font-mono text-xs">
                                -
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                              <User
                                size={13}
                                strokeWidth={1.75}
                                className="text-slate-400 shrink-0"
                              />
                              <span>{doc.users?.full_name || "-"}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                              <Clock
                                size={13}
                                strokeWidth={1.75}
                                className="text-slate-400 shrink-0"
                              />
                              <span>
                                {doc.deleted_at
                                  ? new Date(doc.deleted_at).toLocaleString(
                                      "th-TH",
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      },
                                    )
                                  : "-"}
                              </span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleRestoreDoc(doc.id, doc.title)
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                                title="กู้คืนเอกสารกลับมาใช้งาน"
                              >
                                <RotateCcw size={13} strokeWidth={1.75} />
                                <span>กู้คืน</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleHardDeleteDoc(doc.id, doc.title)
                                }
                                className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                                title="ลบถาวรออกจากระบบ"
                              >
                                <Trash2 size={16} strokeWidth={1.75} />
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
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">หัวข้อข่าวประชาสัมพันธ์</th>
                      <th className="py-3 px-4">ส่วนงานที่รับผิดชอบ</th>
                      <th className="py-3 px-4">ผู้สร้าง</th>
                      <th className="py-3 px-4">วันที่ถูกลบ</th>
                      <th className="py-3 px-4 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {paginatedTrashList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-14 text-center">
                          <div className="space-y-2">
                            <div
                              className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
                                deletedNews.length === 0
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                              }`}
                            >
                              {deletedNews.length === 0 ? (
                                <CheckCircle2 size={22} strokeWidth={1.75} />
                              ) : (
                                <Search size={22} strokeWidth={1.75} />
                              )}
                            </div>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                              {deletedNews.length === 0
                                ? "ถังขยะข่าวสารว่างเปล่า ไม่มีข่าวประชาสัมพันธ์ค้างลบ"
                                : "ไม่พบข่าวสารที่ตรงกับคำค้นหาหรือส่วนงานที่เลือก"}
                            </p>
                            {(trashSearch || trashDeptFilter !== "ALL") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTrashSearch("");
                                  setTrashDeptFilter("ALL");
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                              >
                                <RotateCcw size={13} strokeWidth={1.75} />
                                <span>ล้างตัวกรองทั้งหมด</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedTrashList.map((n: any) => (
                        <tr
                          key={n.id}
                          className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                        >
                          <td className="py-3.5 px-4 max-w-md">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70">
                                <Megaphone size={15} strokeWidth={1.75} />
                              </div>
                              <span className="font-semibold text-[13.5px] text-slate-900 dark:text-white line-clamp-1">
                                {n.title}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {n.departments ? (
                              <DepartmentBadge
                                code={n.departments.code}
                                name={n.departments.name}
                              />
                            ) : (
                              <span className="text-slate-400 font-mono text-xs">
                                -
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                              <User
                                size={13}
                                strokeWidth={1.75}
                                className="text-slate-400 shrink-0"
                              />
                              <span>{n.users?.full_name || "-"}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                              <Clock
                                size={13}
                                strokeWidth={1.75}
                                className="text-slate-400 shrink-0"
                              />
                              <span>
                                {n.deleted_at
                                  ? new Date(n.deleted_at).toLocaleString(
                                      "th-TH",
                                      {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      },
                                    )
                                  : "-"}
                              </span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleRestoreNews(n.id, n.title)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                                title="กู้คืนข่าวสารกลับมาใช้งาน"
                              >
                                <RotateCcw size={13} strokeWidth={1.75} />
                                <span>กู้คืน</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleHardDeleteNews(n.id, n.title)
                                }
                                className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                                title="ลบถาวรออกจากระบบ"
                              >
                                <Trash2 size={16} strokeWidth={1.75} />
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

            {/* Table Pagination Footer */}
            {activeTrashList.length > 0 && (
              <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/60 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 rounded-b-[14px]">
                <span className="font-mono">
                  แสดง {(trashPage - 1) * trashPageSize + 1}–
                  {Math.min(trashPage * trashPageSize, activeTrashList.length)}{" "}
                  จาก {activeTrashList.length} รายการ
                </span>

                {trashTotalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTrashPage((p) => Math.max(1, p - 1))}
                      disabled={trashPage === 1}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft size={14} strokeWidth={1.75} />
                      <span>ก่อนหน้า</span>
                    </button>
                    <span className="px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono font-semibold border border-sky-200/70 dark:border-sky-800/70">
                      {trashPage} / {trashTotalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setTrashPage((p) => Math.min(trashTotalPages, p + 1))
                      }
                      disabled={trashPage === trashTotalPages}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <span>ถัดไป</span>
                      <ChevronRight size={14} strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Section 2: Storage Maintenance & Orphan File Cleaner */}
          <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
            {/* Panel Header */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                  <HardDrive size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                      ตรวจสอบและล้างไฟล์ตกค้างบนเซิร์ฟเวอร์ (Orphan File
                      Cleaner)
                    </h2>
                    {orphanResult.scanned && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                          orphanResult.files.length === 0
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/70"
                            : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/70"
                        }`}
                      >
                        {orphanResult.files.length === 0
                          ? "สะอาดสมบูรณ์"
                          : `พบ ${orphanResult.files.length} ไฟล์`}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    ตรวจสอบไฟล์แนบใน{" "}
                    <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      /public/uploads/documents
                    </code>{" "}
                    ที่ไม่มีเอกสารในฐานข้อมูลอ้างอิง เพื่อคืนพื้นที่จัดเก็บ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleScanOrphans}
                  disabled={orphanScanning}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {orphanScanning ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <Search size={15} strokeWidth={1.75} />
                  )}
                  <span>
                    {orphanScanning
                      ? "กำลังสแกน..."
                      : orphanResult.scanned
                        ? "สแกนใหม่อีกครั้ง"
                        : "สแกนหาไฟล์ตกค้าง"}
                  </span>
                </button>

                {orphanResult.scanned && orphanResult.files.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCleanOrphans}
                    disabled={orphanCleaning}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {orphanCleaning ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : (
                      <Trash2 size={15} strokeWidth={1.75} />
                    )}
                    <span>ล้างไฟล์ขยะ ({orphanResult.files.length} ไฟล์)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scan State Body */}
            <div className="p-5 sm:p-6">
              {!orphanResult.scanned ? (
                <div className="p-5 rounded-[14px] border border-dashed border-slate-200 dark:border-slate-700/80 bg-[#f8fafc] dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-2xs">
                      <Info size={18} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        พร้อมตรวจสอบความสมบูรณ์ของพื้นที่จัดเก็บไฟล์
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        ระบบจะเปรียบเทียบไฟล์จริงในเซิร์ฟเวอร์กับข้อมูลในฐานข้อมูลโดยอัตโนมัติ
                        และจะยังไม่ลบไฟล์ใดๆ จนกว่าผู้ดูแลจะกดยืนยัน
                      </p>
                    </div>
                  </div>
                </div>
              ) : orphanResult.files.length === 0 ? (
                <div className="p-5 rounded-[14px] border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                      ไดรฟ์จัดเก็บสะอาดสมบูรณ์ ไม่พบไฟล์ตกค้างในระบบ
                    </p>
                    <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                      ไฟล์แนบทั้งหมดบนเซิร์ฟเวอร์มีข้อมูลอ้างอิงครบถ้วนในฐานข้อมูล
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Alert Summary Bar */}
                  <div className="p-4 rounded-[12px] border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300">
                      <AlertTriangle
                        size={18}
                        strokeWidth={1.75}
                        className="shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-semibold">
                        พบไฟล์ตกค้างที่ไม่มีเอกสารอ้างอิงจำนวน{" "}
                        {orphanResult.files.length} ไฟล์
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 self-start sm:self-auto">
                      พื้นที่ที่คืนได้:{" "}
                      {formatFileSize(orphanResult.totalSizeKb)}
                    </span>
                  </div>

                  {/* Orphan File List Table */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {orphanResult.files.map((f, i) => (
                        <div
                          key={i}
                          className="px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText
                              size={15}
                              strokeWidth={1.75}
                              className="text-slate-400 shrink-0"
                            />
                            <span className="truncate font-mono text-xs text-slate-700 dark:text-slate-200">
                              {f.name}
                            </span>
                          </div>
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                            {formatFileSize(f.sizeKb)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 4: System Control & Customization (design.md v2.0)     */}
      {/* ========================================================= */}
      {activeTab === "customization" && (
        <div className="space-y-6">
          {/* Section 1: Document Types & Classifications */}
          <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
            {/* Panel Header */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                  <FileText size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                      ประเภทบันทึกข้อความและคำสั่ง
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                      {docTypes.length} ประเภท
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    กำหนดและบริหารประเภทเอกสารสารบรรณสำหรับจำแนกบันทึกข้อความและคำสั่งการ
                  </p>
                </div>
              </div>

              {/* Status Segmented Filter */}
              <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start sm:self-auto">
                {(
                  [
                    { key: "ALL", label: "ทั้งหมด", count: docTypes.length },
                    {
                      key: "ACTIVE",
                      label: "เปิดใช้",
                      count: activeDocTypesCount,
                    },
                    {
                      key: "INACTIVE",
                      label: "ระงับ",
                      count: inactiveDocTypesCount,
                    },
                  ] as const
                ).map((item) => {
                  const selected = docTypeStatusFilter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setDocTypeStatusFilter(item.key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        selected
                          ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                          selected
                            ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                            : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Add Bar */}
            <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
              <form
                onSubmit={handleCreateDocType}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              >
                <div className="relative flex-1">
                  <FileText
                    size={15}
                    strokeWidth={1.75}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="ระบุชื่อประเภทบันทึกใหม่ เช่น บันทึกข้อความ, ประกาศ, ระเบียบ, คำสั่ง..."
                    value={newDocTypeName}
                    onChange={(e) => setNewDocTypeName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !newDocTypeName.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  <PlusCircle size={16} strokeWidth={1.75} />
                  <span>เพิ่มประเภทเอกสาร</span>
                </button>
              </form>
            </div>

            {/* Document Types Grid */}
            <div className="p-5 sm:p-6">
              {filteredDocTypes.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                    <FileText size={22} strokeWidth={1.75} />
                  </div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {docTypes.length === 0
                      ? "ยังไม่มีประเภทบันทึกข้อความในระบบ"
                      : "ไม่พบประเภทเอกสารตามสถานะที่เลือก"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredDocTypes.map((dt: any) => {
                    const isActive = dt.is_active !== false;
                    const docCount = dt._count?.documents ?? 0;
                    return (
                      <div
                        key={dt.id}
                        className={`p-4 rounded-[14px] border transition-all duration-200 flex items-center justify-between gap-3 ${
                          isActive
                            ? "bg-white dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5"
                            : "bg-slate-50/70 dark:bg-slate-900/40 border-rose-200/70 dark:border-rose-900/50 opacity-85"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                              isActive
                                ? "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60"
                                : "bg-rose-50 dark:bg-rose-950/50 text-rose-500 border-rose-100 dark:border-rose-900/60"
                            }`}
                          >
                            <FileText size={17} strokeWidth={1.75} />
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold truncate ${
                                isActive
                                  ? "text-slate-900 dark:text-white"
                                  : "text-slate-500 dark:text-slate-400 line-through"
                              }`}
                            >
                              {dt.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  isActive
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isActive ? "bg-emerald-500" : "bg-rose-500"
                                  }`}
                                />
                                {isActive ? "เปิดใช้งาน" : "ระงับใช้งาน"}
                              </span>
                              <span className="text-slate-300 dark:text-slate-700">
                                ·
                              </span>
                              <span className="text-[11px] font-mono text-slate-400">
                                {docCount} ฉบับ
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Ghost Action Group (design.md table-action-group) */}
                        <div className="inline-flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEditDocType(dt)}
                            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                            title="แก้ไขชื่อประเภทเอกสาร"
                          >
                            <FileEdit size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleDocType(dt.id, isActive, dt.name)
                            }
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              isActive
                                ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                                : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                            }`}
                            title={
                              isActive
                                ? "ระงับการใช้งาน"
                                : "เปิดใช้งานประเภทนี้"
                            }
                          >
                            {isActive ? (
                              <Ban size={15} strokeWidth={1.75} />
                            ) : (
                              <CheckCircle2 size={15} strokeWidth={1.75} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDocType(dt.id, dt.name)}
                            className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="ลบประเภทนี้"
                          >
                            <Trash2 size={15} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Section 2: System & Manual Categories */}
          <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
            {/* Panel Header */}
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                  <Layers size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                      หมวดหมู่ระบบงานและคู่มือ
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                      {systemCategories.length} หมวดหมู่
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    จัดหมวดหมู่ระบบงานและคู่มือปฏิบัติหน้าที่จำแนกตามส่วนงานที่รับผิดชอบ
                  </p>
                </div>
              </div>

              {/* Filter & Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative sm:w-56">
                  <Search
                    size={14}
                    strokeWidth={1.75}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="ค้นหาหมวดหมู่..."
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    className="w-full pl-9 pr-7 py-2 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                  />
                  {categorySearch && (
                    <button
                      type="button"
                      onClick={() => setCategorySearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <CustomSelect
                  value={categoryDeptFilter}
                  onChange={(val) => setCategoryDeptFilter(String(val))}
                  options={categoryFilterDeptOptions}
                  size="md"
                  align="right"
                  className="w-full sm:w-44 shrink-0"
                  leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
                />
              </div>
            </div>

            {/* Quick Add Category Bar */}
            <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
              <form
                onSubmit={handleCreateCategory}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              >
                <div className="relative flex-1">
                  <Layers
                    size={15}
                    strokeWidth={1.75}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="ระบุชื่อหมวดหมู่ระบบงานใหม่ เช่น ระบบงานพัสดุ POS, ระบบสารบรรณ..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
                  />
                </div>

                <CustomSelect
                  value={newCategoryDeptId}
                  onChange={(val) => setNewCategoryDeptId(Number(val))}
                  options={categoryDeptOptions}
                  size="md"
                  align="right"
                  className="w-full sm:w-44 shrink-0"
                  leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
                  placeholder="เลือกส่วนงาน"
                />

                <button
                  type="submit"
                  disabled={
                    loading || !newCategoryName.trim() || !newCategoryDeptId
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  <PlusCircle size={16} strokeWidth={1.75} />
                  <span>เพิ่มหมวดหมู่</span>
                </button>
              </form>
            </div>

            {/* Categories Card Grid */}
            <div className="p-5 sm:p-6">
              {filteredSystemCategories.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                    <Layers size={22} strokeWidth={1.75} />
                  </div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {systemCategories.length === 0
                      ? "ยังไม่มีหมวดหมู่ระบบงานและคู่มือในระบบ"
                      : "ไม่พบหมวดหมู่ที่ตรงกับคำค้นหาหรือส่วนงานที่เลือก"}
                  </p>
                  {(categorySearch || categoryDeptFilter !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategorySearch("");
                        setCategoryDeptFilter("ALL");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                    >
                      <RotateCcw size={13} strokeWidth={1.75} />
                      <span>ล้างตัวกรองทั้งหมด</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredSystemCategories.map((sc: any) => {
                    const deptCode = sc.departments?.code;
                    const deptColor = (deptCode &&
                      departmentColors[deptCode]) || {
                      color: "#0369a1",
                      bg: "#e0f2fe",
                      border: "#bae6fd",
                    };
                    const manualsCount = sc._count?.systems_manuals ?? 0;

                    return (
                      <div
                        key={sc.id}
                        className="group p-4 rounded-[14px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 border font-mono shadow-2xs"
                            style={{
                              backgroundColor: deptColor.bg,
                              borderColor: deptColor.border,
                              color: deptColor.color,
                            }}
                          >
                            {deptCode || "ทั่วไป"}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                              {sc.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              {sc.departments ? (
                                <DepartmentBadge
                                  code={sc.departments.code}
                                  name={sc.departments.name}
                                />
                              ) : (
                                <span className="text-[11px] text-slate-400">
                                  ทั่วไป
                                </span>
                              )}
                              <span className="text-[11px] font-mono text-slate-400">
                                {manualsCount} ระบบ/คู่มือ
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCategory(sc)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                            title="แก้ไขหมวดหมู่นี้"
                          >
                            <FileEdit size={15} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(sc.id, sc.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="ลบหมวดหมู่นี้"
                          >
                            <Trash2 size={15} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 5: Audit Trail & Security Logs (design.md v2.0)        */}
      {/* ========================================================= */}
      {activeTab === "logs" && (
        <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
          {/* Panel Header */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                <History size={18} strokeWidth={1.75} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                    บันทึกกิจกรรมและความปลอดภัยของระบบ
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                    {logTotal} รายการ
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  ตรวจสอบเหตุการณ์ย้อนหลังแบบละเอียด ทั้งผู้ดำเนินการ การกระทำ
                  ตารางข้อมูล หมายเลข IP และรายละเอียด JSON
                </p>
              </div>
            </div>

            {/* Severity Quick-Filter Segmented Control */}
            <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start lg:self-auto">
              {(
                [
                  { key: "ALL", label: "ทั้งหมด", count: auditLogs.length },
                  {
                    key: "SUCCESS",
                    label: "สร้าง/กู้คืน",
                    count: logSeverityStats.success,
                  },
                  {
                    key: "WARNING",
                    label: "แก้ไข",
                    count: logSeverityStats.warning,
                  },
                  {
                    key: "DANGER",
                    label: "ลบ/ระงับ",
                    count: logSeverityStats.danger,
                  },
                ] as const
              ).map((item) => {
                const selected = logSeverityFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setLogSeverityFilter(item.key)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                        selected
                          ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                          : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Multi-Filter Toolbar */}
          <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-lg">
              <Search
                size={15}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                placeholder="ค้นหา Action, ผู้ดำเนินการ, ตาราง, หมายเลข IP, รายละเอียด..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="w-full pl-10 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
              />
              {logSearch && (
                <button
                  type="button"
                  onClick={() => setLogSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <CustomSelect
                value={logTableFilter}
                onChange={(val) => setLogTableFilter(String(val))}
                options={logTableOptions}
                size="md"
                align="right"
                className="w-full sm:w-48 shrink-0"
                leadingIcon={<Layers size={14} strokeWidth={1.75} />}
              />

              <CustomSelect
                value={logActionFilter}
                onChange={(val) => setLogActionFilter(String(val))}
                options={logActionOptions}
                size="md"
                align="right"
                className="w-full sm:w-56 shrink-0"
                searchable={uniqueAuditActions.length > 5}
                searchPlaceholder="ค้นหา Action..."
                leadingIcon={<SlidersHorizontal size={14} strokeWidth={1.75} />}
              />

              {(logSearch ||
                logActionFilter !== "ALL" ||
                logTableFilter !== "ALL" ||
                logSeverityFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setLogSearch("");
                    setLogActionFilter("ALL");
                    setLogTableFilter("ALL");
                    setLogSeverityFilter("ALL");
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                  title="ล้างตัวกรองทั้งหมด"
                >
                  <RotateCcw size={13} strokeWidth={1.75} />
                  <span>ล้าง</span>
                </button>
              )}
            </div>
          </div>

          {/* Elevated Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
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
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {auditLogsTable.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={auditLogColumns.length}
                      className="py-14 text-center"
                    >
                      <div className="space-y-2">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                          <History size={22} strokeWidth={1.75} />
                        </div>
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          ไม่พบประวัติกิจกรรมที่ตรงกับเงื่อนไขที่เลือก
                        </p>
                        {(logSearch ||
                          logActionFilter !== "ALL" ||
                          logTableFilter !== "ALL" ||
                          logSeverityFilter !== "ALL") && (
                          <button
                            type="button"
                            onClick={() => {
                              setLogSearch("");
                              setLogActionFilter("ALL");
                              setLogTableFilter("ALL");
                              setLogSeverityFilter("ALL");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                          >
                            <RotateCcw size={13} strokeWidth={1.75} />
                            <span>ล้างตัวกรองทั้งหมด</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  auditLogsTable.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                    >
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta as
                          | { cellClassName?: string }
                          | undefined;
                        return (
                          <td
                            key={cell.id}
                            className={meta?.cellClassName || "py-3.5 px-4"}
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

          {/* Pagination Footer (design.md v2.0) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 sm:px-6 border-t border-slate-100 dark:border-slate-800 bg-[#f8fafc]/60 dark:bg-slate-900/50 text-xs rounded-b-[14px]">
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
                <button
                  type="button"
                  onClick={() => setLogPage((prev) => Math.max(1, prev - 1))}
                  disabled={logPage <= 1}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer text-xs"
                >
                  <ChevronLeft size={14} strokeWidth={1.75} />
                  <span>ก่อนหน้า</span>
                </button>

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
                            className={`w-7 h-7 rounded-lg text-xs font-mono font-semibold transition-all select-none flex items-center justify-center cursor-pointer ${
                              p === logPage
                                ? "bg-[#0284c7] text-white shadow-xs"
                                : "bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-500/40 hover:text-sky-700 dark:hover:text-sky-300 shadow-2xs"
                            }`}
                          >
                            {p}
                          </button>
                        </React.Fragment>
                      );
                    })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setLogPage((prev) => Math.min(logTotalPages, prev + 1))
                  }
                  disabled={logPage >= logTotalPages}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer text-xs"
                >
                  <span>ถัดไป</span>
                  <ChevronRight size={14} strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>
        </section>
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

      {/* Modal 4: Create Department (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {deptModalOpen && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setDeptModalOpen(false)}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <Building2 size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      เพิ่มส่วนงานใหม่ในสังกัด ปข.6
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      กำหนดรหัสย่อและชื่อเต็มของฝ่ายงานส่วนกลางสำหรับจัดกลุ่มเอกสารและผู้ใช้งาน
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Live Preview Card */}
              {(() => {
                const previewCode = deptCode.trim() || "รป.";
                const previewName =
                  deptName.trim() || "ชื่อส่วนงานจะแสดงตัวอย่างที่นี่";
                const previewColor = departmentColors[previewCode] || {
                  color: "#0369a1",
                  bg: "#e0f2fe",
                  border: "#bae6fd",
                };
                return (
                  <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl font-bold flex items-center justify-center text-sm shrink-0 border font-mono shadow-2xs"
                        style={{
                          backgroundColor: previewColor.bg,
                          borderColor: previewColor.border,
                          color: previewColor.color,
                        }}
                      >
                        {previewCode}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                          ตัวอย่างการแสดงผลในระบบ
                        </span>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {previewName}
                        </p>
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border shrink-0 self-start sm:self-center"
                      style={{
                        backgroundColor: previewColor.bg,
                        borderColor: previewColor.border,
                        color: previewColor.color,
                      }}
                    >
                      ฝ่าย {previewCode}
                    </span>
                  </div>
                );
              })()}

              <form onSubmit={handleCreateDept} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-4">
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      ตัวย่อส่วน <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Hash
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        required
                        value={deptCode}
                        onChange={(e) => setDeptCode(e.target.value)}
                        placeholder="เช่น รป., ทข."
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm font-mono font-medium text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      อักษรย่อประจำฝ่าย เช่น รป., ทข., ตล., อบ., บค., ทพ., กง.
                    </p>
                  </div>

                  <div className="sm:col-span-8">
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      ชื่อส่วนงาน (Name){" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        required
                        value={deptName}
                        onChange={(e) => setDeptName(e.target.value)}
                        placeholder="เช่น ส่วนระบบไปรษณีย์และสารสนเทศ"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      ระบุชื่อเต็มของส่วนงานตามโครงสร้างสำนักงานไปรษณีย์เขต 6
                    </p>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeptModalOpen(false)}
                    className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <PlusCircle size={16} strokeWidth={1.75} />
                    )}
                    <span>{loading ? "กำลังบันทึก..." : "เพิ่มส่วนงาน"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 5: Edit Department (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {editDeptModalOpen && selectedDeptForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setEditDeptModalOpen(false)}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <FileEdit size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      แก้ไขข้อมูลส่วนงาน
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      ปรับปรุงรหัสหรือชื่อส่วนงาน ({selectedDeptForEdit.code} —{" "}
                      {selectedDeptForEdit.name})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditDeptModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Live Preview Card */}
              {(() => {
                const previewCode = deptCode.trim() || selectedDeptForEdit.code;
                const previewName = deptName.trim() || selectedDeptForEdit.name;
                const previewColor = departmentColors[previewCode] || {
                  color: "#0369a1",
                  bg: "#e0f2fe",
                  border: "#bae6fd",
                };
                return (
                  <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl font-bold flex items-center justify-center text-sm shrink-0 border font-mono shadow-2xs"
                        style={{
                          backgroundColor: previewColor.bg,
                          borderColor: previewColor.border,
                          color: previewColor.color,
                        }}
                      >
                        {previewCode}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                          ตัวอย่างป้ายชื่อส่วนงานหลังบันทึก
                        </span>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {previewName}
                        </p>
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border shrink-0 self-start sm:self-center"
                      style={{
                        backgroundColor: previewColor.bg,
                        borderColor: previewColor.border,
                        color: previewColor.color,
                      }}
                    >
                      ฝ่าย {previewCode}
                    </span>
                  </div>
                );
              })()}

              <form onSubmit={handleUpdateDeptSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-4">
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      ตัวย่อส่วน <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Hash
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        required
                        value={deptCode}
                        onChange={(e) => setDeptCode(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm font-mono font-medium text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-8">
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      ชื่อส่วนงาน (Name){" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        required
                        value={deptName}
                        onChange={(e) => setDeptName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditDeptModalOpen(false)}
                    className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <Save size={16} strokeWidth={1.75} />
                    )}
                    <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 6: Create Local PO (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {localPoModalOpen && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setLocalPoModalOpen(false)}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <MapPin size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      เพิ่มที่ทำการไปรษณีย์ใหม่
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      ลงทะเบียนที่ทำการไปรษณีย์ปลายทางในสังกัดเขต 6
                      สำหรับรับส่งบันทึกคำสั่งการ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLocalPoModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Live Local PO Preview Banner */}
              <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 font-mono text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
                    {poCode.trim() || "65000"}
                  </span>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                      ตัวอย่างรายการที่ทำการ
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {poName.trim() || "ปณ.พิษณุโลก"}
                    </p>
                  </div>
                </div>
                {poProvince.trim() && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700">
                    <MapPin size={12} className="text-sky-600" />
                    <span>{formatProvinceLabel(poProvince)}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleCreateLocalPo} className="space-y-5">
                {/* Section 1: ข้อมูลหลักของที่ทำการ */}
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <Building2 size={13} className="text-sky-600" />
                    <span>ข้อมูลหลักของที่ทำการ (Post Office Identity)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-5">
                      <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        รหัสไปรษณีย์ <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Hash
                          size={16}
                          strokeWidth={1.75}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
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
                          className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm font-mono font-semibold text-slate-900 dark:text-white placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-7">
                      <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        ชื่อที่ทำการไปรษณีย์{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail
                          size={16}
                          strokeWidth={1.75}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          required
                          value={poName}
                          onChange={(e) => setPoName(e.target.value)}
                          placeholder="เช่น ปณ.พิษณุโลก หรือ ที่ทำการไปรษณีย์แม่สอด"
                          className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Province Field + Region 6 Quick-Pick Chips */}
                  <div>
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      จังหวัดในสังกัดเขต 6
                    </label>
                    <div className="relative">
                      <MapPin
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={poProvince}
                        onChange={(e) => setPoProvince(e.target.value)}
                        placeholder="พิมพ์ชื่อจังหวัด หรือเลือกจากรายการด้านล่าง..."
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                      <span className="text-[11px] text-slate-400 mr-1">
                        เลือกด่วน:
                      </span>
                      {REGION_6_PROVINCES.map((prov) => {
                        const isSelected = poProvince.trim() === prov;
                        return (
                          <button
                            key={prov}
                            type="button"
                            onClick={() => setPoProvince(prov)}
                            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-700 font-semibold"
                                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-300 hover:text-sky-600"
                            }`}
                          >
                            {prov}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section 2: ช่องทางการติดต่อ */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <Phone size={13} className="text-sky-600" />
                    <span>ช่องทางการติดต่อ (Contact Info)</span>
                  </div>

                  <div>
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      เบอร์โทรศัพท์ / อีเมลติดต่อ
                    </label>
                    <div className="relative">
                      <Phone
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={poContactInfo}
                        onChange={(e) => setPoContactInfo(e.target.value)}
                        placeholder="เช่น 055-258-001 หรือ phitsanulok@thailandpost.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLocalPoModalOpen(false)}
                    className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <PlusCircle size={16} strokeWidth={1.75} />
                    )}
                    <span>
                      {loading ? "กำลังบันทึก..." : "เพิ่มที่ทำการไปรษณีย์"}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 7: Edit Local PO (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {editLocalPoModalOpen && selectedLocalPoForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => {
              setEditLocalPoModalOpen(false);
              setSelectedLocalPoForEdit(null);
            }}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <FileEdit size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      แก้ไขข้อมูลที่ทำการไปรษณีย์
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      อัปเดตรายละเอียดของ {selectedLocalPoForEdit.name} (รหัส{" "}
                      {selectedLocalPoForEdit.po_code ||
                        selectedLocalPoForEdit.postcode}
                      )
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditLocalPoModalOpen(false);
                    setSelectedLocalPoForEdit(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Live Preview Banner */}
              <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 font-mono text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
                    {poCode.trim() || selectedLocalPoForEdit.po_code}
                  </span>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                      ตัวอย่างข้อมูลหลังบันทึก
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {poName.trim() || selectedLocalPoForEdit.name}
                    </p>
                  </div>
                </div>
                {poProvince.trim() && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700">
                    <MapPin size={12} className="text-sky-600" />
                    <span>{formatProvinceLabel(poProvince)}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleUpdateLocalPo} className="space-y-5">
                {/* Section 1: ข้อมูลหลักของที่ทำการ */}
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <Building2 size={13} className="text-sky-600" />
                    <span>ข้อมูลหลักของที่ทำการ (Post Office Identity)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-5">
                      <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        รหัสไปรษณีย์ <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Hash
                          size={16}
                          strokeWidth={1.75}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          required
                          maxLength={10}
                          value={poCode}
                          onChange={(e) => {
                            setPoCode(e.target.value);
                            setPoPostcode(e.target.value);
                          }}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm font-mono font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-7">
                      <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        ชื่อที่ทำการไปรษณีย์{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail
                          size={16}
                          strokeWidth={1.75}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          required
                          value={poName}
                          onChange={(e) => setPoName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Province Field + Region 6 Quick-Pick Chips */}
                  <div>
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      จังหวัดในสังกัดเขต 6
                    </label>
                    <div className="relative">
                      <MapPin
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={poProvince}
                        onChange={(e) => setPoProvince(e.target.value)}
                        placeholder="พิมพ์ชื่อจังหวัด หรือเลือกจากรายการด้านล่าง..."
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                      <span className="text-[11px] text-slate-400 mr-1">
                        เลือกด่วน:
                      </span>
                      {REGION_6_PROVINCES.map((prov) => {
                        const isSelected = poProvince.trim() === prov;
                        return (
                          <button
                            key={prov}
                            type="button"
                            onClick={() => setPoProvince(prov)}
                            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-700 font-semibold"
                                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-300 hover:text-sky-600"
                            }`}
                          >
                            {prov}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section 2: ช่องทางการติดต่อ */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <Phone size={13} className="text-sky-600" />
                    <span>ช่องทางการติดต่อ (Contact Info)</span>
                  </div>

                  <div>
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      เบอร์โทรศัพท์ / อีเมลติดต่อ
                    </label>
                    <div className="relative">
                      <Phone
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={poContactInfo}
                        onChange={(e) => setPoContactInfo(e.target.value)}
                        placeholder="เช่น 055-258-001 หรือ phitsanulok@thailandpost.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditLocalPoModalOpen(false);
                      setSelectedLocalPoForEdit(null);
                    }}
                    className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <Save size={16} strokeWidth={1.75} />
                    )}
                    <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 8: Edit Document Type (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {editDocTypeModalOpen && selectedDocTypeForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => {
              setEditDocTypeModalOpen(false);
              setSelectedDocTypeForEdit(null);
            }}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <FileEdit size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      แก้ไขประเภทบันทึกข้อความและคำสั่ง
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      ปรับปรุงชื่อประเภทเอกสาร (ชื่อเดิม:{" "}
                      {selectedDocTypeForEdit.name})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditDocTypeModalOpen(false);
                    setSelectedDocTypeForEdit(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Live Preview */}
              <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <FileText size={18} strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                      ตัวอย่างชื่อประเภทเอกสารหลังบันทึก
                    </span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                      {editDocTypeName.trim() || selectedDocTypeForEdit.name}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70 shrink-0">
                  {selectedDocTypeForEdit._count?.documents ?? 0} ฉบับ
                </span>
              </div>

              <form onSubmit={handleUpdateDocType} className="space-y-5">
                <div>
                  <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                    ชื่อประเภทบันทึกข้อความ{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FileText
                      size={16}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      required
                      value={editDocTypeName}
                      onChange={(e) => setEditDocTypeName(e.target.value)}
                      placeholder="เช่น บันทึกข้อความ, ประกาศ, ระเบียบ, คำสั่ง..."
                      className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                    />
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditDocTypeModalOpen(false);
                      setSelectedDocTypeForEdit(null);
                    }}
                    className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !editDocTypeName.trim()}
                    className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <Save size={16} strokeWidth={1.75} />
                    )}
                    <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 9: Edit System Category (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {editCategoryModalOpen && selectedCategoryForEdit && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => {
              setEditCategoryModalOpen(false);
              setSelectedCategoryForEdit(null);
            }}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <Layers size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      แก้ไขหมวดหมู่ระบบงานและคู่มือ
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      ปรับปรุงชื่อหมวดหมู่หรือส่วนงานที่รับผิดชอบ (
                      {selectedCategoryForEdit.name})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditCategoryModalOpen(false);
                    setSelectedCategoryForEdit(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Live Preview */}
              {(() => {
                const selectedDept = departments.find(
                  (d) => d.id === Number(editCategoryDeptId),
                );
                const previewCode =
                  selectedDept?.code ||
                  selectedCategoryForEdit.departments?.code ||
                  "ทั่วไป";
                const previewColor = departmentColors[previewCode] || {
                  color: "#0369a1",
                  bg: "#e0f2fe",
                  border: "#bae6fd",
                };
                return (
                  <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 border font-mono shadow-2xs"
                        style={{
                          backgroundColor: previewColor.bg,
                          borderColor: previewColor.border,
                          color: previewColor.color,
                        }}
                      >
                        {previewCode}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                          ตัวอย่างหมวดหมู่หลังบันทึก
                        </span>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {editCategoryName.trim() ||
                            selectedCategoryForEdit.name}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                      {selectedCategoryForEdit._count?.systems_manuals ?? 0}{" "}
                      ระบบ/คู่มือ
                    </span>
                  </div>
                );
              })()}

              <form onSubmit={handleUpdateCategory} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7">
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      ชื่อหมวดหมู่ระบบงานและคู่มือ{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Layers
                        size={16}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        required
                        value={editCategoryName}
                        onChange={(e) => setEditCategoryName(e.target.value)}
                        placeholder="เช่น ระบบงานพัสดุ POS, ระบบสารบรรณ..."
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      ส่วนงานที่รับผิดชอบ{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <CustomSelect
                      value={editCategoryDeptId}
                      onChange={(val) => setEditCategoryDeptId(Number(val))}
                      options={categoryDeptOptions}
                      size="md"
                      fullWidth
                      leadingIcon={<Building2 size={15} strokeWidth={1.75} />}
                      placeholder="เลือกส่วนงาน"
                    />
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditCategoryModalOpen(false);
                      setSelectedCategoryForEdit(null);
                    }}
                    className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={
                      loading || !editCategoryName.trim() || !editCategoryDeptId
                    }
                    className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <CircularProgress size={15} color="inherit" />
                    ) : (
                      <Save size={16} strokeWidth={1.75} />
                    )}
                    <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 10: Audit Log Detail Inspector (design.md v2.0 Large Modal) */}
      <AnimatePresence>
        {selectedLogForDetail && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setSelectedLogForDetail(null)}
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                    <History size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                        รายละเอียดบันทึกกิจกรรม
                      </h2>
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        Log #{selectedLogForDetail.id}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                      {selectedLogForDetail.created_at
                        ? new Date(
                            selectedLogForDetail.created_at,
                          ).toLocaleString("th-TH", {
                            dateStyle: "long",
                            timeStyle: "medium",
                          })
                        : "-"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLogForDetail(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง"
                >
                  <X size={20} strokeWidth={1.75} />
                </button>
              </div>

              {/* Structured Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    ผู้ดำเนินการ
                  </span>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                    {selectedLogForDetail.users?.full_name || "ระบบส่วนกลาง"}
                  </p>
                  {selectedLogForDetail.users?.username && (
                    <span className="font-mono text-xs text-slate-500">
                      @{selectedLogForDetail.users.username}
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    การกระทำ (Action)
                  </span>
                  <div className="mt-1.5">
                    {(() => {
                      const sev = getLogSeverity(selectedLogForDetail.action);
                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-2.5 py-1 rounded-full border ${
                            sev === "DANGER"
                              ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/60"
                              : sev === "SUCCESS"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60"
                                : sev === "WARNING"
                                  ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60"
                                  : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/60"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              sev === "DANGER"
                                ? "bg-rose-500"
                                : sev === "SUCCESS"
                                  ? "bg-emerald-500"
                                  : sev === "WARNING"
                                    ? "bg-amber-500"
                                    : "bg-sky-500"
                            }`}
                          />
                          <span>{selectedLogForDetail.action}</span>
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    ตารางข้อมูล / รหัสรายการ
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                      {selectedLogForDetail.table_name}
                    </span>
                    <span className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400">
                      {selectedLogForDetail.record_id
                        ? `#${selectedLogForDetail.record_id}`
                        : "-"}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    หมายเลข IP Address
                  </span>
                  <p className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                    {selectedLogForDetail.ip_address || "ไม่ระบุ"}
                  </p>
                </div>
              </div>

              {/* Pretty JSON Details Block */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  ข้อมูลรายละเอียดเพิ่มเติม (Payload Details)
                </span>
                {selectedLogForDetail.details ? (
                  <pre className="p-4 rounded-[12px] bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto max-h-64 leading-relaxed border border-slate-800">
                    {typeof selectedLogForDetail.details === "string"
                      ? selectedLogForDetail.details
                      : JSON.stringify(selectedLogForDetail.details, null, 2)}
                  </pre>
                ) : (
                  <div className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                    ไม่มีข้อมูลรายละเอียดเพิ่มเติมสำหรับเหตุการณ์นี้
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedLogForDetail(null)}
                  className="px-5 py-2.5 rounded-[10px] bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
