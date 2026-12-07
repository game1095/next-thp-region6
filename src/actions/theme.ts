'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function updateUserTheme(mode: 'light' | 'dark') {
  if (mode !== 'light' && mode !== 'dark') {
    return { success: false, error: 'Invalid theme mode' };
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { success: false, error: 'Unauthorized' };
  }

  const userId = parseInt(session.user.id, 10);
  if (isNaN(userId)) {
    return { success: false, error: 'Invalid user ID' };
  }

  try {
    await prisma.users.update({
      where: { id: userId },
      data: { theme_preference: mode },
    });
    return { success: true };
  } catch (error) {
    console.error('Failed to update theme preference:', error);
    return { success: false, error: 'Database update failed' };
  }
}
