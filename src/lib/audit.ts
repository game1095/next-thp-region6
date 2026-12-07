import { headers } from 'next/headers';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

function sanitizeIpAddress(raw: string): string {
  const cleaned = raw.trim().replace(/^\[|\]$/g, '');
  // Allow only valid IPv4/IPv6 characters and cap to VARCHAR(45) column width
  if (/^[0-9a-fA-F:.]+$/.test(cleaned) && cleaned.length <= 45) {
    return cleaned;
  }
  const stripped = cleaned.replace(/[^0-9a-fA-F:.]/g, '').slice(0, 45);
  return stripped || '127.0.0.1';
}

/**
 * Extract client IP address from request headers
 */
export async function getClientIp(): Promise<string> {
  try {
    const headerList = await headers();
    const forwarded = headerList.get('x-forwarded-for');
    if (forwarded) {
      return sanitizeIpAddress(forwarded.split(',')[0]);
    }
    const realIp = headerList.get('x-real-ip');
    if (realIp) {
      return sanitizeIpAddress(realIp);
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
  details?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}) {
  const ip = ipAddress ? sanitizeIpAddress(ipAddress) : await getClientIp();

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

