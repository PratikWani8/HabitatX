import React from 'react';
import {
  MousePointer,
  Ruler,
  Layers,
  Scissors,
  RotateCcw,
  EyeOff,
  Trash2,
  UserCheck,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useViewer3DStore } from '../../store/viewer3DStore';

const LAYER_LABELS = [
  ['zoneBoundaries', 'Zone Boundaries'],
  ['labels', 'Zone Labels'],
  ['furniture', 'Interior Equipment'],
  ['structure', 'Structural Hull'],
  ['evacuation', 'Emergency Evacuation'],
  ['crewMovement', 'Crew Movement'],
  ['airCirculation', 'Air Circulation'],
  ['temperature', 'Thermal Overlay'],
  ['radiationShielding', 'Radiation Shielding'],
  ['resourceNetworks', 'Resource Networks'],
  ['engineeringWarnings', 'Engineering Warnings'],
];

export const SectionController = React.memo(function SectionController({
  hull,
  clearanceWarnings = [],
  crewSimData,
  envSimData,
  onRunCrewSim,
  onRunEnvSim,
  onClose,
  className = '',
}) {
  const activeTool = useViewer3DStore((s) => s.activeTool);
  const setActiveTool = useViewer3DStore((s) => s.setActiveTool);
  const measurementResults = useViewer3DStore((s) => s.measurementResults);
  const clearMeasurements = useViewer3DStore((s) => s.clearMeasurements);
  const hideRoof = useViewer3DStore((s) => s.hideRoof);
  const setHideRoof = useViewer3DStore((s) => s.setHideRoof);
  const hiddenWalls = useViewer3DStore((s) => s.hiddenWalls);
  const toggleWall = useViewer3DStore((s) => s.toggleWall);
  const isolatedModuleId = useViewer3DStore((s) => s.isolatedModuleId);
  const setIsolatedModuleId = useViewer3DStore((s) => s.setIsolatedModuleId);
  const sectionPlaneY = useViewer3DStore((s) => s.sectionPlaneY);
  const setSectionPlaneY = useViewer3DStore((s) => s.setSectionPlaneY);
  const xRayMode = useViewer3DStore((s) => s.xRayMode);
  const setXRayMode = useViewer3DStore((s) => s.setXRayMode);
  const transparentExterior = useViewer3DStore((s) => s.transparentExterior);
  const setTransparentExterior = useViewer3DStore((s) => s.setTransparentExterior);
  const explodedFactor = useViewer3DStore((s) => s.explodedFactor);
  const setExplodedFactor = useViewer3DStore((s) => s.setExplodedFactor);
  const resetVisibility = useViewer3DStore((s) => s.resetVisibility);
  const layers = useViewer3DStore((s) => s.layers);
  const toggleLayer = useViewer3DStore((s) => s.toggleLayer);
  const astronautConfig = useViewer3DStore((s) => s.astronautConfig);
  const updateAstronautConfig = useViewer3DStore((s) => s.updateAstronautConfig);

  const modules = hull?.modules || [];
  const maxHeight = hull?.height || 3.5;

  return (
    <aside
      className={`flex h-full w-[min(18rem,85vw)] lg:w-60 xl:w-64 shrink-0 flex-col border-r border-[#242424] bg-[#0A0A0A] overflow-y-auto text-xs ${className}`}
    >
      {onClose && (
        <div className="flex items-center justify-between border-b border-[#242424] px-3 py-2 lg:hidden">
          <span className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
            3D CONTROLS &amp; LAYERS
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5]"
            aria-label="Close controls panel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* Interaction Tool */}
      <div className="border-b border-[#242424] p-3 space-y-2">
        <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
          INTERACTION TOOL
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTool('select')}
            aria-pressed={activeTool === 'select'}
            className={`flex items-center justify-center gap-1 rounded border py-1.5 ${
              activeTool === 'select'
                ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                : 'border-[#242424] bg-[#101010] text-[#929292]'
            }`}
          >
            <MousePointer className="h-3.5 w-3.5" /> Select
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('measure')}
            aria-pressed={activeTool === 'measure'}
            className={`flex items-center justify-center gap-1 rounded border py-1.5 ${
              activeTool === 'measure'
                ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                : 'border-[#242424] bg-[#101010] text-[#929292]'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" /> Measure
          </button>
        </div>

        {measurementResults.length > 0 && (
          <div className="space-y-1 rounded border border-[#242424] bg-[#101010] p-2">
            <div className="flex items-center justify-between font-mono text-[10px] text-[#929292]">
              <span>RULER ({measurementResults.length})</span>
              <button
                type="button"
                onClick={clearMeasurements}
                aria-label="Clear measurements"
                className="text-[#FF4D4D]"
                title="Clear"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
            {measurementResults.slice(-3).map((m) => (
              <div key={m.id} className="font-mono text-[10px] text-[#00D9FF]">
                ({m.a.x},{m.a.z}) → ({m.b.x},{m.b.z}): {m.distance}m
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cutaway, Exploded & X-Ray Inspection */}
      <div className="border-b border-[#242424] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
            <Scissors className="h-3 w-3" /> CUTAWAY &amp; X-RAY
          </span>
          <button
            type="button"
            onClick={resetVisibility}
            className="inline-flex items-center gap-1 font-mono text-[10px] text-[#929292] hover:text-[#F5F5F5]"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setHideRoof(!hideRoof)}
            aria-pressed={hideRoof}
            className={`rounded border px-2 py-1 text-left ${
              hideRoof
                ? 'border-[#00D9FF]/50 bg-[#00D9FF]/10 text-[#00D9FF]'
                : 'border-[#242424] bg-[#101010] text-[#929292]'
            }`}
          >
            <EyeOff className="mr-1 inline h-3 w-3" /> Hide Roof
          </button>
          <button
            type="button"
            onClick={() => setXRayMode(!xRayMode)}
            aria-pressed={xRayMode}
            className={`rounded border px-2 py-1 text-left ${
              xRayMode
                ? 'border-[#00D9FF]/50 bg-[#00D9FF]/10 text-[#00D9FF]'
                : 'border-[#242424] bg-[#101010] text-[#929292]'
            }`}
          >
            X-Ray Mode
          </button>
          <button
            type="button"
            onClick={() => setTransparentExterior(!transparentExterior)}
            aria-pressed={transparentExterior}
            className={`col-span-2 rounded border px-2 py-1 text-left ${
              transparentExterior
                ? 'border-[#00D9FF]/50 bg-[#00D9FF]/10 text-[#00D9FF]'
                : 'border-[#242424] bg-[#101010] text-[#929292]'
            }`}
          >
            Transparent Exterior Hull
          </button>
        </div>

        {/* Wall Toggles */}
        <div>
          <div className="mb-1 font-mono text-[10px] text-[#929292]">HIDE WALLS</div>
          <div className="grid grid-cols-4 gap-1 font-mono text-[10px]">
            {['north', 'south', 'east', 'west'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => toggleWall(w)}
                aria-pressed={Boolean(hiddenWalls[w])}
                aria-label={`Hide ${w} wall`}
                className={`rounded border py-1 uppercase ${
                  hiddenWalls[w]
                    ? 'border-[#F5B942] bg-[#F5B942]/15 text-[#F5B942]'
                    : 'border-[#242424] bg-[#101010] text-[#929292]'
                }`}
              >
                {w[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Section Plane Height */}
        <div>
          <label htmlFor="section-clip-y" className="flex justify-between font-mono text-[10px] text-[#929292]">
            <span>SECTION CLIP (Y)</span>
            <span>{sectionPlaneY === null ? 'OFF' : `${sectionPlaneY}m`}</span>
          </label>
          <input
            id="section-clip-y"
            type="range"
            min={0.4}
            max={maxHeight}
            step={0.1}
            value={sectionPlaneY ?? maxHeight}
            onChange={(e) => {
              const val = Number(e.target.value);
              setSectionPlaneY(val >= maxHeight - 0.05 ? null : val);
            }}
            className="mt-1 w-full accent-[#00D9FF]"
          />
        </div>

        {/* Exploded View Slider */}
        <div>
          <label htmlFor="exploded-view-range" className="flex justify-between font-mono text-[10px] text-[#929292]">
            <span>EXPLODED VIEW</span>
            <span>{Math.round(explodedFactor * 100)}%</span>
          </label>
          <input
            id="exploded-view-range"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={explodedFactor}
            onChange={(e) => setExplodedFactor(Number(e.target.value))}
            className="mt-1 w-full accent-[#00D9FF]"
          />
        </div>

        {/* Modular Isolation */}
        {modules.length > 0 && (
          <div>
            <label htmlFor="isolate-module-select" className="mb-1 block font-mono text-[10px] text-[#929292]">
              ISOLATE MODULE
            </label>
            <select
              id="isolate-module-select"
              value={isolatedModuleId || ''}
              onChange={(e) => setIsolatedModuleId(e.target.value || null)}
              className="w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px] text-[#F5F5F5]"
            >
              <option value="">All Modules Visible</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label || m.id}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Visualization Layer Manager */}
      <div className="border-b border-[#242424] p-3 space-y-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
          <Layers className="h-3 w-3" /> VISUALIZATION LAYERS
        </div>
        <div className="space-y-1">
          {LAYER_LABELS.map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px] hover:border-[#3A3A3A]"
            >
              <span className="text-[#F5F5F5]">{label}</span>
              <input
                type="checkbox"
                checked={Boolean(layers[key])}
                onChange={() => {
                  const next = !layers[key];
                  toggleLayer(key);
                  if (next && key === 'crewMovement' && !crewSimData) onRunCrewSim?.();
                  if (
                    next &&
                    ['airCirculation', 'temperature', 'radiationShielding', 'resourceNetworks'].includes(key) &&
                    !envSimData
                  ) {
                    onRunEnvSim?.();
                  }
                }}
                className="h-3.5 w-3.5 accent-[#00D9FF]"
              />
            </label>
          ))}
        </div>
        {envSimData?.missingSystems?.length > 0 &&
          (layers.airCirculation || layers.resourceNetworks) && (
            <div className="rounded border border-[#F5B942]/40 bg-[#F5B942]/10 p-2 text-[10px] text-[#F5B942]">
              {envSimData.missingSystems.join(' ')}
            </div>
          )}
      </div>

      {/* Astronaut Human-Scale Configuration */}
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
          <UserCheck className="h-3 w-3" /> ASTRONAUT SCALE (m)
        </div>
        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
          <div>
            <label htmlFor="astronaut-eye-ht" className="block text-[#929292]">Eye Ht</label>
            <input
              id="astronaut-eye-ht"
              type="number"
              step="0.05"
              min={1.2}
              max={2.1}
              value={astronautConfig.eyeHeightMeters}
              onChange={(e) => updateAstronautConfig({ eyeHeightMeters: Number(e.target.value) })}
              className="mt-0.5 w-full rounded border border-[#242424] bg-[#101010] px-1.5 py-1 text-[#F5F5F5]"
            />
          </div>
          <div>
            <label htmlFor="astronaut-min-door" className="block text-[#929292]">Min Door</label>
            <input
              id="astronaut-min-door"
              type="number"
              step="0.05"
              min={0.6}
              max={1.8}
              value={astronautConfig.minDoorClearanceMeters}
              onChange={(e) =>
                updateAstronautConfig({ minDoorClearanceMeters: Number(e.target.value) })
              }
              className="mt-0.5 w-full rounded border border-[#242424] bg-[#101010] px-1.5 py-1 text-[#F5F5F5]"
            />
          </div>
        </div>
        {clearanceWarnings.length > 0 && (
          <div className="rounded border border-[#F5B942]/40 bg-[#F5B942]/10 p-2 text-[10px] text-[#F5B942]">
            <div className="flex items-center gap-1 font-semibold">
              <AlertTriangle className="h-3 w-3" /> {clearanceWarnings.length} Clearance Alert(s)
            </div>
            <p className="mt-0.5">{clearanceWarnings[0].message}</p>
          </div>
        )}
      </div>
    </aside>
  );
});
