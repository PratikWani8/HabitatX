import React from 'react';
import {
  Crosshair,
  AlertTriangle,
  CheckCircle2,
  Link2,
  Ruler,
  Cpu,
  ShieldAlert,
  Activity,
  X,
} from 'lucide-react';
import { useEditorStore } from '../../store/editorStore';
import { useViewer3DStore } from '../../store/viewer3DStore';
import { StatusBadge } from '../common/StatusBadge';

const TABS = [
  ['overview', 'Overview'],
  ['dimensions', 'Dimensions'],
  ['equipment', 'Equipment'],
  ['connections', 'Connections'],
  ['checks', 'Checks'],
  ['simulation', 'Sim Data'],
];

const ZONE_EQUIPMENT_LIST = {
  sleeping: ['Modular Sleep Bunk', 'Acoustic Privacy Bulkhead', 'Crew Stowage Locker', 'Personal LED Task Light'],
  exercise: ['Vibration-Isolated Treadmill', 'ARED Resistive Training Rig', 'Countermeasure Stowage'],
  medical: ['Examination / Trauma Restraint Table', 'Vital Signs Diagnostic Console', 'Medical Supply Locker'],
  work: ['Command & Science Console', 'Dual Telemetry Displays', 'Payload Express Rack'],
  food: ['Food Rehydration & Prep Galley', 'Provision Cabinetry', 'Crew Dining Table'],
  life_support: ['O2 Generation Assembly', 'Water Recovery Columns', 'CO2 / HEPA Filtration Unit', 'ECLSS Manifold'],
  hygiene: ['Privacy Cleansing Enclosure', 'Water-Recovery Wash Station'],
  storage: ['Modular Cargo Payload Racks', 'Consumable Restraint Straps'],
  airlock: ['EVA Suitport Hatch', 'Depressurization Control Panel'],
  utility: ['Avionics & Power Distribution Rack', 'Thermal Coolant Manifold'],
  emergency_exit: ['Illuminated Egress Bulkhead Hatch', 'Emergency Breathing & Fire Kit'],
  corridor: ['Deck Guidance Light Strip', 'Translation Handrails'],
};

