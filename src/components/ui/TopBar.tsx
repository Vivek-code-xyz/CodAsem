'use client';

import React from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CodeAsemLogo } from '@/components/ui/CodeAsemLogo';
import { ExecutionControls } from '@/features/execution/ExecutionControls';
import { useUIStore } from '@/stores/uiStore';
import { BookOpen } from 'lucide-react';

export function TopBar() {
  const { openModal } = useUIStore();

  return (
    <header className="h-12 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-4 flex items-center justify-between gap-3 flex-none select-none z-30">
      <div className="flex items-center flex-none">
        {/* Brand Header */}
        <Link
          href="/"
          className="font-semibold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-2.5 font-sans whitespace-nowrap hover:opacity-90 transition-opacity"
          title="Back to CodeAsem home"
        >
          <CodeAsemLogo size={26} className="flex-none" />
          <span className="font-bold tracking-tight text-[var(--text-primary)]">CodeAsem</span>
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--bg-panel-raised)] text-[var(--accent-text)] border border-[var(--border-subtle)] hidden lg:inline font-mono whitespace-nowrap">
            8085
          </span>
        </Link>
      </div>

      {/* Execution Controls Slot */}
      <div className="flex-1 min-w-0 flex justify-center">
        <ExecutionControls />
      </div>

      <div className="flex items-center gap-2 font-sans flex-none">
        <button
          onClick={() => openModal('manual')}
          className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-default)] text-[var(--text-secondary)] font-sans text-xs font-medium hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] hover:border-[var(--border-strong)] transition-colors flex items-center gap-1.5 cursor-pointer"
          title="Open 8085 Reference Manual & Shortcuts"
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span className="hidden md:inline">Manual</span>
        </button>

        <ThemeToggle />
      </div>
    </header>
  );
}
