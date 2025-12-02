import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemeStyle = 'purple' | 'blue' | 'green' | 'pink' | 'orange' | 'slate';

interface Theme {
  mode: ThemeMode;
  style: ThemeStyle;
  colors: {
    primary: string;
    primaryDark: string;
    background: string;
    surface: string;
    surfaceHover: string;
    text: string;
    textSecondary: string;
    border: string;
    shadow: string;
  };
}

interface ThemeContextType {
  theme: Theme;
  setThemeMode: (mode: ThemeMode) => void;
  setThemeStyle: (style: ThemeStyle) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const themeConfigs: Record<ThemeStyle, { light: Theme['colors']; dark: Theme['colors'] }> = {
  purple: {
    light: {
      primary: '#667EEA',
      primaryDark: '#764BA2',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceHover: '#F1F5F9',
      text: '#1F2937',
      textSecondary: '#6B7280',
      border: '#E2E8F0',
      shadow: 'rgba(102, 126, 234, 0.2)',
    },
    dark: {
      primary: '#818CF8',
      primaryDark: '#9333EA',
      background: '#0F172A',
      surface: '#1E293B',
      surfaceHover: '#334155',
      text: '#F1F5F9',
      textSecondary: '#94A3B8',
      border: '#334155',
      shadow: 'rgba(129, 140, 248, 0.3)',
    },
  },
  blue: {
    light: {
      primary: '#3B82F6',
      primaryDark: '#1D4ED8',
      background: '#F0F9FF',
      surface: '#FFFFFF',
      surfaceHover: '#E0F2FE',
      text: '#1E293B',
      textSecondary: '#64748B',
      border: '#BAE6FD',
      shadow: 'rgba(59, 130, 246, 0.2)',
    },
    dark: {
      primary: '#60A5FA',
      primaryDark: '#2563EB',
      background: '#0C1222',
      surface: '#1E293B',
      surfaceHover: '#334155',
      text: '#F1F5F9',
      textSecondary: '#94A3B8',
      border: '#1E3A5F',
      shadow: 'rgba(96, 165, 250, 0.3)',
    },
  },
  green: {
    light: {
      primary: '#10B981',
      primaryDark: '#059669',
      background: '#F0FDF4',
      surface: '#FFFFFF',
      surfaceHover: '#DCFCE7',
      text: '#14532D',
      textSecondary: '#16A34A',
      border: '#BBF7D0',
      shadow: 'rgba(16, 185, 129, 0.2)',
    },
    dark: {
      primary: '#34D399',
      primaryDark: '#059669',
      background: '#0A1F14',
      surface: '#1C2E23',
      surfaceHover: '#2D3E33',
      text: '#F0FDF4',
      textSecondary: '#86EFAC',
      border: '#1C3D2B',
      shadow: 'rgba(52, 211, 153, 0.3)',
    },
  },
  pink: {
    light: {
      primary: '#EC4899',
      primaryDark: '#DB2777',
      background: '#FDF2F8',
      surface: '#FFFFFF',
      surfaceHover: '#FCE7F3',
      text: '#831843',
      textSecondary: '#9D174D',
      border: '#FBCFE8',
      shadow: 'rgba(236, 72, 153, 0.2)',
    },
    dark: {
      primary: '#F472B6',
      primaryDark: '#DB2777',
      background: '#1F0A16',
      surface: '#2E1A29',
      surfaceHover: '#3E2A39',
      text: '#FDF2F8',
      textSecondary: '#F9A8D4',
      border: '#3E1A2E',
      shadow: 'rgba(244, 114, 182, 0.3)',
    },
  },
  orange: {
    light: {
      primary: '#F59E0B',
      primaryDark: '#D97706',
      background: '#FFFBEB',
      surface: '#FFFFFF',
      surfaceHover: '#FEF3C7',
      text: '#78350F',
      textSecondary: '#92400E',
      border: '#FDE68A',
      shadow: 'rgba(245, 158, 11, 0.2)',
    },
    dark: {
      primary: '#FBBF24',
      primaryDark: '#D97706',
      background: '#1F1408',
      surface: '#2E2418',
      surfaceHover: '#3E3428',
      text: '#FFFBEB',
      textSecondary: '#FCD34D',
      border: '#3E2A0E',
      shadow: 'rgba(251, 191, 36, 0.3)',
    },
  },
  slate: {
    light: {
      primary: '#475569',
      primaryDark: '#334155',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceHover: '#F1F5F9',
      text: '#0F172A',
      textSecondary: '#64748B',
      border: '#E2E8F0',
      shadow: 'rgba(71, 85, 105, 0.2)',
    },
    dark: {
      primary: '#94A3B8',
      primaryDark: '#64748B',
      background: '#020617',
      surface: '#0F172A',
      surfaceHover: '#1E293B',
      text: '#F8FAFC',
      textSecondary: '#CBD5E1',
      border: '#1E293B',
      shadow: 'rgba(148, 163, 184, 0.3)',
    },
  },
};

function getTheme(mode: ThemeMode, style: ThemeStyle): Theme {
  return {
    mode,
    style,
    colors: themeConfigs[style][mode],
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [style, setStyle] = useState<ThemeStyle>('purple');

  useEffect(() => {
    // 从 localStorage 读取保存的主题设置
    const savedMode = localStorage.getItem('themeMode') as ThemeMode;
    const savedStyle = localStorage.getItem('themeStyle') as ThemeStyle;
    if (savedMode) setMode(savedMode);
    if (savedStyle) setStyle(savedStyle);
  }, []);

  useEffect(() => {
    // 保存主题设置到 localStorage
    localStorage.setItem('themeMode', mode);
    localStorage.setItem('themeStyle', style);
    
    // 应用 CSS 变量
    const theme = getTheme(mode, style);
    const root = document.documentElement;
    
    root.style.setProperty('--color-primary', theme.colors.primary);
    root.style.setProperty('--color-primary-dark', theme.colors.primaryDark);
    root.style.setProperty('--color-background', theme.colors.background);
    root.style.setProperty('--color-surface', theme.colors.surface);
    root.style.setProperty('--color-surface-hover', theme.colors.surfaceHover);
    root.style.setProperty('--color-text', theme.colors.text);
    root.style.setProperty('--color-text-secondary', theme.colors.textSecondary);
    root.style.setProperty('--color-border', theme.colors.border);
    root.style.setProperty('--color-shadow', theme.colors.shadow);
    
    // 添加/移除 dark 类
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [mode, style]);

  const setThemeMode = (newMode: ThemeMode) => {
    setMode(newMode);
  };

  const setThemeStyle = (newStyle: ThemeStyle) => {
    setStyle(newStyle);
  };

  const toggleMode = () => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const theme = getTheme(mode, style);

  return (
    <ThemeContext.Provider value={{ theme, setThemeMode, setThemeStyle, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
