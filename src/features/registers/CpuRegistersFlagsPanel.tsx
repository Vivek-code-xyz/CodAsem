'use client';

import React from 'react';
import { PcSpDisplay } from './PcSpDisplay';
import { RegisterCard } from './RegisterCard';
import { FlagsPanel } from '@/features/flags/FlagsPanel';
import { ScrollRegion } from '@/components/ui/ScrollRegion';

export function CpuRegistersFlagsPanel() {
  return (
    <div className="h-full w-full flex flex-col font-sans select-none overflow-hidden">
      <ScrollRegion className="p-4 space-y-5">
        {/* PC & SP Pointers */}
        <div>
          <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2.5">
            Pointers
          </h3>
          <PcSpDisplay />
        </div>

        {/* CPU Registers */}
        <div>
          <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2.5">
            Registers
          </h3>
          <div className="grid grid-cols-2 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] overflow-hidden divide-x divide-y divide-[var(--border-subtle)] bg-[var(--bg-panel)]">
            <RegisterCard singleReg="A" />
            <RegisterCard pairName="BC" />
            <RegisterCard pairName="DE" />
            <RegisterCard pairName="HL" />
          </div>
        </div>

        {/* Status Flags */}
        <div>
          <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2.5">
            Status flags
          </h3>
          <FlagsPanel />
        </div>
      </ScrollRegion>
    </div>
  );
}
