'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';
import { Prisma, user_role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { logAudit } from '@/lib/audit';
import { assertServerActionGuard } from '@/lib/action-guard';
import fs from 'fs/promises';
import path from 'path';
import {
  STORAGE_CATEGORIES,
  deleteStoredFileDirectly,
  deleteUnreferencedStoredFiles,
  getCategoryStorageDir,
  getLegacyPublicDir,
  isValidStoredFilename,
  parseStoredFileUrl,
} from '@/lib/storage';
import {
  type UploadPolicyMap,
  UPLOAD_POLICY_CATEGORIES,
  UPLOAD_POLICY_DESCRIPTORS,
  DEFAULT_UPLOAD_POLICIES,
  validateCategoryPolicyInput,
} from '@/lib/upload-policy';
import {
  getUploadPolicies,
  invalidateUploadPolicyCache,
} from '@/lib/upload-policy-server';

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== user_role.admin) {
    throw new Error('สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น');
  }
  return parseInt(session.user.id, 10);
}

export async function getUsersAdmin() {
  await checkAdmin();
  return prisma.users.findMany({
    orderBy: { id: 'asc' },
    select: {
      id: true,
      username: true,
      full_name: true,
      phone_number: true,
      role: true,
      department_id: true,
      local_po_id: true,
      theme_preference: true,
      is_active: true,
      created_at: true,
      departments: true,
      local_pos: true,
    },
  });
}

export interface CreateUserInput {
  username: string;
  password: string;
  full_name: string;
  phone_number?: string;
  role: user_role;
  department_id?: number;
  local_po_id?: number;
}

