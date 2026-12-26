import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeId = 'dark' | 'brown' | 'sage';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  mode: 'Dark' | 'Light';
  subtitle: string;
  swatches: [string, string, string];
  previewBg: string;
  previewCard: string;
  previewText: string;
  previewAccent: string;
  previewBorder: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'dark',
    name: 'Obsidian Dark',
    mode: 'Dark',
    subtitle: 'Matte Black · Charcoal · White',
    swatches: ['#080808', '#151515', '#FFFFFF'],
    previewBg: '#080808',
    previewCard: '#151515',
    previewText: '#FFFFFF',
    previewAccent: '#FFFFFF',
    previewBorder: '#292929',
  },
  {
    id: 'brown',
    name: 'Espresso & Sky',
    mode: 'Light',
    subtitle: 'Brown · Cream · Baby Blue',
    swatches: ['#3B2418', '#F2E8DA', '#8EC5FF'],
    previewBg: '#F2E8DA',
    previewCard: '#F8F2E8',
    previewText: '#3B2418',
    previewAccent: '#8EC5FF',
    previewBorder: 'rgba(59, 36, 24, 0.2)',
  },
  {
    id: 'sage',
    name: 'Sage & Tomato',
    mode: 'Light',
    subtitle: 'Sage · Off-White · Tomato Red',
    swatches: ['#9CAF88', '#F7F5EF', '#E8412C'],
    previewBg: '#F7F5EF',
    previewCard: '#9CAF88',
    previewText: '#201E1A',
    previewAccent: '#E8412C',
    previewBorder: 'rgba(32, 30, 26, 0.22)',
  },
];

const THEME_STORAGE_KEY = 'waypoint_theme_v1';

function readInitialTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'dark' || raw === 'brown' || raw === 'sage') return raw;
  } catch {
    // ignore storage access issues
  }
  return 'dark';
}

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  cycleTheme: () => void;
  themeMeta: ThemeMeta;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = (next: ThemeId) => setThemeState(next);

  const cycleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'brown' : prev === 'brown' ? 'sage' : 'dark'));
  };

  const themeMeta = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, cycleTheme, themeMeta }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
