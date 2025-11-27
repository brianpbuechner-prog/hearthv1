'use client';

import { useTheme } from './ThemeProvider';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex items-center gap-1 rounded-full border border-[#E0CBB7] dark:border-slate-700 bg-white/70 dark:bg-slate-900 px-2.5 py-1 text-[11px] text-[#3A3430] dark:text-slate-100 shadow-sm hover:bg-white dark:hover:bg-slate-800 transition"
      aria-label="Toggle dark mode"
    >
      <span className="text-sm">{isDark ? '🌙' : '☀️'}</span>
      <span>{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
