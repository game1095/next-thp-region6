import { cache } from 'react';
import { NextAuthOptions, getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';

// Lightweight per-username login rate limiter (keyed by username rather than IP
// so shared office NAT IPs on an intranet never lock out an entire branch).
const LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const LOGIN_MAX_ATTEMPTS = 10;
const SESSION_REVALIDATE_MS = 60 * 1000; // Re-check active status & role every 60s
const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60; // 12 hours (suitable for shared office PCs)

interface LoginAttemptRecord {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, LoginAttemptRecord>();

function isRateLimited(usernameKey: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(usernameKey);
  if (!rec) return false;
  if (now > rec.resetAt) {
    loginAttempts.delete(usernameKey);
    return false;
  }
  return rec.count >= LOGIN_MAX_ATTEMPTS;
}

function recordFailedLogin(usernameKey: string): void {
  const now = Date.now();
  const rec = loginAttempts.get(usernameKey);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(usernameKey, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    rec.count += 1;
  }
  // Cap map size to prevent unbounded memory growth
  if (loginAttempts.size > 5000) {
    for (const [key, val] of loginAttempts.entries()) {
      if (now > val.resetAt) loginAttempts.delete(key);
    }
  }
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  jwt: {
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const rawUsername = credentials?.username?.trim();
        const password = credentials?.password;
        if (!rawUsername || !password) {
          return null;
        }

        const usernameKey = rawUsername.toLowerCase();
        if (isRateLimited(usernameKey)) {
          return null;
        }

        const user = await prisma.users.findUnique({
          where: { username: rawUsername },
          include: {
            departments: true,
            local_pos: true,
          },
        });

        if (!user || !user.is_active) {
          recordFailedLogin(usernameKey);
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          password,
          user.password_hash
        );

        if (!isPasswordValid) {
          recordFailedLogin(usernameKey);
          return null;
        }

        loginAttempts.delete(usernameKey);

        return {
          id: user.id.toString(),
          name: user.full_name,
          username: user.username,
          role: user.role,
          department_id: user.department_id,
          local_po_id: user.local_po_id,
          theme_preference: user.theme_preference ?? 'light',
          phone_number: user.phone_number,
          department_code: user.departments?.code ?? null,
          department_name: user.departments?.name ?? null,
          local_po_name: user.local_pos?.name ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
        token.department_id = user.department_id;
        token.local_po_id = user.local_po_id;
        token.theme_preference = user.theme_preference;
        token.phone_number = user.phone_number;
        token.department_code = user.department_code;
        token.department_name = user.department_name;
        token.local_po_name = user.local_po_name;
        token.revoked = false;
        token.lastCheckedAt = Date.now();
        return token;
      }

      if (trigger === 'update' && session?.user) {
        if (
          session.user.theme_preference === 'light' ||
          session.user.theme_preference === 'dark'
        ) {
          token.theme_preference = session.user.theme_preference;
        }
      }

      // Periodically verify account status, role, and affiliation against DB
      // so disabled, deleted, or reassigned accounts lose access promptly.
      const lastChecked = typeof token.lastCheckedAt === 'number' ? token.lastCheckedAt : 0;
      const numericId = token.id ? parseInt(String(token.id), 10) : NaN;
      if (
        Number.isInteger(numericId) &&
        numericId > 0 &&
        Date.now() - lastChecked >= SESSION_REVALIDATE_MS
      ) {
        try {
          const dbUser = await prisma.users.findUnique({
            where: { id: numericId },
            select: {
              id: true,
              username: true,
              full_name: true,
              role: true,
              department_id: true,
              local_po_id: true,
              theme_preference: true,
              phone_number: true,
              is_active: true,
              departments: { select: { code: true, name: true } },
              local_pos: { select: { name: true } },
            },
          });

          if (!dbUser || !dbUser.is_active) {
            token.revoked = true;
            token.id = '';
            token.role = null;
          } else {
            token.revoked = false;
            token.name = dbUser.full_name;
            token.username = dbUser.username;
            token.role = dbUser.role;
            token.department_id = dbUser.department_id;
            token.local_po_id = dbUser.local_po_id;
            token.theme_preference = dbUser.theme_preference ?? 'light';
            token.phone_number = dbUser.phone_number;
            token.department_code = dbUser.departments?.code ?? null;
            token.department_name = dbUser.departments?.name ?? null;
            token.local_po_name = dbUser.local_pos?.name ?? null;
          }
          token.lastCheckedAt = Date.now();
        } catch (err) {
          console.error('[auth] Failed to revalidate session token:', err);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token.revoked || !token.id) {
        // Returning an empty object makes NextAuth v4 treat the session as unauthenticated
        // on both server (getServerSession -> null) and client (useSession -> unauthenticated).
        return {} as unknown as typeof session;
      }

      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
        session.user.role = token.role as any;
        session.user.department_id = token.department_id as number | null;
        session.user.local_po_id = token.local_po_id as number | null;
        session.user.theme_preference = token.theme_preference as string | null;
        session.user.phone_number = token.phone_number as string | null;
        session.user.department_code = token.department_code as string | null;
        session.user.department_name = token.department_name as string | null;
        session.user.local_po_name = token.local_po_name as string | null;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * Request-scoped cached session helper to avoid duplicate JWT/DB lookups
 * across layout, page, and Server Actions during a single RSC request.
 */
export const getCachedSession = cache(async () => {
  return getServerSession(authOptions);
});
