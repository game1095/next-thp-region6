import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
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
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        const user = await prisma.users.findUnique({
          where: { username: credentials.username },
          include: {
            departments: true,
            local_pos: true,
          },
        });

        if (!user || !user.is_active) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password_hash
        );

        if (!isPasswordValid) {
          return null;
        }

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
      }

      if (trigger === 'update' && session?.user) {
        token.theme_preference = session.user.theme_preference ?? token.theme_preference;
      }

      return token;
    },
    async session({ session, token }) {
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
