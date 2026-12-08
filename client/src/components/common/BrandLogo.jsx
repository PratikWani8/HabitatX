import React from 'react';

export function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-[#242424] bg-[#050505] p-0.5">
        <img
          src="/habitatx.png"
          alt="HABITATX logo"
          className="h-full w-full object-contain"
        />
        <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#00D9FF]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm font-bold tracking-[0.18em] text-[#F5F5F5]">
            HABITATX
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em] text-[#858585]">
            HABITAT ENGINEERING
          </span>
        </div>
      )}
    </div>
  );
}
