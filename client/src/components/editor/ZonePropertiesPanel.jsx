import React, { useState, useMemo } from 'react';
import { Trash2, Copy, Link2, RotateCw, X } from 'lucide-react';
import { useEditorStore } from '../../store/editorStore';
import { ZONE_DEFINITIONS } from '../../constants/theme';

export const ZonePropertiesPanel = React.memo(function ZonePropertiesPanel({ onClose, className = '' }) {
  const zones = useEditorStore((s) => s.zones);
  const connections = useEditorStore((s) => s.connections);
  const selectedZoneIds = useEditorStore((s) => s.selectedZoneIds);
  const updateZone = useEditorStore((s) => s.updateZone);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const copySelected = useEditorStore((s) => s.copySelected);
  const pasteClipboard = useEditorStore((s) => s.pasteClipboard);
  const addConnection = useEditorStore((s) => s.addConnection);
  const removeConnection = useEditorStore((s) => s.removeConnection);

  const [targetZoneId, setTargetZoneId] = useState('');

  const zoneById = useMemo(() => {
    const map = new Map();
    for (const z of zones) {
      map.set(z.zoneId, z);
    }
    return map;
  }, [zones]);

  const selectedZone = useMemo(
    () => (selectedZoneIds.length === 1 ? zoneById.get(selectedZoneIds[0]) || null : null),
    [zoneById, selectedZoneIds]
  );

  // Adjacent zones (edge distance <= 1.5m)
  const adjacentZones = useMemo(() => {
    if (!selectedZone) return [];
    return zones
      .filter((other) => other.zoneId !== selectedZone.zoneId)
      .filter((other) => {
        const dx = Math.max(
          0,
          selectedZone.x - (other.x + other.width),
          other.x - (selectedZone.x + selectedZone.width)
        );
        const dy = Math.max(
          0,
          selectedZone.y - (other.y + other.height),
          other.y - (selectedZone.y + selectedZone.height)
        );
        return Math.hypot(dx, dy) <= 1.5;
      });
  }, [selectedZone, zones]);

  const zoneConnections = useMemo(() => {
    if (!selectedZone) return [];
    return connections.filter(
      (c) => c.fromZoneId === selectedZone.zoneId || c.toZoneId === selectedZone.zoneId
    );
  }, [selectedZone, connections]);

  return (
    <aside
      className={`flex h-full w-[min(20rem,88vw)] lg:w-64 xl:w-72 shrink-0 flex-col border-l border-[#242424] bg-[#0A0A0A] ${className}`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#242424] px-3 py-2.5">
        <div className="min-w-0">
          <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
            ZONE INSPECTOR
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[#929292]">
            {selectedZoneIds.length > 1
              ? `${selectedZoneIds.length} zones selected`
              : selectedZone
                ? ZONE_DEFINITIONS[selectedZone.type]?.label || selectedZone.type
                : 'Select a zone on the canvas'}
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5] lg:hidden"
            aria-label="Close zone inspector"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!selectedZone ? (
        <div className="flex flex-1 flex-col items-center justify-center p-5 text-center text-xs text-[#858585]">
          {selectedZoneIds.length > 1 ? (
            <div className="space-y-3">
              <p className="text-[#929292]">{selectedZoneIds.length} zones selected.</p>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={copySelected}
                  className="rounded border border-[#242424] bg-[#151515] px-3 py-1.5 text-xs text-[#F5F5F5]"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-3 py-1.5 text-xs text-[#FF4D4D]"
                >
                  Delete All
                </button>
              </div>
            </div>
          ) : (
            <p>Click any zone on the 2D canvas to inspect or modify its geometry and acoustic properties.</p>
          )}
        </div>
      ) : (
        <div className="flex-1 space-y-4 overflow-y-auto p-3 text-xs">
          {/* Quick Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateZone(selectedZone.zoneId, {
                  rotation: ((selectedZone.rotation || 0) + 90) % 360,
                })
              }
              className="flex flex-1 items-center justify-center gap-1 rounded border border-[#242424] bg-[#151515] py-1.5 text-[#F5F5F5] hover:border-[#3A3A3A]"
            >
              <RotateCw className="h-3 w-3" /> 90°
            </button>
            <button
              type="button"
              onClick={() => {
                copySelected();
                pasteClipboard();
              }}
              className="flex flex-1 items-center justify-center gap-1 rounded border border-[#242424] bg-[#151515] py-1.5 text-[#F5F5F5] hover:border-[#3A3A3A]"
            >
              <Copy className="h-3 w-3" /> Duplicate
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              className="flex items-center justify-center rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-2.5 py-1.5 text-[#FF4D4D] hover:bg-[#FF4D4D]/20"
              aria-label="Delete Zone"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Name & Type */}
          <div className="space-y-2.5">
            <div>
              <label htmlFor="prop-zone-name" className="block font-mono text-[10px] uppercase text-[#929292]">
                Zone Name
              </label>
              <input
                id="prop-zone-name"
                type="text"
                value={selectedZone.name}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { name: e.target.value }, false)
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prop-zone-type" className="block font-mono text-[10px] uppercase text-[#929292]">
                Zone Type
              </label>
              <select
                id="prop-zone-type"
                value={selectedZone.type}
                onChange={(e) => {
                  const def = ZONE_DEFINITIONS[e.target.value];
                  updateZone(selectedZone.zoneId, {
                    type: e.target.value,
                    color: def?.color || selectedZone.color,
                    noiseLevel: def?.defaultNoise ?? selectedZone.noiseLevel,
                  });
                }}
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
              >
                {Object.values(ZONE_DEFINITIONS).map((def) => (
                  <option key={def.type} value={def.type}>
                    {def.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Geometry */}
          <div className="grid grid-cols-2 gap-2 border-t border-[#242424] pt-3">
            <div>
              <label htmlFor="prop-zone-x" className="block font-mono text-[10px] uppercase text-[#929292]">X (m)</label>
              <input
                id="prop-zone-x"
                type="number"
                step="0.25"
                value={selectedZone.x}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { x: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="prop-zone-y" className="block font-mono text-[10px] uppercase text-[#929292]">Y (m)</label>
              <input
                id="prop-zone-y"
                type="number"
                step="0.25"
                value={selectedZone.y}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { y: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="prop-zone-width" className="block font-mono text-[10px] uppercase text-[#929292]">Width (m)</label>
              <input
                id="prop-zone-width"
                type="number"
                step="0.25"
                min={0.5}
                value={selectedZone.width}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { width: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="prop-zone-depth" className="block font-mono text-[10px] uppercase text-[#929292]">Depth (m)</label>
              <input
                id="prop-zone-depth"
                type="number"
                step="0.25"
                min={0.5}
                value={selectedZone.height}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { height: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="prop-zone-rotation" className="block font-mono text-[10px] uppercase text-[#929292]">Rotation (°)</label>
              <input
                id="prop-zone-rotation"
                type="number"
                step="15"
                value={selectedZone.rotation || 0}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { rotation: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="prop-zone-capacity" className="block font-mono text-[10px] uppercase text-[#929292]">Capacity</label>
              <input
                id="prop-zone-capacity"
                type="number"
                min={0}
                value={selectedZone.capacity ?? 0}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { capacity: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
          </div>

          {/* Computed Area & Volume */}
          <div className="grid grid-cols-2 gap-2 rounded border border-[#242424] bg-[#101010] p-2.5 font-mono text-[11px]">
            <div>
              <div className="text-[9px] text-[#858585]">AREA</div>
              <div className="text-[#00D9FF]">
                {(selectedZone.width * selectedZone.height).toFixed(2)} m²
              </div>
            </div>
            <div>
              <div className="text-[9px] text-[#858585]">VOLUME</div>
              <div className="text-[#F5F5F5]">{selectedZone.volume || 0} m³</div>
            </div>
          </div>

          {/* Acoustic & Isolation */}
          <div className="grid grid-cols-2 gap-2 border-t border-[#242424] pt-3">
            <div>
              <label htmlFor="prop-zone-noise" className="block font-mono text-[10px] uppercase text-[#929292]">
                Noise (dB)
              </label>
              <input
                id="prop-zone-noise"
                type="number"
                min={0}
                max={120}
                value={selectedZone.noiseLevel ?? 35}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, { noiseLevel: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="prop-zone-isolation" className="block font-mono text-[10px] uppercase text-[#929292]">
                Isolation (dB)
              </label>
              <input
                id="prop-zone-isolation"
                type="number"
                min={0}
                max={40}
                value={selectedZone.customProperties?.acousticIsolation ?? 0}
                onChange={(e) =>
                  updateZone(selectedZone.zoneId, {
                    customProperties: { acousticIsolation: Number(e.target.value) },
                  })
                }
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
          </div>

          {/* Adjacent Zones */}
          <div className="border-t border-[#242424] pt-3">
            <div className="font-mono text-[10px] uppercase text-[#929292]">
              Adjacent Zones (≤ 1.5m)
            </div>
            {adjacentZones.length === 0 ? (
              <div className="mt-1 text-[11px] text-[#858585]">None within 1.5m</div>
            ) : (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {adjacentZones.map((az) => (
                  <span
                    key={az.zoneId}
                    className="rounded border border-[#242424] bg-[#151515] px-2 py-0.5 text-[10px] text-[#F5F5F5]"
                  >
                    {az.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Functional Connections */}
          <div className="border-t border-[#242424] pt-3 space-y-2">
            <div className="font-mono text-[10px] uppercase text-[#929292]">
              Functional Connections
            </div>
            <div className="flex gap-1.5">
              <select
                aria-label="Select target zone to connect"
                value={targetZoneId}
                onChange={(e) => setTargetZoneId(e.target.value)}
                className="flex-1 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px] text-[#F5F5F5]"
              >
                <option value="">Link to zone...</option>
                {zones
                  .filter((z) => z.zoneId !== selectedZone.zoneId)
                  .map((z) => (
                    <option key={z.zoneId} value={z.zoneId}>
                      {z.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (targetZoneId) {
                    addConnection(selectedZone.zoneId, targetZoneId);
                    setTargetZoneId('');
                  }
                }}
                aria-label="Add Connection"
                className="rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-2 py-1 text-[#00D9FF]"
                title="Add Connection"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {zoneConnections.map((c) => {
              const otherId = c.fromZoneId === selectedZone.zoneId ? c.toZoneId : c.fromZoneId;
              const other = zoneById.get(otherId);
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px]"
                >
                  <span className="truncate text-[#929292]">↔ {other?.name || otherId}</span>
                  <button
                    type="button"
                    onClick={() => removeConnection(c.id)}
                    aria-label={`Remove connection to ${other?.name || otherId}`}
                    className="text-[#858585] hover:text-[#FF4D4D]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Notes */}
          <div className="border-t border-[#242424] pt-3">
            <label htmlFor="prop-zone-notes" className="block font-mono text-[10px] uppercase text-[#929292]">
              Engineering Notes
            </label>
            <textarea
              id="prop-zone-notes"
              rows={2}
              value={selectedZone.customProperties?.notes || ''}
              onChange={(e) =>
                updateZone(
                  selectedZone.zoneId,
                  { customProperties: { notes: e.target.value } },
                  false
                )
              }
              className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1.5 text-xs text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
            />
          </div>
        </div>
      )}
    </aside>
  );
});
