/**
 * ARCHITECTURAL RULE:
 * ScrollRegion is the single scrolling boundary wrapper for content that can overflow.
 * The page shell (page.tsx) and Panel.tsx MUST NEVER set overflow-y-auto themselves.
 */

import React from 'react';

interface ScrollRegionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export function ScrollRegion({ children, className = '', ...props }: ScrollRegionProps) {
  return (
    <div
      className={`overflow-y-auto overflow-x-hidden h-full scrollbar-thin scrollbar-thumb-[var(--border-default)] scrollbar-track-transparent ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
