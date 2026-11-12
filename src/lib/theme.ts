import { createTheme } from '@mui/material/styles';

export const designTokens = {
  colors: {
    primary: '#0284c7',
    primaryHover: '#0369a1',
    primaryActive: '#075985',
    secondaryDark: '#0f172a',
    onPrimary: '#ffffff',
    canvas: '#f8fafc',
    canvasSoft: '#f1f5f9',
    surface: '#ffffff',
    ink: '#0f172a',
    inkSecondary: '#334155',
    inkMuted: '#64748b',
    inkFaint: '#94a3b8',
    hairline: '#e2e8f0',
    statusSuccess: '#10b981',
    statusPending: '#f59e0b',
    statusDanger: '#ef4444',
    priorityNormal: '#64748b',
    priorityUrgent: '#0284c7',
    priorityVeryUrgent: '#ea580c',
    priorityMostUrgent: '#dc2626',
    deptRp: '#e0f2fe',
    deptTk: '#f3e8ff',
    deptTl: '#fce7f3',
    deptOb: '#ffedd5',
    deptBk: '#ccfbf1',
    deptTp: '#dcfce7',
    deptKg: '#fef3c7',
  },
};

export const getAppTheme = (mode: 'light' | 'dark') => {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: '#0284c7',
        dark: '#0369a1',
        contrastText: '#ffffff',
      },
      secondary: {
        main: '#0f172a',
      },
      background: {
        default: isDark ? '#0f172a' : '#f8fafc',
        paper: isDark ? '#1e293b' : '#ffffff',
      },
      text: {
        primary: isDark ? '#f8fafc' : '#0f172a',
        secondary: isDark ? '#94a3b8' : '#64748b',
      },
      divider: isDark ? '#334155' : '#e2e8f0',
      error: {
        main: '#ef4444',
      },
      success: {
        main: '#10b981',
      },
      warning: {
        main: '#f59e0b',
      },
    },
    typography: {
      fontFamily: "'Prompt', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      button: {
        textTransform: 'none',
        fontWeight: 500,
      },
    },
    shape: {
      borderRadius: 8,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
    },
  });
};
