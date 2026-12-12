'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { Sun, Moon } from 'lucide-react';

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, toggleTheme, initTheme } = useUIStore();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  if (!mounted) {
    return (
      <button
        aria-label="Toggle theme"
        className="w-8 h-8 flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel)] text-[var(--text-primary)]"
      >
        <span className="w-4 h-4" />
      </button>
    );
  }

  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="w-8 h-8 flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel)] text-[var(--text-primary)] hover:bg-[var(--bg-panel-raised)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400" />
      ) : (
        <Moon className="w-4 h-4 text-slate-700" />
      )}
    </button>
  );
}
