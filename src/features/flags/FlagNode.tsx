'use client';

interface FlagNodeProps {
  label: string;
  active: boolean;
  fullName: string;
}

export function FlagNode({ label, active, fullName }: FlagNodeProps) {
  return (
    <div
      title={`${fullName}: ${active ? 'SET (1)' : 'RESET (0)'}`}
      className="flex flex-col items-center justify-center gap-1 select-none font-mono flex-1"
    >
      {/* Badge Node */}
      <div
        className={`w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center text-xs font-bold transition-colors ${
          active
            ? 'bg-[#2cbb5d] text-white border border-[#2cbb5d]'
            : 'bg-[var(--bg-panel-raised)] border border-[var(--border-default)] text-[var(--text-muted)]'
        }`}
      >
        {label}
      </div>

      {/* Binary Value Indicator */}
      <span
        className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
          active ? 'text-[#2cbb5d]' : 'text-[var(--text-muted)]'
        }`}
      >
        {active ? '1' : '0'}
      </span>
    </div>
  );
}
