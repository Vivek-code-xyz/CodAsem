import React from 'react';

interface CodeAsemLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom geometric microprocessor + 'A' bus emblem for CodeAsem.
 */
export function CodeAsemLogo({ size = 24, className = '' }: CodeAsemLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top & bottom IC pins */}
      <path
        d="M10 2.5V5.5M16 2.5V5.5M22 2.5V5.5M10 26.5V29.5M16 26.5V29.5M22 26.5V29.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="text-[var(--text-muted)]"
      />
      {/* Left & right IC pins */}
      <path
        d="M2.5 10H5.5M2.5 16H5.5M2.5 22H5.5M26.5 10H29.5M26.5 16H29.5M26.5 22H29.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="text-[var(--text-muted)]"
      />
      {/* Silicon die body */}
      <rect
        x="5.5"
        y="5.5"
        width="21"
        height="21"
        rx="4"
        fill="#1a1a1a"
        stroke="#2cbb5d"
        strokeWidth="1.75"
      />
      {/* Geometric 'A' + register crossbar trace */}
      <path
        d="M11 21.5L16 10.5L21 21.5"
        stroke="#2cbb5d"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.8 18H19.2"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
