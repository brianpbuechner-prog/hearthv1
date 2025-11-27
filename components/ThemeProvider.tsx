'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

type Theme = 'light' | 'dark';

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}

type Props = {
  children: ReactNode;
};

export default function ThemeProvider({ children }: Props) {
  const [theme, setTheme] = useState<Theme>('light');
  const [initialized, setInitialized] = useState(false);

  // Helper to update html/body classes
  const setHtmlAndBodyClass = (value: Theme) => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    const body = document.body;

    if (value === 'dark') {
      html.classList.add('dark');
      body.classList.add('dark');
    } else {
      html.classList.remove('dark');
      body.classList.remove('dark');
    }
  };

  // Initialize theme from localStorage or system
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const stored = window.localStorage.getItem('homely-theme');
    if (stored === 'light' || stored === 'dark') {
      setTheme(stored);
      setHtmlAndBodyClass(stored);
      setInitialized(true);
      return;
    }

    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)'
    ).matches;
    const initial: Theme = prefersDark ? 'dark' : 'light';
    setTheme(initial);
    setHtmlAndBodyClass(initial);
    setInitialized(true);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      setHtmlAndBodyClass(next);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('homely-theme', next);
      }
      return next;
    });
  };

  // Avoid flash of wrong theme
  if (!initialized) return null;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
