"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@/components/ui/Spinner";
import { user_role } from "@prisma/client";
import {
  Building2,
  Mail,
  ShieldCheck,
  PlusCircle,
  FileEdit,
  X,
  KeyRound,
  AtSign,
  Sparkles,
  Lock,
  Eye,
  EyeOff,
  UserCheck,
  User,
  Phone,
  Info,
} from "lucide-react";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import { createUserAdmin, updateUserAdmin } from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { Department, LocalPo, UserItem } from "../types";
import { formatProvinceLabel, getErrorMessage } from "../constants";

const ROLE_OPTIONS: SelectOption[] = [
  {
    value: "department_user",
    label: "เจ้าหน้าที่ส่วนงาน (Department User)",
    subLabel: "จัดการเอกสารและระบบงานประจำส่วนงาน",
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
    subLabel: "กดรับทราบ ส่งไฟล์ตอบกลับเอกสาร และเปิดอ่านคู่มือ",
    dotColor: "#10b981",
    icon: <Mail size={14} className="text-emerald-600 dark:text-emerald-400" />,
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

interface UserFormModalProps {
  mode: "create" | "edit";
  open: boolean;
  user?: UserItem | null;
  departments: Department[];
  localPos: LocalPo[];
  onClose: () => void;
}

interface UserFormDialogBodyProps {
  mode: "create" | "edit";
  user?: UserItem | null;
  departments: Department[];
  localPos: LocalPo[];
  onClose: () => void;
}

function UserFormDialogBody({
  mode,
  user,
  departments,
  localPos,
  onClose,
}: UserFormDialogBodyProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState(isEdit && user ? user.username : "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState(
    isEdit && user ? user.full_name : "",
  );
  const [phoneNumber, setPhoneNumber] = useState(
    isEdit && user ? user.phone_number || "" : "",
  );
  const [role, setRole] = useState<user_role>(
    isEdit && user ? user.role || "department_user" : "department_user",
  );
  const [deptId, setDeptId] = useState<number | "">(
    isEdit && user
      ? user.departments?.id || user.department_id || departments[0]?.id || ""
      : departments[0]?.id || "",
  );
  const [localPoId, setLocalPoId] = useState<number | "">(
    isEdit && user
      ? user.local_pos?.id || user.local_po_id || localPos[0]?.id || ""
      : localPos[0]?.id || "",
  );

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

  const handleGeneratePassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const newPass = `Thp6@${randomDigits}`;
    setPassword(newPass);
    setShowPassword(true);
    sweetAlertToast(
      "info",
      isEdit
        ? `สร้างรหัสผ่านใหม่: ${newPass}`
        : `สร้างรหัสผ่านเริ่มต้น: ${newPass}`,
    );
  };

  const handleRoleChange = (val: string | number) => {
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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedUsername = username.trim();
    const trimmedFullName = fullName.trim();
    const trimmedPassword = password.trim();

    if (!trimmedUsername || !trimmedFullName) {
      await sweetAlertError(
        "ข้อมูลไม่ครบถ้วน",
        "กรุณากรอกชื่อผู้ใช้งาน (Username) และชื่อ-นามสกุลให้ครบถ้วน",
      );
      return;
    }

    if (/\s/.test(trimmedUsername)) {
      await sweetAlertError(
        "ชื่อผู้ใช้งานไม่ถูกต้อง",
        "ชื่อผู้ใช้งาน (Username) ต้องไม่มีช่องว่าง",
      );
      return;
    }

    if (isEdit) {
      if (!user) return;
      if (trimmedPassword && trimmedPassword.length < 6) {
        await sweetAlertError(
          "รหัสผ่านสั้นเกินไป",
          "รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร",
        );
        return;
      }
    } else {
      if (!trimmedPassword || trimmedPassword.length < 6) {
        await sweetAlertError(
          "รหัสผ่านไม่ถูกต้อง",
          "กรุณากรอกรหัสผ่านอย่างน้อย 6 ตัวอักษร",
        );
        return;
      }
    }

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
      if (isEdit && user) {
        await updateUserAdmin(user.id, {
          username: trimmedUsername,
          password: trimmedPassword || undefined,
          full_name: trimmedFullName,
          phone_number: phoneNumber.trim() || undefined,
          role,
          department_id:
            role === "department_user" && deptId ? Number(deptId) : null,
          local_po_id:
            role === "local_po_user" && localPoId ? Number(localPoId) : null,
        });
        onClose();
        await sweetAlertSuccess("สำเร็จ", "แก้ไขข้อมูลผู้ใช้งานเรียบร้อยแล้ว");
        router.refresh();
      } else {
        await createUserAdmin({
          username: trimmedUsername,
          password: trimmedPassword,
          full_name: trimmedFullName,
          phone_number: phoneNumber.trim() || undefined,
          role,
          department_id:
            role === "department_user" && deptId ? Number(deptId) : undefined,
          local_po_id:
            role === "local_po_user" && localPoId
              ? Number(localPoId)
              : undefined,
        });
        onClose();
        await sweetAlertSuccess(
          "สำเร็จ",
          "สร้างบัญชีผู้ใช้งานใหม่เรียบร้อยแล้ว",
        );
        router.refresh();
      }
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(
          err,
          isEdit
            ? "ไม่สามารถแก้ไขข้อมูลได้"
            : "เกิดข้อผิดพลาดในการสร้างผู้ใช้งาน",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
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
            {isEdit ? (
              <FileEdit size={20} strokeWidth={1.75} />
            ) : (
              <PlusCircle size={20} strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
              {isEdit ? "แก้ไขข้อมูลผู้ใช้งาน" : "เพิ่มผู้ใช้งานใหม่"}
            </h2>
            {isEdit && user ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                บัญชี:{" "}
                <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                  @{user.username}
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                สร้างบัญชีผู้ใช้และกำหนดระดับสิทธิ์สำหรับเจ้าหน้าที่ ปข.6
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="ปิดหน้าต่าง"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Credentials section (Create & Edit modes) */}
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
                  maxLength={50}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="เช่น user_rp, user_tk"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all placeholder:font-sans placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Password (required in create, optional in edit) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isEdit ? (
                    <>
                      รหัสผ่านใหม่{" "}
                      <span className="font-normal text-slate-400">
                        (ไม่บังคับ)
                      </span>
                    </>
                  ) : (
                    <>
                      รหัสผ่านเริ่มต้น <span className="text-rose-500">*</span>
                    </>
                  )}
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
                  required={!isEdit}
                  minLength={isEdit && !password ? undefined : 6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isEdit
                      ? "เว้นว่างหากไม่เปลี่ยน (อย่างน้อย 6 ตัวอักษร)"
                      : "อย่างน้อย 6 ตัวอักษร"
                  }
                  className="w-full pl-9 pr-9 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-mono placeholder:font-sans placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                  tabIndex={-1}
                  title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Info */}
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

        {/* Role & Scope */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <ShieldCheck size={12} className="text-sky-500" />
            <span>สิทธิ์การเข้าถึงและหน่วยงานสังกัด (Role & Scope)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
            {/* Role Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ระดับสิทธิ์ (Role) <span className="text-rose-500">*</span>
              </label>
              <CustomSelect
                value={role}
                onChange={handleRoleChange}
                options={ROLE_OPTIONS}
                fullWidth
                size="md"
              />
            </div>

            {/* Department or Local PO or Admin notice */}
            <div>
              {role === "department_user" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    สังกัดส่วนงาน <span className="text-rose-500">*</span>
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
                      บริหารจัดการทุกข้อมูลใน ปข.6 โดยไม่ต้องเลือกสังกัดเฉพาะ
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
              {isEdit
                ? "เว้นว่างช่องรหัสผ่านหากไม่ต้องการเปลี่ยนรหัสผ่านเดิม"
                : "เจ้าหน้าที่สามารถเปลี่ยนรหัสผ่านได้หลังเข้าสู่ระบบครั้งแรก"}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {loading && <CircularProgress size={12} color="inherit" />}
              <span>
                {loading
                  ? isEdit
                    ? "กำลังบันทึก..."
                    : "กำลังสร้าง..."
                  : isEdit
                    ? "บันทึกการแก้ไข"
                    : "สร้างผู้ใช้งาน"}
              </span>
            </button>
          </div>
        </div>
      </form>
    </motion.div>
  );
}

export default function UserFormModal({
  mode,
  open,
  user,
  departments,
  localPos,
  onClose,
}: UserFormModalProps) {
  const isVisible = open && (mode === "create" || Boolean(user));

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <UserFormDialogBody
            key={mode === "edit" ? `edit-${user?.id}` : "create"}
            mode={mode}
            user={user}
            departments={departments}
            localPos={localPos}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
