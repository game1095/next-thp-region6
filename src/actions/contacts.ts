"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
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
 * Ensure the office_contacts table exists in the PostgreSQL database.
 */
async function ensureOfficeContactsTable() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS office_contacts (
        id SERIAL PRIMARY KEY,
        office_name VARCHAR(255) NOT NULL,
        postal_code VARCHAR(10) NOT NULL,
        position_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (e) {
    console.error("Failed to ensure office_contacts table:", e);
  }
}

/**
 * Get all office contacts with optional search and postal code filter.
 * Accessible to all authenticated users (read-only for non-admin).
 */
export async function getOfficeContacts(
  search?: string,
  postalCode?: string,
): Promise<OfficeContactItem[]> {
  try {
    if (prisma.office_contacts) {
      const whereClause: Prisma.office_contactsWhereInput = {};

      if (postalCode && postalCode !== "all") {
        whereClause.postal_code = postalCode;
      }

      if (search && search.trim() !== "") {
        const q = search.trim();
        whereClause.OR = [
          { office_name: { contains: q, mode: "insensitive" } },
          { position_name: { contains: q, mode: "insensitive" } },
          { phone_number: { contains: q, mode: "insensitive" } },
          { postal_code: { contains: q, mode: "insensitive" } },
        ];
      }

      try {
        const contacts = await prisma.office_contacts.findMany({
          where: whereClause,
          orderBy: [
            { postal_code: "asc" },
            { office_name: "asc" },
            { id: "asc" },
          ],
        });
        return contacts;
      } catch {
        await ensureOfficeContactsTable();
        return await prisma.office_contacts.findMany({
          where: whereClause,
          orderBy: [
            { postal_code: "asc" },
            { office_name: "asc" },
            { id: "asc" },
          ],
        });
      }
    } else {
      // Fallback to raw SQL if PrismaClient instance lacks office_contacts delegate
      await ensureOfficeContactsTable();
      const rows = await prisma.$queryRawUnsafe<OfficeContactItem[]>(
        `SELECT * FROM office_contacts ORDER BY postal_code ASC, office_name ASC, id ASC`,
      );
      return rows;
    }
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

    const { office_name, postal_code, position_name, phone_number } = data;

    if (!office_name?.trim()) {
      return { success: false, message: "กรุณาระบุชื่อที่ทำการ / หน่วยงาน" };
    }
    if (!postal_code?.trim()) {
      return { success: false, message: "กรุณาระบุรหัสไปรษณีย์" };
    }
    if (!position_name?.trim()) {
      return { success: false, message: "กรุณาระบุชื่อตำแหน่ง" };
    }
    if (!phone_number?.trim()) {
      return { success: false, message: "กรุณาระบุหมายเลขโทรศัพท์" };
    }

    let newContact: OfficeContactItem | null = null;

    if (prisma.office_contacts) {
      try {
        newContact = await prisma.office_contacts.create({
          data: {
            office_name: office_name.trim(),
            postal_code: postal_code.trim(),
            position_name: position_name.trim(),
            phone_number: phone_number.trim(),
          },
        });
      } catch {
        // Auto-create table if missing and retry
        await ensureOfficeContactsTable();
        newContact = await prisma.office_contacts.create({
          data: {
            office_name: office_name.trim(),
            postal_code: postal_code.trim(),
            position_name: position_name.trim(),
            phone_number: phone_number.trim(),
          },
        });
      }
    } else {
      // Direct raw SQL insert fallback in case client in memory doesn't have office_contacts delegate yet
      await ensureOfficeContactsTable();
      const rows = await prisma.$queryRawUnsafe<OfficeContactItem[]>(
        `INSERT INTO office_contacts (office_name, postal_code, position_name, phone_number, created_at, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING *`,
        office_name.trim(),
        postal_code.trim(),
        position_name.trim(),
        phone_number.trim(),
      );
      newContact = rows[0] || null;
    }

    if (!newContact) {
      return { success: false, message: "ไม่สามารถบันทึกข้อมูลได้" };
    }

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
    const errMessage =
      error instanceof Error
        ? error.message
        : "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
    return { success: false, message: errMessage };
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

    const { office_name, postal_code, position_name, phone_number } = data;

    if (!office_name?.trim()) {
      return { success: false, message: "กรุณาระบุชื่อที่ทำการ / หน่วยงาน" };
    }
    if (!postal_code?.trim()) {
      return { success: false, message: "กรุณาระบุรหัสไปรษณีย์" };
    }
    if (!position_name?.trim()) {
      return { success: false, message: "กรุณาระบุชื่อตำแหน่ง" };
    }
    if (!phone_number?.trim()) {
      return { success: false, message: "กรุณาระบุหมายเลขโทรศัพท์" };
    }

    let updated: OfficeContactItem | null = null;

    if (prisma.office_contacts) {
      try {
        updated = await prisma.office_contacts.update({
          where: { id },
          data: {
            office_name: office_name.trim(),
            postal_code: postal_code.trim(),
            position_name: position_name.trim(),
            phone_number: phone_number.trim(),
            updated_at: new Date(),
          },
        });
      } catch {
        await ensureOfficeContactsTable();
        updated = await prisma.office_contacts.update({
          where: { id },
          data: {
            office_name: office_name.trim(),
            postal_code: postal_code.trim(),
            position_name: position_name.trim(),
            phone_number: phone_number.trim(),
            updated_at: new Date(),
          },
        });
      }
    } else {
      await ensureOfficeContactsTable();
      const rows = await prisma.$queryRawUnsafe<OfficeContactItem[]>(
        `UPDATE office_contacts
         SET office_name = $1, postal_code = $2, position_name = $3, phone_number = $4, updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        office_name.trim(),
        postal_code.trim(),
        position_name.trim(),
        phone_number.trim(),
        id,
      );
      updated = rows[0] || null;
    }

    if (!updated) {
      return { success: false, message: "ไม่สามารถอัปเดตข้อมูลได้" };
    }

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
    const errMessage =
      error instanceof Error
        ? error.message
        : "เกิดข้อผิดพลาดในการอัปเดตข้อมูล";
    return { success: false, message: errMessage };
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

    if (prisma.office_contacts) {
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
    } else {
      const rows = await prisma.$queryRawUnsafe<OfficeContactItem[]>(
        `SELECT * FROM office_contacts WHERE id = $1`,
        id,
      );
      if (!rows || rows.length === 0) {
        return {
          success: false,
          message: "ไม่พบข้อมูลหมายเลขโทรศัพท์ที่ต้องการลบ",
        };
      }

      await prisma.$executeRawUnsafe(
        `DELETE FROM office_contacts WHERE id = $1`,
        id,
      );

      await logAudit({
        userId: Number(session.user.id),
        action: "DELETE",
        tableName: "office_contacts",
        recordId: id,
        details: {
          office_name: rows[0].office_name,
          postal_code: rows[0].postal_code,
          position_name: rows[0].position_name,
          phone_number: rows[0].phone_number,
        },
      });
    }

    revalidatePath("/contacts");
    revalidatePath("/");

    return { success: true };
  } catch (error: unknown) {
    console.error("Failed to delete office contact:", error);
    const errMessage =
      error instanceof Error ? error.message : "เกิดข้อผิดพลาดในการลบข้อมูล";
    return { success: false, message: errMessage };
  }
}
