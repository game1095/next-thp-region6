import { DefaultSession, DefaultUser } from 'next-auth';
import { user_role } from '@prisma/client';

declare module 'next-auth' {
  interface User extends DefaultUser {
    id: string;
    username: string;
    role?: user_role | null;
    department_id?: number | null;
    local_po_id?: number | null;
    theme_preference?: string | null;
    phone_number?: string | null;
    department_code?: string | null;
    department_name?: string | null;
    local_po_name?: string | null;
  }

  interface Session {
    user: {
      id: string;
      username: string;
      role?: user_role | null;
      department_id?: number | null;
      local_po_id?: number | null;
      theme_preference?: string | null;
      phone_number?: string | null;
      department_code?: string | null;
      department_name?: string | null;
      local_po_name?: string | null;
    } & DefaultSession['user'];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    username: string;
    role?: user_role | null;
    department_id?: number | null;
    local_po_id?: number | null;
    theme_preference?: string | null;
    phone_number?: string | null;
    department_code?: string | null;
    department_name?: string | null;
    local_po_name?: string | null;
    revoked?: boolean;
    lastCheckedAt?: number;
  }
}
