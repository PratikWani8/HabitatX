import React from 'react';

const STYLES = {
  critical: 'border-[#FF4D4D]/40 bg-[#FF4D4D]/10 text-[#FF4D4D]',
  warning: 'border-[#F5B942]/40 bg-[#F5B942]/10 text-[#F5B942]',
  info: 'border-[#4D9DFF]/40 bg-[#4D9DFF]/10 text-[#4D9DFF]',
  passed: 'border-[#20C997]/40 bg-[#20C997]/10 text-[#20C997]',
  success: 'border-[#20C997]/40 bg-[#20C997]/10 text-[#20C997]',
  neutral: 'border-[#242424] bg-[#151515] text-[#929292]',
  accent: 'border-[#00D9FF]/40 bg-[#00D9FF]/10 text-[#00D9FF]',
};

export function StatusBadge({ variant = 'neutral', children, className = '' }) {
  const style = STYLES[variant] || STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide uppercase ${style} ${className}`}
    >
      {children}
    </span>
  );
}
