import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';

/**
 * Extract client IP address from request headers
 */
export async function getClientIp(): Promise<string> {
  try {
    const headerList = await headers();
    const forwarded = headerList.get('x-forwarded-for');
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    const realIp = headerList.get('x-real-ip');
    if (realIp) {
      return realIp.trim();
    }
  } catch {
    // In case called outside of an active HTTP request context
  }
  return '127.0.0.1';
}

/**
 * Standard audit logging helper adhering to database.md / function.md
 * Records user, action, target table, record id, payload details, and client IP address.
 */
export async function logAudit({
  userId,
  action,
  tableName,
  recordId,
  details,
  ipAddress,
}: {
  userId?: number | null;
  action: string;
  tableName: string;
  recordId?: number | null;
  details?: any;
  ipAddress?: string | null;
}) {
  const ip = ipAddress || (await getClientIp());

  return prisma.audit_logs.create({
    data: {
      user_id: userId ?? null,
      action,
      table_name: tableName,
      record_id: recordId ?? null,
      details: details ?? undefined,
      ip_address: ip,
    },
  });
}