export async function createUserAdmin(input: CreateUserInput) {
  const adminId = await checkAdmin();

  if (!input.username || !input.password || !input.full_name) {
    throw new Error('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน');
  }

  const existing = await prisma.users.findUnique({
    where: { username: input.username },
  });

  if (existing) {
    throw new Error(`ชื่อผู้ใช้งาน "${input.username}" มีอยู่ในระบบแล้ว`);
  }

  // Validate affiliation strictly by role
  let deptId: number | null = null;
  let localPoId: number | null = null;

  if (input.role === 'department_user') {
    if (!input.department_id) {
      throw new Error('กรุณาเลือกสังกัดส่วนงานสำหรับผู้ใช้งานส่วนงาน');
    }
    deptId = input.department_id;
  } else if (input.role === 'local_po_user') {
    if (!input.local_po_id) {
      throw new Error('กรุณาเลือกที่ทำการไปรษณีย์ปลายทาง');
    }
    localPoId = input.local_po_id;
  }

  const password_hash = await bcrypt.hash(input.password, 10);

  const newUser = await prisma.users.create({
    data: {
      username: input.username,
      password_hash,
      full_name: input.full_name,
      phone_number: input.phone_number,
      role: input.role,
      department_id: deptId,
      local_po_id: localPoId,
      is_active: true,
    },
  });

  await logAudit({
    userId: adminId,
    action: 'CREATE_USER',
    tableName: 'users',
    recordId: newUser.id,
    details: { username: newUser.username, role: newUser.role },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function toggleUserStatusAdmin(userId: number, isActive: boolean) {
  const adminId = await checkAdmin();

  await prisma.users.update({
    where: { id: userId },
    data: { is_active: isActive },
  });

  await logAudit({
    userId: adminId,
    action: isActive ? 'ENABLE_USER' : 'DISABLE_USER',
    tableName: 'users',
    recordId: userId,
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function deleteUserAdmin(userId: number) {
  const adminId = await checkAdmin();

  if (userId === adminId) {
    throw new Error('ไม่สามารถลบบัญชีผู้ใช้งานของตนเองที่กำลังเข้าสู่ระบบอยู่ได้');
  }

  const targetUser = await prisma.users.findUnique({
    where: { id: userId },
    select: { id: true, username: true, full_name: true, role: true },
  });

  if (!targetUser) {
    throw new Error('ไม่พบข้อมูลผู้ใช้งานที่ต้องการลบ');
  }

  if (targetUser.username === 'admin') {
    throw new Error('ไม่สามารถลบบัญชีผู้ดูแลระบบหลัก (@admin) ได้');
  }

  await prisma.$transaction([
    prisma.documents.updateMany({
      where: { created_by: userId },
      data: { created_by: null },
    }),
    prisma.news.updateMany({
      where: { created_by: userId },
      data: { created_by: null },
    }),
    prisma.systems_manuals.updateMany({
      where: { created_by: userId },
      data: { created_by: null },
    }),
    prisma.document_acknowledgements.updateMany({
      where: { acknowledged_by: userId },
      data: { acknowledged_by: null },
    }),
    prisma.users.delete({
      where: { id: userId },
    }),
  ]);

  await logAudit({
    userId: adminId,
    action: 'DELETE_USER',
    tableName: 'users',
    recordId: userId,
    details: {
      username: targetUser.username,
      full_name: targetUser.full_name,
      role: targetUser.role,
    },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function createDepartmentAdmin(code: string, name: string) {
  const adminId = await checkAdmin();

  const dept = await prisma.departments.create({
    data: { code, name, is_active: true },
  });

  await logAudit({
    userId: adminId,
    action: 'CREATE_DEPARTMENT',
    tableName: 'departments',
    recordId: dept.id,
    details: { code, name },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function resetUserPasswordAdmin(userId: number, newPassword: string) {
  const adminId = await checkAdmin();

  if (!newPassword || newPassword.length < 6) {
    throw new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
  }

  const password_hash = await bcrypt.hash(newPassword, 10);
  await prisma.users.update({
    where: { id: userId },
    data: { password_hash },
  });

  await logAudit({
    userId: adminId,
    action: 'RESET_PASSWORD',
    tableName: 'users',
    recordId: userId,
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function updateUserAdmin(
  userId: number,
  data: {
    username?: string;
    password?: string;
    full_name: string;
    phone_number?: string;
    role: user_role;
    department_id?: number | null;
    local_po_id?: number | null;
  }
) {
  const adminId = await checkAdmin();

  const existingUser = await prisma.users.findUnique({
    where: { id: userId },
    select: { id: true, username: true, full_name: true },
  });

  if (!existingUser) {
    throw new Error('ไม่พบข้อมูลผู้ใช้งานที่ต้องการแก้ไข');
  }

  const trimmedFullName = data.full_name?.trim();
  if (!trimmedFullName) {
    throw new Error('กรุณากรอกชื่อ-นามสกุล');
  }

  // Validate username if provided
  let nextUsername = existingUser.username;
  if (data.username !== undefined) {
    const trimmedUsername = data.username.trim();
    if (!trimmedUsername) {
      throw new Error('กรุณากรอกชื่อผู้ใช้งาน (Username)');
    }
    if (/\s/.test(trimmedUsername)) {
      throw new Error('ชื่อผู้ใช้งาน (Username) ต้องไม่มีช่องว่าง');
    }
    if (trimmedUsername.length > 50) {
      throw new Error('ชื่อผู้ใช้งาน (Username) ต้องไม่เกิน 50 ตัวอักษร');
    }
    if (trimmedUsername !== existingUser.username) {
      const duplicate = await prisma.users.findUnique({
        where: { username: trimmedUsername },
        select: { id: true },
      });
      if (duplicate && duplicate.id !== userId) {
        throw new Error(`ชื่อผู้ใช้งาน "${trimmedUsername}" มีอยู่ในระบบแล้ว`);
      }
      nextUsername = trimmedUsername;
    }
  }

  // Validate and hash new password if provided
  let passwordHash: string | undefined;
  if (data.password !== undefined && data.password !== '') {
    if (data.password.length < 6) {
      throw new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    }
    passwordHash = await bcrypt.hash(data.password, 10);
  }

  // Validate affiliation strictly by role
  let deptId: number | null = null;
  let localPoId: number | null = null;

  if (data.role === 'department_user') {
    if (!data.department_id) {
      throw new Error('กรุณาเลือกสังกัดส่วนงานสำหรับผู้ใช้งานส่วนงาน');
    }
    deptId = data.department_id;
  } else if (data.role === 'local_po_user') {
    if (!data.local_po_id) {
      throw new Error('กรุณาเลือกที่ทำการไปรษณีย์ปลายทาง');
    }
    localPoId = data.local_po_id;
  }

  await prisma.users.update({
    where: { id: userId },
    data: {
      username: nextUsername,
      ...(passwordHash ? { password_hash: passwordHash } : {}),
      full_name: trimmedFullName,
      phone_number: data.phone_number?.trim() || null,
      role: data.role,
      department_id: deptId,
      local_po_id: localPoId,
    },
  });

  await logAudit({
    userId: adminId,
    action: 'UPDATE_USER',
    tableName: 'users',
    recordId: userId,
    details: {
      username: nextUsername,
      ...(nextUsername !== existingUser.username
        ? { previous_username: existingUser.username }
        : {}),
      full_name: trimmedFullName,
      phone_number: data.phone_number?.trim() || null,
      role: data.role,
      department_id: deptId,
      local_po_id: localPoId,
      password_changed: Boolean(passwordHash),
    },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function updateDepartmentAdmin(deptId: number, code: string, name: string) {
  const adminId = await checkAdmin();

  await prisma.departments.update({
    where: { id: deptId },
    data: { code, name },
  });

  await logAudit({
    userId: adminId,
    action: 'UPDATE_DEPARTMENT',
    tableName: 'departments',
    recordId: deptId,
    details: { code, name },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function deleteDepartmentAdmin(deptId: number) {
  const adminId = await checkAdmin();

  const target = await prisma.departments.findUnique({
    where: { id: deptId },
    select: { id: true, code: true, name: true },
  });

  if (!target) {
    throw new Error('ไม่พบข้อมูลส่วนงานที่ต้องการลบ');
  }

  await prisma.$transaction([
    prisma.documents.updateMany({
      where: { department_id: deptId },
      data: { department_id: null },
    }),
    prisma.news.updateMany({
      where: { department_id: deptId },
      data: { department_id: null },
    }),
    prisma.users.updateMany({
      where: { department_id: deptId },
      data: { department_id: null },
    }),
    prisma.system_categories.updateMany({
      where: { department_id: deptId },
      data: { department_id: null },
    }),
    prisma.departments.delete({
      where: { id: deptId },
    }),
  ]);

  await logAudit({
    userId: adminId,
    action: 'DELETE_DEPARTMENT',
    tableName: 'departments',
    recordId: deptId,
    details: { code: target.code, name: target.name },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function createDocTypeAdmin(name: string) {
  const adminId = await checkAdmin();

  const docType = await prisma.document_types.create({
    data: { name, is_active: true },
  });

  await logAudit({
    userId: adminId,
    action: 'CREATE_DOC_TYPE',
    tableName: 'document_types',
    recordId: docType.id,
    details: { name },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function updateDocTypeAdmin(id: number, name: string) {
  const adminId = await checkAdmin();

  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('กรุณาระบุชื่อประเภทบันทึกข้อความ');
  }

  await prisma.document_types.update({
    where: { id },
    data: { name: trimmed },
  });

  await logAudit({
    userId: adminId,
    action: 'UPDATE_DOC_TYPE',
    tableName: 'document_types',
    recordId: id,
    details: { name: trimmed },
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/documents');
  return { success: true };
}

export async function createSystemCategoryAdmin(name: string, departmentId: number) {
  const adminId = await checkAdmin();

  const category = await prisma.system_categories.create({
    data: { name, department_id: departmentId },
  });

  await logAudit({
    userId: adminId,
    action: 'CREATE_SYSTEM_CATEGORY',
    tableName: 'system_categories',
    recordId: category.id,
    details: { name, departmentId },
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/systems');
  return { success: true };
}

export async function updateSystemCategoryAdmin(
  id: number,
  name: string,
  departmentId: number,
) {
  const adminId = await checkAdmin();

  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('กรุณาระบุชื่อหมวดหมู่ระบบงาน');
  }

  await prisma.system_categories.update({
    where: { id },
    data: { name: trimmed, department_id: departmentId },
  });

  await logAudit({
    userId: adminId,
    action: 'UPDATE_SYSTEM_CATEGORY',
    tableName: 'system_categories',
    recordId: id,
    details: { name: trimmed, departmentId },
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/systems');
  return { success: true };
}

export async function deleteSystemCategoryAdmin(id: number) {
  const adminId = await checkAdmin();

  const category = await prisma.system_categories.findUnique({
    where: { id },
    include: { _count: { select: { systems_manuals: true } } },
  });

  if (!category) {
    throw new Error('ไม่พบหมวดหมู่ระบบงานนี้ในระบบ');
  }

  if (category._count.systems_manuals > 0) {
    throw new Error(
      `ไม่สามารถลบหมวดหมู่ "${category.name}" ได้ เนื่องจากมีระบบงานหรือคู่มืออ้างอิงอยู่ ${category._count.systems_manuals} รายการ`,
    );
  }

  await prisma.system_categories.delete({ where: { id } });

  await logAudit({
    userId: adminId,
    action: 'DELETE_SYSTEM_CATEGORY',
    tableName: 'system_categories',
    recordId: id,
    details: { name: category.name },
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/systems');
  return { success: true };
}

const ALLOWED_GENERIC_CONFIG_KEYS = new Set([
  'broadcast_enabled',
  'broadcast_message',
  'broadcast_type',
]);

export async function updateSystemConfigAdmin(key: string, value: string) {
  const adminId = await checkAdmin();
  await assertServerActionGuard({ bucket: 'server-action', userId: adminId });

  if (!ALLOWED_GENERIC_CONFIG_KEYS.has(key)) {
    throw new Error(
      'ไม่อนุญาตให้แก้ไขค่าตั้งค่านี้ผ่านฟังก์ชันทั่วไป กรุณาใช้หน้าตั้งค่าเฉพาะหมวด'
    );
  }

  const safeValue = String(value ?? '').slice(0, 1000);

  await prisma.system_configs.upsert({
    where: { config_key: key },
    update: { config_value: safeValue },
    create: { config_key: key, config_value: safeValue },
  });

  await logAudit({
    userId: adminId,
    action: 'UPDATE_CONFIG',
    tableName: 'system_configs',
    details: { key, value: safeValue },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

// -------------------------------------------------------------
// Upload Policy Management (Hardened Admin-Only Settings)
// -------------------------------------------------------------
export async function getUploadPoliciesAdmin(): Promise<UploadPolicyMap> {
  const adminId = await checkAdmin();
  await assertServerActionGuard({ bucket: 'server-action', userId: adminId });
  return getUploadPolicies();
}

export async function updateUploadPoliciesAdmin(
  input: UploadPolicyMap
): Promise<{ success: true; policies: UploadPolicyMap }> {
  const adminId = await checkAdmin();
  await assertServerActionGuard({ bucket: 'server-action', userId: adminId });

  if (!input || typeof input !== 'object') {
    throw new Error('ข้อมูลนโยบายอัปโหลดไม่ถูกต้อง');
  }

  const previousPolicies = await getUploadPolicies();
  const validated = {} as UploadPolicyMap;

  for (const category of UPLOAD_POLICY_CATEGORIES) {
    validated[category] = validateCategoryPolicyInput(category, input[category]);
  }

  await prisma.$transaction([
    ...UPLOAD_POLICY_CATEGORIES.map((category) => {
      const descriptor = UPLOAD_POLICY_DESCRIPTORS[category];
      const serialized = JSON.stringify(validated[category]);
      return prisma.system_configs.upsert({
        where: { config_key: descriptor.configKey },
        update: {
          config_value: serialized,
          description: `นโยบายอัปโหลดไฟล์หมวด${descriptor.title}`,
        },
        create: {
          config_key: descriptor.configKey,
          config_value: serialized,
          description: `นโยบายอัปโหลดไฟล์หมวด${descriptor.title}`,
        },
      });
    }),
    // Keep legacy document keys synchronized for backward compatibility
    prisma.system_configs.upsert({
      where: { config_key: 'max_file_size_mb' },
      update: {
        config_value: String(validated.documents.maxFileSizeMb),
        description: 'ขนาดไฟล์แนบเอกสารสูงสุดต่อไฟล์ (MB)',
      },
      create: {
        config_key: 'max_file_size_mb',
        config_value: String(validated.documents.maxFileSizeMb),
        description: 'ขนาดไฟล์แนบเอกสารสูงสุดต่อไฟล์ (MB)',
      },
    }),
    prisma.system_configs.upsert({
      where: { config_key: 'allowed_file_types' },
      update: {
        config_value: validated.documents.allowedExtensions.join(','),
        description: 'ประเภทไฟล์แนบเอกสารที่อนุญาต',
      },
      create: {
        config_key: 'allowed_file_types',
        config_value: validated.documents.allowedExtensions.join(','),
        description: 'ประเภทไฟล์แนบเอกสารที่อนุญาต',
      },
    }),
  ]);

  invalidateUploadPolicyCache();

  await logAudit({
    userId: adminId,
    action: 'UPDATE_UPLOAD_POLICY',
    tableName: 'system_configs',
    details: {
      before: previousPolicies,
      after: validated,
    } as unknown as Prisma.InputJsonValue,
  });

  revalidatePath('/', 'layout');
  revalidatePath('/admin', 'layout');
  revalidatePath('/documents', 'layout');
  revalidatePath('/news', 'layout');
  revalidatePath('/systems', 'layout');
  revalidatePath('/dashboard', 'layout');

  return { success: true, policies: validated };
}

export async function resetUploadPoliciesAdmin(): Promise<{
  success: true;
  policies: UploadPolicyMap;
}> {
  const adminId = await checkAdmin();
  await assertServerActionGuard({ bucket: 'server-action', userId: adminId });

  const previousPolicies = await getUploadPolicies();
  const defaults: UploadPolicyMap = {
    documents: {
      ...DEFAULT_UPLOAD_POLICIES.documents,
      allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.documents.allowedExtensions],
    },
    responses: {
      ...DEFAULT_UPLOAD_POLICIES.responses,
      allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.responses.allowedExtensions],
    },
    manuals: {
      ...DEFAULT_UPLOAD_POLICIES.manuals,
      allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.manuals.allowedExtensions],
    },
    news: {
      ...DEFAULT_UPLOAD_POLICIES.news,
      allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.news.allowedExtensions],
    },
    popups: {
      ...DEFAULT_UPLOAD_POLICIES.popups,
      allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.popups.allowedExtensions],
    },
  };

  await prisma.$transaction([
    ...UPLOAD_POLICY_CATEGORIES.map((category) => {
      const descriptor = UPLOAD_POLICY_DESCRIPTORS[category];
      const serialized = JSON.stringify(defaults[category]);
      return prisma.system_configs.upsert({
        where: { config_key: descriptor.configKey },
        update: {
          config_value: serialized,
          description: `นโยบายอัปโหลดไฟล์หมวด${descriptor.title}`,
        },
        create: {
          config_key: descriptor.configKey,
          config_value: serialized,
          description: `นโยบายอัปโหลดไฟล์หมวด${descriptor.title}`,
        },
      });
    }),
    prisma.system_configs.upsert({
      where: { config_key: 'max_file_size_mb' },
      update: {
        config_value: String(defaults.documents.maxFileSizeMb),
        description: 'ขนาดไฟล์แนบเอกสารสูงสุดต่อไฟล์ (MB)',
      },
      create: {
        config_key: 'max_file_size_mb',
        config_value: String(defaults.documents.maxFileSizeMb),
        description: 'ขนาดไฟล์แนบเอกสารสูงสุดต่อไฟล์ (MB)',
      },
    }),
    prisma.system_configs.upsert({
      where: { config_key: 'allowed_file_types' },
      update: {
        config_value: defaults.documents.allowedExtensions.join(','),
        description: 'ประเภทไฟล์แนบเอกสารที่อนุญาต',
      },
      create: {
        config_key: 'allowed_file_types',
        config_value: defaults.documents.allowedExtensions.join(','),
        description: 'ประเภทไฟล์แนบเอกสารที่อนุญาต',
      },
    }),
  ]);

  invalidateUploadPolicyCache();

  await logAudit({
    userId: adminId,
    action: 'RESET_UPLOAD_POLICY',
    tableName: 'system_configs',
    details: {
      before: previousPolicies,
      after: defaults,
    } as unknown as Prisma.InputJsonValue,
  });

  revalidatePath('/', 'layout');
  revalidatePath('/admin', 'layout');
  revalidatePath('/documents', 'layout');
  revalidatePath('/news', 'layout');
  revalidatePath('/systems', 'layout');
  revalidatePath('/dashboard', 'layout');

  return { success: true, policies: defaults };
}

// -------------------------------------------------------------
// Local Post Office (local_pos) Management (function.md 6.1)
// -------------------------------------------------------------
export interface CreateLocalPoInput {
  po_code: string;
  name: string;
  province?: string;
  postcode?: string;
  contact_info?: string;
}

export async function createLocalPoAdmin(input: CreateLocalPoInput) {
  const adminId = await checkAdmin();

  if (!input.po_code?.trim() || !input.name?.trim()) {
    throw new Error('กรุณาระบุรหัส ปณ. และชื่อที่ทำการไปรษณีย์');
  }

  const existing = await prisma.local_pos.findUnique({
    where: { po_code: input.po_code.trim() },
  });

  if (existing) {
    throw new Error(`รหัสไปรษณีย์ "${input.po_code}" มีอยู่ในระบบแล้ว`);
  }

  const newPo = await prisma.local_pos.create({
    data: {
      po_code: input.po_code.trim(),
      name: input.name.trim(),
      province: input.province?.trim() || null,
      postcode: input.postcode?.trim() || input.po_code.trim(),
      contact_info: input.contact_info?.trim() || null,
      is_active: true,
    },
  });

  await logAudit({
    userId: adminId,
    action: 'CREATE_LOCAL_PO',
    tableName: 'local_pos',
    recordId: newPo.id,
    details: { po_code: newPo.po_code, name: newPo.name, province: newPo.province },
  });

  revalidatePath('/admin', 'layout');
  return { success: true, id: newPo.id };
}

export interface UpdateLocalPoInput {
  id: number;
  po_code: string;
  name: string;
  province?: string;
  postcode?: string;
  contact_info?: string;
}

export async function updateLocalPoAdmin(input: UpdateLocalPoInput) {
  const adminId = await checkAdmin();

  await prisma.local_pos.update({
    where: { id: input.id },
    data: {
      po_code: input.po_code.trim(),
      name: input.name.trim(),
      province: input.province?.trim() || null,
      postcode: input.postcode?.trim() || input.po_code.trim(),
      contact_info: input.contact_info?.trim() || null,
    },
  });

  await logAudit({
    userId: adminId,
    action: 'UPDATE_LOCAL_PO',
    tableName: 'local_pos',
    recordId: input.id,
    details: { po_code: input.po_code, name: input.name, province: input.province },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function toggleLocalPoStatusAdmin(id: number, isActive: boolean) {
  const adminId = await checkAdmin();

  await prisma.local_pos.update({
    where: { id },
    data: { is_active: isActive },
  });

  await logAudit({
    userId: adminId,
    action: isActive ? 'ENABLE_LOCAL_PO' : 'DISABLE_LOCAL_PO',
    tableName: 'local_pos',
    recordId: id,
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function deleteLocalPoAdmin(id: number) {
  const adminId = await checkAdmin();

  const target = await prisma.local_pos.findUnique({
    where: { id },
    select: { id: true, po_code: true, name: true },
  });

  if (!target) {
    throw new Error('ไม่พบข้อมูลที่ทำการไปรษณีย์ที่ต้องการลบ');
  }

  await prisma.$transaction([
    prisma.users.updateMany({
      where: { local_po_id: id },
      data: { local_po_id: null },
    }),
    prisma.document_acknowledgements.deleteMany({
      where: { local_po_id: id },
    }),
    prisma.local_pos.delete({
      where: { id },
    }),
  ]);

  await logAudit({
    userId: adminId,
    action: 'DELETE_LOCAL_PO',
    tableName: 'local_pos',
    recordId: id,
    details: { po_code: target.po_code, name: target.name },
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function getAuditLogsAdmin(limit: number = 50, action?: string) {
  await checkAdmin();
  const safeLimit = Math.max(1, Math.min(500, Math.floor(Number(limit)) || 50));
  return prisma.audit_logs.findMany({
    where: action && action !== 'ALL' ? { action } : undefined,
    take: safeLimit,
    orderBy: { created_at: 'desc' },
    include: {
      users: {
        select: {
          id: true,
          username: true,
          full_name: true,
        },
      },
    },
  });
}

// -------------------------------------------------------------
// Document Types Control (function.md 6.3)
// -------------------------------------------------------------
export async function toggleDocTypeStatusAdmin(id: number, isActive: boolean) {
  const adminId = await checkAdmin();

  await prisma.document_types.update({
    where: { id },
    data: { is_active: isActive },
  });

  await logAudit({
    userId: adminId,
    action: isActive ? 'ENABLE_DOC_TYPE' : 'DISABLE_DOC_TYPE',
    tableName: 'document_types',
    recordId: id,
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function deleteDocTypeAdmin(id: number) {
  const adminId = await checkAdmin();

  // Check if any documents use this type
  const count = await prisma.documents.count({
    where: { doc_type_id: id },
  });

  if (count > 0) {
    throw new Error(`ไม่สามารถลบประเภทเอกสารนี้ได้ เนื่องจากมีเอกสารในระบบใช้งานอยู่ ${count} ฉบับ (แนะนำให้เลือก 'ระงับการใช้งาน' แทน)`);
  }

  await prisma.document_types.delete({
    where: { id },
  });

  await logAudit({
    userId: adminId,
    action: 'DELETE_DOC_TYPE',
    tableName: 'document_types',
    recordId: id,
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

// -------------------------------------------------------------
// Data Lifecycle & Trash Maintenance (function.md 6.2)
// -------------------------------------------------------------
export async function restoreNewsAdmin(id: number) {
  const adminId = await checkAdmin();

  await prisma.news.update({
    where: { id },
    data: { deleted_at: null },
  });

  await logAudit({
    userId: adminId,
    action: 'RESTORE_NEWS',
    tableName: 'news',
    recordId: id,
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/news');
  return { success: true };
}

export async function hardDeleteNewsAdmin(id: number) {
  const adminId = await checkAdmin();

  const newsItem = await prisma.news.findUnique({
    where: { id },
    include: { news_images: true },
  });

  if (!newsItem) {
    throw new Error('ไม่พบข้อมูลข่าวสารที่ต้องการลบ');
  }

  const urlsToDelete = [
    newsItem.cover_image_url,
    ...newsItem.news_images.map((img) => img.image_url),
  ];

  // Delete DB record first (news_images cascades), then delete unreferenced files
  await prisma.news.delete({
    where: { id },
  });

  const cleanupResult = await deleteUnreferencedStoredFiles(urlsToDelete);

  await logAudit({
    userId: adminId,
    action: 'HARD_DELETE_NEWS',
    tableName: 'news',
    recordId: id,
    details: {
      title: newsItem.title,
      deleted_files_count: cleanupResult.deletedCount,
    },
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/news');
  return { success: true };
}

export async function bulkRestoreDocumentsAdmin(ids: number[]) {
  const adminId = await checkAdmin();

  const validIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id > 0))
  );
  if (validIds.length === 0) {
    throw new Error('กรุณาเลือกเอกสารอย่างน้อย 1 รายการ');
  }

  const targetDocs = await prisma.documents.findMany({
    where: {
      id: { in: validIds },
      deleted_at: { not: null },
    },
    select: { id: true },
  });

  if (targetDocs.length === 0) {
    throw new Error('ไม่พบเอกสารในถังขยะที่ต้องการกู้คืน');
  }

  const targetIds = targetDocs.map((doc) => doc.id);

  await prisma.documents.updateMany({
    where: { id: { in: targetIds } },
    data: {
      deleted_at: null,
      updated_at: new Date(),
    },
  });

  await logAudit({
    userId: adminId,
    action: 'BULK_RESTORE_DOCUMENTS',
    tableName: 'documents',
    details: {
      count: targetIds.length,
      document_ids: targetIds,
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/admin', 'layout');
  return { success: true, count: targetIds.length };
}

export async function bulkHardDeleteDocumentsAdmin(ids: number[]) {
  const adminId = await checkAdmin();

  const validIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id > 0))
  );
  if (validIds.length === 0) {
    throw new Error('กรุณาเลือกเอกสารอย่างน้อย 1 รายการ');
  }

  const targetDocs = await prisma.documents.findMany({
    where: {
      id: { in: validIds },
      deleted_at: { not: null },
    },
    include: {
      document_files: true,
      document_acknowledgements: { select: { response_file_url: true } },
    },
  });

  if (targetDocs.length === 0) {
    throw new Error('ไม่พบเอกสารในถังขยะที่ต้องการลบ');
  }

  const targetIds = targetDocs.map((doc) => doc.id);
  const urlsToDelete: Array<string | null | undefined> = [];
  for (const doc of targetDocs) {
    for (const file of doc.document_files) {
      urlsToDelete.push(file.file_url);
    }
    for (const ack of doc.document_acknowledgements) {
      if (ack.response_file_url) {
        urlsToDelete.push(ack.response_file_url);
      }
    }
  }

  const deleteResult = await prisma.documents.deleteMany({
    where: {
      id: { in: targetIds },
      deleted_at: { not: null },
    },
  });

  const cleanupResult = await deleteUnreferencedStoredFiles(urlsToDelete);

  await logAudit({
    userId: adminId,
    action: 'BULK_HARD_DELETE_DOCUMENTS',
    tableName: 'documents',
    details: {
      count: deleteResult.count,
      document_ids: targetIds,
      deleted_files_count: cleanupResult.deletedCount,
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/admin', 'layout');
  return {
    success: true,
    count: deleteResult.count,
    deletedFilesCount: cleanupResult.deletedCount,
  };
}

export async function bulkRestoreNewsAdmin(ids: number[]) {
  const adminId = await checkAdmin();

  const validIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id > 0))
  );
  if (validIds.length === 0) {
    throw new Error('กรุณาเลือกข่าวสารอย่างน้อย 1 รายการ');
  }

  const targetNews = await prisma.news.findMany({
    where: {
      id: { in: validIds },
      deleted_at: { not: null },
    },
    select: { id: true },
  });

  if (targetNews.length === 0) {
    throw new Error('ไม่พบข่าวสารในถังขยะที่ต้องการกู้คืน');
  }

  const targetIds = targetNews.map((item) => item.id);

  await prisma.news.updateMany({
    where: { id: { in: targetIds } },
    data: { deleted_at: null },
  });

  await logAudit({
    userId: adminId,
    action: 'BULK_RESTORE_NEWS',
    tableName: 'news',
    details: {
      count: targetIds.length,
      news_ids: targetIds,
    },
  });

  revalidatePath('/');
  revalidatePath('/news');
  revalidatePath('/admin', 'layout');
  return { success: true, count: targetIds.length };
}

export async function bulkHardDeleteNewsAdmin(ids: number[]) {
  const adminId = await checkAdmin();

  const validIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id > 0))
  );
  if (validIds.length === 0) {
    throw new Error('กรุณาเลือกข่าวสารอย่างน้อย 1 รายการ');
  }

  const targetNews = await prisma.news.findMany({
    where: {
      id: { in: validIds },
      deleted_at: { not: null },
    },
    include: { news_images: true },
  });

  if (targetNews.length === 0) {
    throw new Error('ไม่พบข่าวสารในถังขยะที่ต้องการลบ');
  }

  const targetIds = targetNews.map((item) => item.id);
  const urlsToDelete: Array<string | null | undefined> = [];
  for (const item of targetNews) {
    urlsToDelete.push(item.cover_image_url);
    for (const img of item.news_images) {
      urlsToDelete.push(img.image_url);
    }
  }

  const deleteResult = await prisma.news.deleteMany({
    where: {
      id: { in: targetIds },
      deleted_at: { not: null },
    },
  });

  const cleanupResult = await deleteUnreferencedStoredFiles(urlsToDelete);

  await logAudit({
    userId: adminId,
    action: 'BULK_HARD_DELETE_NEWS',
    tableName: 'news',
    details: {
      count: deleteResult.count,
      news_ids: targetIds,
      deleted_files_count: cleanupResult.deletedCount,
    },
  });

  revalidatePath('/');
  revalidatePath('/news');
  revalidatePath('/admin', 'layout');
  return {
    success: true,
    count: deleteResult.count,
    deletedFilesCount: cleanupResult.deletedCount,
  };
}

export async function emptyTrashAdmin() {
  const adminId = await checkAdmin();

  // 1. Get all soft-deleted documents and news (including all gallery images)
  const [deletedDocs, deletedNews] = await Promise.all([
    prisma.documents.findMany({
      where: { deleted_at: { not: null } },
      include: {
        document_files: true,
        document_acknowledgements: { select: { response_file_url: true } },
      },
    }),
    prisma.news.findMany({
      where: { deleted_at: { not: null } },
      include: { news_images: true },
    }),
  ]);

  const urlsToDelete: Array<string | null | undefined> = [];
  for (const doc of deletedDocs) {
    for (const f of doc.document_files) {
      urlsToDelete.push(f.file_url);
    }
    for (const ack of doc.document_acknowledgements) {
      if (ack.response_file_url) {
        urlsToDelete.push(ack.response_file_url);
      }
    }
  }
  for (const n of deletedNews) {
    urlsToDelete.push(n.cover_image_url);
    for (const img of n.news_images) {
      urlsToDelete.push(img.image_url);
    }
  }

  // 2. Delete soft-deleted DB records first
  const [docDeleteResult, newsDeleteResult] = await prisma.$transaction([
    prisma.documents.deleteMany({
      where: { deleted_at: { not: null } },
    }),
    prisma.news.deleteMany({
      where: { deleted_at: { not: null } },
    }),
  ]);

  // 3. Clean up all unreferenced physical files from private storage (and legacy public/uploads)
  const cleanupResult = await deleteUnreferencedStoredFiles(urlsToDelete);

  await logAudit({
    userId: adminId,
    action: 'EMPTY_TRASH',
    tableName: 'system',
    details: {
      deletedDocumentsCount: docDeleteResult.count,
      deletedNewsCount: newsDeleteResult.count,
      deletedFilesCount: cleanupResult.deletedCount,
    },
  });

  revalidatePath('/admin', 'layout');
  revalidatePath('/documents');
  revalidatePath('/news');
  return {
    success: true,
    deletedDocsCount: docDeleteResult.count,
    deletedNewsCount: newsDeleteResult.count,
  };
}

// -------------------------------------------------------------
// Storage Maintenance: Orphan File Cleaner (function.md 6.2)
// -------------------------------------------------------------
export async function scanOrphanFilesAdmin() {
  await checkAdmin();

  // Query all active and soft-deleted file URLs across all tables
  const [
    dbDocFiles,
    dbResponseFiles,
    dbNewsCovers,
    dbNewsImages,
    dbManuals,
    dbPopupImages,
    dbExecutiveImages,
  ] = await Promise.all([
    prisma.document_files.findMany({ select: { file_url: true } }),
    prisma.document_acknowledgements.findMany({
      where: { response_file_url: { not: null } },
      select: { response_file_url: true },
    }),
    prisma.news.findMany({
      where: { cover_image_url: { not: null } },
      select: { cover_image_url: true },
    }),
    prisma.news_images.findMany({ select: { image_url: true } }),
    prisma.systems_manuals.findMany({
      where: { manual_file_url: { not: null } },
      select: { manual_file_url: true },
    }),
    prisma.welcome_popup_images.findMany({ select: { image_url: true } }),
    prisma.executives.findMany({
      where: { image_url: { not: null } },
      select: { image_url: true },
    }),
  ]);

  const referencedKeys = new Set<string>();
  const addRef = (url: string | null | undefined) => {
    const parsed = parseStoredFileUrl(url);
    if (parsed) {
      referencedKeys.add(`${parsed.category}:${parsed.filename.normalize('NFC')}`);
    }
  };

  for (const f of dbDocFiles) addRef(f.file_url);
  for (const r of dbResponseFiles) addRef(r.response_file_url);
  for (const n of dbNewsCovers) addRef(n.cover_image_url);
  for (const img of dbNewsImages) addRef(img.image_url);
  for (const m of dbManuals) addRef(m.manual_file_url);
  for (const p of dbPopupImages) addRef(p.image_url);
  for (const e of dbExecutiveImages) addRef(e.image_url);

  const orphanFiles: { name: string; sizeKb: number; path: string }[] = [];
  const seenKeys = new Set<string>();
  let totalSizeKb = 0;

  for (const category of STORAGE_CATEGORIES) {
    const dirsToScan = [
      { dir: getCategoryStorageDir(category), prefix: `/api/files/${category}` },
      { dir: getLegacyPublicDir(category), prefix: `/uploads/${category}` },
    ];

    for (const { dir, prefix } of dirsToScan) {
      let diskFiles: string[] = [];
      try {
        diskFiles = await fs.readdir(dir);
      } catch {
        continue;
      }

      for (const filename of diskFiles) {
        // Skip dotfiles like .gitkeep or hidden metadata files
        if (!isValidStoredFilename(filename)) continue;

        const key = `${category}:${filename.normalize('NFC')}`;
        if (referencedKeys.has(key) || seenKeys.has(`${prefix}:${key}`)) continue;

        try {
          const filePath = path.join(dir, filename);
          const stats = await fs.stat(filePath);
          if (stats.isFile()) {
            const sizeKb = Math.round(stats.size / 1024);
            totalSizeKb += sizeKb;
            seenKeys.add(`${prefix}:${key}`);
            orphanFiles.push({
              name: `${category}/${filename}`,
              sizeKb,
              path: `${prefix}/${filename}`,
            });
          }
        } catch {}
      }
    }
  }

  return {
    orphanFiles,
    totalSizeKb,
  };
}

export async function cleanOrphanFilesAdmin() {
  const adminId = await checkAdmin();

  const scan = await scanOrphanFilesAdmin();
  let cleanedCount = 0;
  let freedKb = 0;

  for (const f of scan.orphanFiles) {
    try {
      const deleted = await deleteStoredFileDirectly(f.path);
      if (deleted) {
        cleanedCount++;
        freedKb += f.sizeKb;
      }
    } catch {}
  }

  await logAudit({
    userId: adminId,
    action: 'CLEAN_ORPHAN_FILES',
    tableName: 'storage',
    details: { cleanedCount, freedKb },
  });

  return { success: true, cleanedCount, freedKb };
}

// -------------------------------------------------------------
// Acknowledgement Export Data (function.md 6.4)
// -------------------------------------------------------------
export async function getAcknowledgementExportDataAdmin() {
  const adminId = await checkAdmin();
  await assertServerActionGuard({ bucket: 'export', userId: adminId });

  const documents = await prisma.documents.findMany({
    where: { deleted_at: null },
    orderBy: { created_at: 'desc' },
    include: {
      departments: true,
      document_types: true,
      users: { select: { full_name: true } },
      document_acknowledgements: {
        include: {
          local_pos: true,
          users: { select: { full_name: true } },
        },
      },
    },
  });

  return documents.map((doc) => {
    const total = doc.document_acknowledgements.length;
    const acked = doc.document_acknowledgements.filter((a) => a.is_acknowledged);
    const pending = doc.document_acknowledgements.filter((a) => !a.is_acknowledged);
    const percentage = total > 0 ? Math.round((acked.length / total) * 100) : 100;

    return {
      id: doc.id,
      doc_no: doc.doc_no || '-',
      title: doc.title,
      doc_date: doc.doc_date ? new Date(doc.doc_date).toLocaleDateString('th-TH') : '-',
      due_date: doc.due_date
        ? new Date(doc.due_date).toLocaleDateString('th-TH', { timeZone: 'UTC' })
        : '-',
      department: doc.departments ? `${doc.departments.code} (${doc.departments.name})` : '-',
      doc_type: doc.document_types?.name || '-',
      creator: doc.users?.full_name || '-',
      priority: doc.priority,
      response_type:
        doc.response_type === 'acknowledge_only'
          ? 'โปรดทราบ'
          : doc.response_type === 'file_response'
            ? 'ส่งไฟล์ตอบกลับ'
            : 'ไม่ระบุ',
      target_count: total,
      ack_count: acked.length,
      pending_count: pending.length,
      percentage: `${percentage}%`,
      acknowledged_pos: acked.map((a) => a.local_pos?.name || `ปณ.${a.local_po_id}`).join(', '),
      pending_pos: pending.map((a) => a.local_pos?.name || `ปณ.${a.local_po_id}`).join(', '),
    };
  });
}
