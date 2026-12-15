'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { CodeAsemLogo } from '@/components/ui/CodeAsemLogo';
import { ArchitectureDiagram } from '@/components/architecture/ArchitectureDiagram';
import { useUIStore } from '@/stores/uiStore';
import { ArrowLeft } from 'lucide-react';

export default function ArchitecturePage() {
  const theme = useUIStore((state) => state.theme);
  const initTheme = useUIStore((state) => state.initTheme);

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans transition-colors duration-200">
        <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CodeAsemLogo size={26} />
              <span className="text-base font-semibold tracking-tight">CodeAsem</span>
            </div>

            <Link
              href="/playground"
              className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to IDE</span>
            </Link>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-10">
          <ArchitectureDiagram theme={theme} />
        </main>
      </div>
    </div>
  );
}
