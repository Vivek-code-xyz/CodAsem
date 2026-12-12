/**
 * ARCHITECTURAL RULE:
 * Panel.tsx is the ONLY component allowed to render a visible border + background box.
 * Every feature component MUST render its content inside a Panel, and MUST NEVER wrap
 * another Panel or bordered element inside itself (no box-in-a-box styling).
 */

import React from 'react';

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  title?: string;
  action?: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Panel({
  children,
  title,
  action,
  className = '',
  noPadding = false,
  ...props
}: PanelProps) {
  return (
    <section
      className={`bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-md)] flex flex-col min-h-0 h-full shadow-sm transition-colors ${className}`}
      {...props}
    >
      {(title || action) && (
        <header className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)] flex-none">
          {title && (
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wide text-[var(--text-primary)] select-none flex items-center gap-2">
              {title}
            </h2>
          )}
          {action && <div>{action}</div>}
        </header>
      )}
      <div className={`flex-1 min-h-0 ${noPadding ? '' : 'p-3 sm:p-4'}`}>
        {children}
      </div>
    </section>
  );
}