export const ZoneInspector = React.memo(function ZoneInspector({
  sceneData,
  crewSimData,
  envSimData,
  onClose,
  className = '',
}) {
  const zones = useEditorStore((s) => s.zones);
  const selectedZoneIds = useEditorStore((s) => s.selectedZoneIds);
  const updateZone = useEditorStore((s) => s.updateZone);
  const selectZone = useEditorStore((s) => s.selectZone);
  const inspectorTab = useViewer3DStore((s) => s.inspectorTab);
  const setInspectorTab = useViewer3DStore((s) => s.setInspectorTab);
  const triggerFocusZone = useViewer3DStore((s) => s.triggerFocusZone);

  const selectedRaw =
    selectedZoneIds.length === 1
      ? zones.find((z) => z.zoneId === selectedZoneIds[0])
      : null;

  const selected3D =
    selectedZoneIds.length === 1
      ? sceneData?.zones?.find((z) => z.zoneId === selectedZoneIds[0])
      : null;

  if (!selectedRaw || !selected3D) {
    return (
      <aside
        className={`flex h-full w-[min(21rem,90vw)] lg:w-72 xl:w-80 shrink-0 flex-col border-l border-[#242424] bg-[#0A0A0A] ${className}`}
      >
        <div className="flex items-center justify-between border-b border-[#242424] px-3 py-2.5">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              3D ZONE INSPECTOR
            </div>
            <div className="text-[11px] text-[#929292]">Click any 3D zone to inspect</div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px] text-[#929292] hover:text-[#F5F5F5]"
              aria-label="Close inspector panel"
            >
              <X className="h-3 w-3" />
              <span className="lg:hidden">Close</span>
              <span className="hidden lg:inline">Hide</span>
            </button>
          )}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-xs text-[#858585]">
          <p>Select a compartment in the 3D viewport to inspect dimensions, equipment, connections, validation checks, and simulation telemetry.</p>
          <div className="mt-4 w-full space-y-1.5 text-left">
            <div className="font-mono text-[10px] uppercase text-[#929292]">Quick Select Zone</div>
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {(sceneData?.zones || []).map((z) => (
                <button
                  key={z.zoneId}
                  type="button"
                  onClick={() => selectZone(z.zoneId, false)}
                  className="flex w-full items-center justify-between rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-[11px] text-[#F5F5F5] hover:border-[#00D9FF]"
                >
                  <span className="truncate">{z.name}</span>
                  <span className="font-mono text-[10px] text-[#929292]">{z.area}m²</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const evacRoute = sceneData?.evacuationRoutes?.find((r) => r.fromZoneId === selected3D.zoneId);
  const equipment =
    selectedRaw.customProperties?.equipment?.length > 0
      ? selectedRaw.customProperties.equipment
      : ZONE_EQUIPMENT_LIST[selected3D.type] || [];

  const crewNodeActivity = (crewSimData?.zoneVisits || []).find((v) => v.zoneId === selected3D.zoneId);
  const envNodeState = (envSimData?.zones || []).find((z) => z.zoneId === selected3D.zoneId);

  return (
    <aside
      className={`flex h-full w-[min(21rem,90vw)] lg:w-72 xl:w-80 shrink-0 flex-col border-l border-[#242424] bg-[#0A0A0A] ${className}`}
    >
      {/* Header */}
      <div className="border-b border-[#242424] p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase text-[#00D9FF]">
              {selected3D.zoneId} · {selected3D.typeLabel}
            </div>
            <h3 className="truncate font-display text-sm font-bold text-[#F5F5F5]">
              {selected3D.name}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={triggerFocusZone}
              title="Focus Camera on Zone"
              className="inline-flex items-center gap-1 rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-2 py-1 text-[10px] font-medium text-[#00D9FF] hover:bg-[#00D9FF]/20"
            >
              <Crosshair className="h-3 w-3" /> Focus
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5]"
                aria-label="Close inspector panel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 6 Inspector Tabs */}
        <div role="tablist" aria-label="Zone inspector sections" className="mt-2.5 grid grid-cols-3 gap-1 font-mono text-[10px]">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={inspectorTab === key}
              onClick={() => setInspectorTab(key)}
              className={`rounded border px-1.5 py-1 text-center transition-colors ${
                inspectorTab === key
                  ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                  : 'border-[#242424] bg-[#101010] text-[#929292] hover:text-[#F5F5F5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 text-xs space-y-3" role="tabpanel">
        {inspectorTab === 'overview' && (
          <div className="space-y-2.5">
            <div>
              <label htmlFor="inspector-zone-name" className="block font-mono text-[10px] uppercase text-[#929292]">
                Zone Name
              </label>
              <input
                id="inspector-zone-name"
                type="text"
                value={selectedRaw.name}
                onChange={(e) => updateZone(selectedRaw.zoneId, { name: e.target.value }, false)}
                className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded border border-[#242424] bg-[#101010] p-2.5 font-mono text-[11px]">
              <div>
                <div className="text-[9px] text-[#858585]">STATUS</div>
                <StatusBadge variant={selected3D.validationStatus === 'unvalidated' ? 'neutral' : selected3D.validationStatus}>
                  {selected3D.validationStatus}
                </StatusBadge>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">PRIORITY</div>
                <div className="uppercase text-[#F5F5F5]">{selected3D.priority}</div>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">CAPACITY</div>
                <div className="text-[#F5F5F5]">{selected3D.capacity} crew</div>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">OCCUPIED</div>
                <div className="text-[#F5F5F5]">
                  {selectedRaw.customProperties?.isOccupied === false ? 'No' : 'Yes'}
                </div>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">NOISE LEVEL</div>
                <div className="text-[#F5B942]">{selected3D.noiseLevel} dB</div>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">ACCESSIBILITY</div>
                <div className={evacRoute?.reachable ? 'text-[#20C997]' : 'text-[#929292]'}>
                  {evacRoute ? (evacRoute.reachable ? 'Egress OK' : 'Unreachable') : 'Run Check'}
                </div>
              </div>
            </div>
          </div>
        )}

        {inspectorTab === 'dimensions' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#00D9FF]">
              <Ruler className="h-3.5 w-3.5" /> Synchronized 2D/3D Geometry (m)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['X Position (m)', 'x', 0.25],
                ['Y Position (m)', 'y', 0.25],
                ['Width (m)', 'width', 0.25],
                ['Depth (m)', 'height', 0.25],
                ['Rotation (°)', 'rotation', 15],
              ].map(([label, field, step]) => (
                <div key={field}>
                  <label htmlFor={`inspector-dim-${field}`} className="block font-mono text-[10px] uppercase text-[#929292]">
                    {label}
                  </label>
                  <input
                    id={`inspector-dim-${field}`}
                    type="number"
                    step={step}
                    value={selectedRaw[field] ?? 0}
                    onChange={(e) => updateZone(selectedRaw.zoneId, { [field]: Number(e.target.value) })}
                    className="mt-1 w-full rounded border border-[#242424] bg-[#101010] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 rounded border border-[#242424] bg-[#101010] p-2.5 font-mono text-[11px]">
              <div>
                <div className="text-[9px] text-[#858585]">HEIGHT</div>
                <div className="text-[#F5F5F5]">{selected3D.height}m</div>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">AREA</div>
                <div className="text-[#00D9FF]">{selected3D.area}m²</div>
              </div>
              <div>
                <div className="text-[9px] text-[#858585]">VOLUME</div>
                <div className="text-[#20C997]">{selected3D.volume}m³</div>
              </div>
            </div>
          </div>
        )}

        {inspectorTab === 'equipment' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#00D9FF]">
              <Cpu className="h-3.5 w-3.5" /> Compartment Equipment
            </div>
            <ul className="space-y-1.5">
              {equipment.map((eq, idx) => (
                <li
                  key={idx}
                  className="rounded border border-[#242424] bg-[#101010] px-2.5 py-2 text-[11px] text-[#F5F5F5]"
                >
                  {eq}
                </li>
              ))}
            </ul>
          </div>
        )}

        {inspectorTab === 'connections' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#00D9FF]">
              <Link2 className="h-3.5 w-3.5" /> Connected &amp; Adjacent Zones
            </div>
            {selected3D.connectedZoneIds.length === 0 ? (
              <p className="text-[#858585]">No connected or adjacent compartments within 0.6m.</p>
            ) : (
              <div className="space-y-1.5">
                {selected3D.connectedZoneIds.map((cid) => {
                  const target = sceneData.zones.find((z) => z.zoneId === cid);
                  if (!target) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => selectZone(cid, false)}
                      className="flex w-full items-center justify-between rounded border border-[#242424] bg-[#101010] px-2.5 py-2 text-left hover:border-[#00D9FF]"
                    >
                      <span className="text-[#F5F5F5]">{target.name}</span>
                      <span className="font-mono text-[10px] text-[#929292]">{target.typeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {inspectorTab === 'checks' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#00D9FF]">
              <ShieldAlert className="h-3.5 w-3.5" /> Engineering Checks
            </div>
            {selected3D.issues.length === 0 ? (
              <div className="flex items-center gap-2 rounded border border-[#20C997]/30 bg-[#20C997]/10 p-3 text-[#20C997]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {selected3D.validationStatus === 'unvalidated'
                    ? 'Run Validation to verify engineering rules for this zone.'
                    : 'No active warnings or critical issues on this zone.'}
                </span>
              </div>
            ) : (
              selected3D.issues.map((iss) => (
                <div
                  key={iss.issueId}
                  className="rounded border border-[#242424] bg-[#101010] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 font-medium text-[#F5F5F5]">
                      <AlertTriangle className="h-3.5 w-3.5 text-[#F5B942]" />
                      {iss.category}
                    </span>
                    <StatusBadge variant={iss.severity}>{iss.severity}</StatusBadge>
                  </div>
                  <p className="text-[11px] text-[#929292]">{iss.description}</p>
                  {iss.suggestedCorrection && (
                    <p className="text-[11px] text-[#00D9FF]">{iss.suggestedCorrection}</p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {inspectorTab === 'simulation' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#00D9FF]">
              <Activity className="h-3.5 w-3.5" /> Simulation Telemetry
            </div>
            <div className="rounded border border-[#242424] bg-[#101010] p-2.5 space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-[#929292]">Evacuation Exit:</span>
                <span className="text-[#F5F5F5]">{evacRoute?.toExitName || 'Not computed'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929292]">Path Distance:</span>
                <span className="text-[#00D9FF]">
                  {evacRoute?.distanceMeters !== null && evacRoute?.distanceMeters !== undefined
                    ? `${evacRoute.distanceMeters} m`
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929292]">Crew Flow Index:</span>
                <span className="text-[#F5F5F5]">
                  {crewNodeActivity ? `${crewNodeActivity.transitLoad} path(s)` : 'Run Crew Sim'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929292]">ECLSS Supply Link:</span>
                <span className="text-[#20C997]">
                  {envNodeState ? (envNodeState.connectedToEclss ? 'Linked' : 'Unlinked') : 'Run Env Sim'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
});
