"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  useLegacyTable,
  getCoreRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table";
import {
  Users,
  Building2,
  Mail,
  ShieldCheck,
  Shield,
  Search,
  PlusCircle,
  CheckCircle2,
  Ban,
  FileEdit,
  Key,
  Check,
  Trash2,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import LocalPoBadge from "@/components/shared/LocalPoBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { toggleUserStatusAdmin, deleteUserAdmin } from "@/actions/admin";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
} from "@/lib/sweetalert";
import AdminSectionHeader from "../AdminSectionHeader";
import { Department, LocalPo, UserItem } from "../types";
import { getErrorMessage } from "../constants";
import UserFormModal from "./UserFormModal";
import ResetPasswordModal from "./ResetPasswordModal";

const USER_ROLE_FILTER_OPTIONS: SelectOption[] = [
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
    icon: <Mail size={13} className="text-emerald-600 dark:text-emerald-400" />,
    badge: (
      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
        ปณ. ปลายทาง
      </span>
    ),
  },
];

interface UsersSectionProps {
  initialUsers: UserItem[];
  departments: Department[];
  localPos: LocalPo[];
}

export default function UsersSection({
  initialUsers,
  departments,
  localPos,
}: UsersSectionProps) {
  const router = useRouter();

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("ALL");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editUserModalOpen, setEditUserModalOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] =
    useState<UserItem | null>(null);
  const [resetPasswordModalOpen, setResetPasswordModalOpen] = useState(false);
  const [selectedUserForReset, setSelectedUserForReset] =
    useState<UserItem | null>(null);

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

  const handleOpenEditUser = useCallback((u: UserItem) => {
    setSelectedUserForEdit(u);
    setEditUserModalOpen(true);
  }, []);

  const handleOpenResetPassword = useCallback((user: UserItem) => {
    setSelectedUserForReset(user);
    setResetPasswordModalOpen(true);
  }, []);

  const handleToggleStatus = useCallback(
    async (userId: number, currentStatus: boolean, name: string) => {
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
      } catch (err: unknown) {
        await sweetAlertError(
          "เกิดข้อผิดพลาด",
          getErrorMessage(err, "เกิดข้อผิดพลาดในการเปลี่ยนสถานะ"),
        );
      }
    },
    [router],
  );

  const handleDeleteUser = useCallback(
    async (userId: number, targetUsername: string, targetFullName: string) => {
      const confirmed = await sweetAlertConfirm({
        title: "ยืนยันการลบผู้ใช้งาน?",
        text: `คุณต้องการลบบัญชีผู้ใช้ "@${targetUsername}" (${targetFullName}) ออกจากระบบหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        confirmButtonText: "ลบบัญชีผู้ใช้",
        cancelButtonText: "ยกเลิก",
        isDanger: true,
        icon: "warning",
      });

      if (!confirmed) return;

      try {
        await deleteUserAdmin(userId);
        await sweetAlertSuccess(
          "ลบผู้ใช้งานสำเร็จ",
          `ลบบัญชีผู้ใช้ "@${targetUsername}" ออกจากระบบเรียบร้อยแล้ว`,
        );
        router.refresh();
      } catch (err: unknown) {
        await sweetAlertError(
          "เกิดข้อผิดพลาด",
          getErrorMessage(err, "ไม่สามารถลบผู้ใช้งานได้"),
        );
      }
    },
    [router],
  );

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
    [
      handleOpenEditUser,
      handleOpenResetPassword,
      handleToggleStatus,
      handleDeleteUser,
    ],
  );

  const usersTable = useLegacyTable({
    data: filteredUsers,
    columns: userColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <>
      <AdminSectionHeader
        title="ผู้ใช้งานและสิทธิ์"
        subtitle="จัดการบัญชีผู้ใช้งาน กำหนดระดับสิทธิ์การเข้าถึง สังกัด และการรีเซ็ตรหัสผ่าน ปข.6"
        badge={`${initialUsers.length} บัญชี`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60"
        icon={<Users size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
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
      </AdminSectionHeader>

      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0 lg:max-w-2xl">
            <div className="relative flex-1 min-w-0">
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
              options={USER_ROLE_FILTER_OPTIONS}
              size="sm"
              className="w-full sm:w-52 md:w-56 shrink-0"
              leadingIcon={<Shield size={13} strokeWidth={1.75} />}
            />
          </div>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer shrink-0 self-start md:self-auto"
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

      {/* Create User Modal */}
      <UserFormModal
        mode="create"
        open={createModalOpen}
        departments={departments}
        localPos={localPos}
        onClose={() => setCreateModalOpen(false)}
      />

      {/* Edit User Modal */}
      <UserFormModal
        mode="edit"
        open={editUserModalOpen}
        user={selectedUserForEdit}
        departments={departments}
        localPos={localPos}
        onClose={() => {
          setEditUserModalOpen(false);
          setSelectedUserForEdit(null);
        }}
      />

      {/* Reset Password Modal */}
      <ResetPasswordModal
        open={resetPasswordModalOpen}
        user={selectedUserForReset}
        onClose={() => setResetPasswordModalOpen(false)}
      />
    </>
  );
}

