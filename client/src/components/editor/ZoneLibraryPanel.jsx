import React, { useMemo } from 'react';
import {
  BedDouble,
  Dumbbell,
  Droplets,
  Utensils,
  Monitor,
  HeartPulse,
  Package,
  DoorOpen,
  MoveHorizontal,
  Shield,
  Wrench,
  Wind,
  Plus,
  X,
} from 'lucide-react';
import { ZONE_DEFINITIONS } from '../../constants/theme';
import { useEditorStore } from '../../store/editorStore';

const ZONE_ICONS = {
  sleeping: BedDouble,
  exercise: Dumbbell,
  hygiene: Droplets,
  food: Utensils,
  work: Monitor,
  medical: HeartPulse,
  storage: Package,
  emergency_exit: DoorOpen,
  corridor: MoveHorizontal,
  airlock: Shield,
  utility: Wrench,
  life_support: Wind,
};

export const ZoneLibraryPanel = React.memo(function ZoneLibraryPanel({ onClose, className = '' }) {
  const addZone = useEditorStore((s) => s.addZone);
  const zones = useEditorStore((s) => s.zones);

  const countsByType = useMemo(() => {
    const counts = {};
    for (const z of zones) {
      counts[z.type] = (counts[z.type] || 0) + 1;
    }
    return counts;
  }, [zones]);

  const handleDragStart = (e, zoneType) => {
    e.dataTransfer.setData('application/habitatx-zone', zoneType);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleAddZone = (zoneType) => {
    addZone(zoneType);
    if (onClose && typeof window !== 'undefined' && window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <aside
      className={`flex h-full w-[min(17.5rem,85vw)] lg:w-56 xl:w-60 shrink-0 flex-col border-r border-[#242424] bg-[#0A0A0A] ${className}`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#242424] px-3 py-2.5">
        <div>
          <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
            ZONE LIBRARY
          </div>
          <div className="mt-0.5 text-[11px] text-[#929292]">
            Drag onto canvas or tap + to place
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5] lg:hidden"
            aria-label="Close zone library"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {Object.values(ZONE_DEFINITIONS).map((def) => {
          const Icon = ZONE_ICONS[def.type] || Monitor;
          const count = countsByType[def.type] || 0;
          return (
            <div
              key={def.type}
              draggable
              onDragStart={(e) => handleDragStart(e, def.type)}
              className="group flex cursor-grab items-center justify-between rounded border border-[#242424] bg-[#101010] px-2.5 py-2 transition-colors hover:border-[#3A3A3A] hover:bg-[#151515] active:cursor-grabbing"
              title={def.description}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded border"
                  style={{
                    borderColor: `${def.color}55`,
                    backgroundColor: `${def.color}1A`,
                    color: def.color,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-[#F5F5F5]">{def.label}</div>
                  <div className="font-mono text-[10px] text-[#858585]">
                    {def.defaultWidth}m × {def.defaultHeight}m
                    {count > 0 ? ` · (${count})` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAddZone(def.type)}
                aria-label={`Add ${def.label}`}
                className="rounded border border-[#242424] bg-[#151515] p-1 text-[#929292] opacity-80 group-hover:border-[#00D9FF]/40 group-hover:text-[#00D9FF]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="border-t border-[#242424] bg-[#0A0A0A] p-2.5 font-mono text-[10px] text-[#858585]">
        <div>SHORTCUTS: DEL Remove · R Rotate</div>
        <div>CTRL+C/V Copy/Paste · CTRL+Z Undo</div>
      </div>
    </aside>
  );
});
