'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material';
import { useSession } from 'next-auth/react';
import { getAppTheme } from '@/lib/theme';
import { updateUserTheme } from '@/actions/theme';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'light',
  toggleTheme: () => {},
  setMode: () => {},
});

export const useThemeMode = () => useContext(ThemeContext);

export default function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const { data: session, update } = useSession();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // 1. Initial theme from session or localStorage
    if (session?.user?.theme_preference) {
      setModeState(session.user.theme_preference as ThemeMode);
    } else {
      const saved = localStorage.getItem('thp_theme_mode') as ThemeMode | null;
      if (saved === 'dark' || saved === 'light') {
        setModeState(saved);
      }
    }
  }, [session?.user?.theme_preference]);

  useEffect(() => {
    if (!mounted) return;
    // Update HTML class for Tailwind dark variant
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('thp_theme_mode', mode);
  }, [mode, mounted]);

  const setMode = async (newMode: ThemeMode) => {
    setModeState(newMode);
    if (session?.user?.id) {
      await updateUserTheme(newMode);
      await update({ user: { ...session.user, theme_preference: newMode } });
    }
  };

  const toggleTheme = () => {
    const nextMode = mode === 'light' ? 'dark' : 'light';
    setMode(nextMode);
  };

  const theme = useMemo(() => getAppTheme(mode), [mode]);

  return (
    <ThemeContext.Provider value={{ mode, toggleTheme, setMode }}>
      <MuiThemeProvider theme={theme}>
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
}
