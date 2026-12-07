"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions, getCachedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { assertServerActionGuard } from "@/lib/action-guard";
import { user_role, Prisma } from "@prisma/client";

export interface OfficeContactItem {
  id: number;
  office_name: string;
  postal_code: string;
  position_name: string;
  phone_number: string;
  created_at: Date | string | null;
  updated_at: Date | string | null;
}

export interface ContactFormData {
  office_name: string;
  postal_code: string;
  position_name: string;
  phone_number: string;
}

/**
 * Get all office contacts with optional search and postal code filter.
 * Used by both Landing Page phone directory modal and Backoffice contacts page.
 */
export async function getOfficeContacts(
  search?: string,
  postalCode?: string,
): Promise<OfficeContactItem[]> {
  try {
    const session = await getCachedSession().catch(() => null);
    await assertServerActionGuard({
      bucket: "public-read",
      userId: session?.user?.id,
    });

    const whereClause: Prisma.office_contactsWhereInput = {};

    if (postalCode && postalCode !== "all") {
      whereClause.postal_code = postalCode.trim().slice(0, 10);
    }

    if (search && search.trim() !== "") {
      const q = search.trim().slice(0, 100);
      whereClause.OR = [
        { office_name: { contains: q, mode: "insensitive" } },
        { position_name: { contains: q, mode: "insensitive" } },
        { phone_number: { contains: q, mode: "insensitive" } },
        { postal_code: { contains: q, mode: "insensitive" } },
      ];
    }

    return await prisma.office_contacts.findMany({
      where: whereClause,
      take: 500,
      select: {
        id: true,
        office_name: true,
        postal_code: true,
        position_name: true,
        phone_number: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: [
        { postal_code: "asc" },
        { office_name: "asc" },
        { id: "asc" },
      ],
    });
  } catch (error) {
    console.error("Failed to get office contacts:", error);
    return [];
  }
}

/**
 * Create a new office contact.
 * Restricted to administrators only.
 */
export async function createOfficeContact(data: ContactFormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, message: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
    }

    if (session.user.role !== user_role.admin) {
      return {
        success: false,
        message: "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น",
      };
    }

    const office_name = data.office_name?.trim() || "";
    const postal_code = data.postal_code?.trim() || "";
    const position_name = data.position_name?.trim() || "";
    const phone_number = data.phone_number?.trim() || "";

    if (!office_name) {
      return { success: false, message: "กรุณาระบุชื่อที่ทำการ / หน่วยงาน" };
    }
    if (!postal_code || postal_code.length > 10) {
      return { success: false, message: "กรุณาระบุรหัสไปรษณีย์ให้ถูกต้อง (ไม่เกิน 10 ตัวอักษร)" };
    }
    if (!position_name) {
      return { success: false, message: "กรุณาระบุชื่อตำแหน่ง" };
    }
    if (!phone_number || phone_number.length > 50) {
      return { success: false, message: "กรุณาระบุหมายเลขโทรศัพท์ให้ถูกต้อง (ไม่เกิน 50 ตัวอักษร)" };
    }

    const newContact = await prisma.office_contacts.create({
      data: {
        office_name: office_name.slice(0, 255),
        postal_code,
        position_name: position_name.slice(0, 255),
        phone_number,
      },
    });

    await logAudit({
      userId: Number(session.user.id),
      action: "CREATE",
      tableName: "office_contacts",
      recordId: newContact.id,
      details: {
        office_name: newContact.office_name,
        postal_code: newContact.postal_code,
        position_name: newContact.position_name,
        phone_number: newContact.phone_number,
      },
    });

    revalidatePath("/contacts");
    revalidatePath("/");

    return { success: true, contact: newContact };
  } catch (error: unknown) {
    console.error("Failed to create office contact:", error);
    return {
      success: false,
      message: "เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง",
    };
  }
}

/**
 * Update an existing office contact.
 * Restricted to administrators only.
 */
export async function updateOfficeContact(id: number, data: ContactFormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, message: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
    }

    if (session.user.role !== user_role.admin) {
      return {
        success: false,
        message: "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น",
      };
    }

    if (!Number.isInteger(id) || id <= 0) {
      return { success: false, message: "รหัสข้อมูลไม่ถูกต้อง" };
    }

    const office_name = data.office_name?.trim() || "";
    const postal_code = data.postal_code?.trim() || "";
    const position_name = data.position_name?.trim() || "";
    const phone_number = data.phone_number?.trim() || "";

    if (!office_name) {
      return { success: false, message: "กรุณาระบุชื่อที่ทำการ / หน่วยงาน" };
    }
    if (!postal_code || postal_code.length > 10) {
      return { success: false, message: "กรุณาระบุรหัสไปรษณีย์ให้ถูกต้อง (ไม่เกิน 10 ตัวอักษร)" };
    }
    if (!position_name) {
      return { success: false, message: "กรุณาระบุชื่อตำแหน่ง" };
    }
    if (!phone_number || phone_number.length > 50) {
      return { success: false, message: "กรุณาระบุหมายเลขโทรศัพท์ให้ถูกต้อง (ไม่เกิน 50 ตัวอักษร)" };
    }

    const existing = await prisma.office_contacts.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "ไม่พบข้อมูลหมายเลขโทรศัพท์ที่ต้องการแก้ไข" };
    }

    const updated = await prisma.office_contacts.update({
      where: { id },
      data: {
        office_name: office_name.slice(0, 255),
        postal_code,
        position_name: position_name.slice(0, 255),
        phone_number,
        updated_at: new Date(),
      },
    });

    await logAudit({
      userId: Number(session.user.id),
      action: "UPDATE",
      tableName: "office_contacts",
      recordId: updated.id,
      details: {
        office_name: updated.office_name,
        postal_code: updated.postal_code,
        position_name: updated.position_name,
        phone_number: updated.phone_number,
      },
    });

    revalidatePath("/contacts");
    revalidatePath("/");

    return { success: true, contact: updated };
  } catch (error: unknown) {
    console.error("Failed to update office contact:", error);
    return {
      success: false,
      message: "เกิดข้อผิดพลาดในการอัปเดตข้อมูล กรุณาลองใหม่อีกครั้ง",
    };
  }
}

/**
 * Delete an office contact.
 * Restricted to administrators only.
 */
export async function deleteOfficeContact(id: number) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, message: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
    }

    if (session.user.role !== user_role.admin) {
      return {
        success: false,
        message: "สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น",
      };
    }

    if (!Number.isInteger(id) || id <= 0) {
      return { success: false, message: "รหัสข้อมูลไม่ถูกต้อง" };
    }

    const existing = await prisma.office_contacts.findUnique({
      where: { id },
    });

    if (!existing) {
      return {
        success: false,
        message: "ไม่พบข้อมูลหมายเลขโทรศัพท์ที่ต้องการลบ",
      };
    }

    await prisma.office_contacts.delete({
      where: { id },
    });

    await logAudit({
      userId: Number(session.user.id),
      action: "DELETE",
      tableName: "office_contacts",
      recordId: id,
      details: {
        office_name: existing.office_name,
        postal_code: existing.postal_code,
        position_name: existing.position_name,
        phone_number: existing.phone_number,
      },
    });

    revalidatePath("/contacts");
    revalidatePath("/");

    return { success: true };
  } catch (error: unknown) {
    console.error("Failed to delete office contact:", error);
    return {
      success: false,
      message: "เกิดข้อผิดพลาดในการลบข้อมูล กรุณาลองใหม่อีกครั้ง",
    };
  }
}
