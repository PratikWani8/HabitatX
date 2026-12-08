import React from 'react';
import { Play, Pause, RotateCcw, Activity, AlertTriangle } from 'lucide-react';
import { useViewer3DStore } from '../../store/viewer3DStore';

export const SimulationTimelineBar = React.memo(function SimulationTimelineBar({
  zones = [],
  crewSimData,
  envSimData,
  evacuationAnalysis,
  clearanceWarnings = [],
  onRunSimulation,
}) {
  const activeSimulation = useViewer3DStore((s) => s.activeSimulation);
  const setActiveSimulation = useViewer3DStore((s) => s.setActiveSimulation);
  const isPlaying = useViewer3DStore((s) => s.isPlaying);
  const setIsPlaying = useViewer3DStore((s) => s.setIsPlaying);
  const simSpeed = useViewer3DStore((s) => s.simSpeed);
  const setSimSpeed = useViewer3DStore((s) => s.setSimSpeed);
  const simProgress = useViewer3DStore((s) => s.simProgress);
  const setSimProgress = useViewer3DStore((s) => s.setSimProgress);
  const failedResourceZoneId = useViewer3DStore((s) => s.failedResourceZoneId);
  const setFailedResourceZoneId = useViewer3DStore((s) => s.setFailedResourceZoneId);
  const simLog = useViewer3DStore((s) => s.simLog);

  const systemZones = zones.filter((z) => z.type === 'life_support' || z.type === 'utility');

  return (
    <div className="flex h-auto max-h-[38dvh] lg:h-36 shrink-0 flex-col border-t border-[#242424] bg-[#0A0A0A] text-xs">
      {/* Top Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 font-mono text-[10px] uppercase text-[#00D9FF]">
            <Activity className="h-3.5 w-3.5" /> SIMULATION
          </span>
          <select
            aria-label="Simulation Type"
            value={activeSimulation}
            onChange={(e) => setActiveSimulation(e.target.value)}
            className="rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px] text-[#F5F5F5]"
          >
            <option value="evacuation">Emergency Evacuation</option>
            <option value="crew_movement">Crew Movement</option>
            <option value="airflow">Air Circulation (ECLSS)</option>
            <option value="temperature">Thermal Load Overlay</option>
            <option value="resource_failure">Resource Failure</option>
          </select>

          {activeSimulation === 'resource_failure' && (
            <select
              aria-label="Select Failed System"
              value={failedResourceZoneId || ''}
              onChange={(e) => {
                const val = e.target.value || null;
                setFailedResourceZoneId(val);
                onRunSimulation?.('resource_failure', val);
              }}
              className="rounded border border-[#FF4D4D]/40 bg-[#101010] px-2 py-1 text-[11px] text-[#FF4D4D]"
            >
              <option value="">Select Failed System...</option>
              {systemZones.map((z) => (
                <option key={z.zoneId} value={z.zoneId}>
                  Fail: {z.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => onRunSimulation?.(activeSimulation, failedResourceZoneId)}
            className="rounded border border-[#00D9FF]/50 bg-[#00D9FF]/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/25"
          >
            COMPUTE SIM
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="inline-flex items-center gap-1 rounded border border-[#20C997]/50 bg-[#20C997]/15 px-2.5 py-1 text-[11px] font-medium text-[#20C997]"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setSimProgress(0);
            }}
            aria-label="Restart Timeline"
            className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5]"
            title="Restart Timeline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <select
            aria-label="Simulation Playback Speed"
            value={simSpeed}
            onChange={(e) => setSimSpeed(Number(e.target.value))}
            className="rounded border border-[#242424] bg-[#101010] px-1.5 py-1 font-mono text-[10px] text-[#F5F5F5]"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
          </select>
        </div>

        {/* Scrubber */}
        <div className="flex w-full items-center gap-2 sm:w-auto sm:min-w-[160px] sm:max-w-xs sm:flex-1">
          <input
            aria-label="Simulation Timeline Progress"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={simProgress}
            onChange={(e) => setSimProgress(Number(e.target.value))}
            className="w-full accent-[#20C997]"
          />
          <span className="w-9 text-right font-mono text-[10px] text-[#929292]">
            {Math.round(simProgress * 100)}%
          </span>
        </div>
      </div>

      {/* Status & Log Row */}
      <div className="grid flex-1 grid-cols-1 gap-2 overflow-y-auto px-3 py-2 md:grid-cols-2">
        <div className="space-y-1 text-[11px]" aria-live="polite">
          <div className="font-mono text-[10px] uppercase text-[#929292]">
            SIMULATION STATUS &amp; TELEMETRY
          </div>
          {activeSimulation === 'evacuation' && (
            <p className="text-[#929292]">
              Accessible Exits:{' '}
              <strong className="text-[#20C997]">
                {evacuationAnalysis?.accessibleExits ?? 0}/{evacuationAnalysis?.totalExits ?? 0}
              </strong>{' '}
              | Unreachable Zones:{' '}
              <strong className="text-[#FF4D4D]">
                {evacuationAnalysis?.unreachableZones?.length ?? 0}
              </strong>
              . (Graph pathfinding distances only; no unmodeled evacuation duration claimed.)
            </p>
          )}
          {activeSimulation === 'crew_movement' && (
            <p className="text-[#929292]">
              {crewSimData?.available
                ? `Active Paths: ${crewSimData.paths.length} | Congested Corridors: ${
                    crewSimData.congestedCorridors.length
                      ? crewSimData.congestedCorridors.join(', ')
                      : 'None'
                  }`
                : crewSimData?.reason || 'Click COMPUTE SIM to trace crew movement paths.'}
            </p>
          )}
          {['airflow', 'temperature', 'resource_failure'].includes(activeSimulation) && (
            <p className="text-[#929292]">
              {envSimData
                ? envSimData.missingSystems?.length > 0
                  ? envSimData.missingSystems.join(' ')
                  : `ECLSS Streams: ${envSimData.airflowStreams.length} | Network Links: ${envSimData.networkLinks.length}. ${envSimData.disclaimer}`
                : 'Click COMPUTE SIM to inspect ECLSS airflow, thermal load index, and resource dependencies.'}
            </p>
          )}
          {clearanceWarnings.length > 0 && (
            <p className="flex items-center gap-1 text-[#F5B942]">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>{clearanceWarnings[0].message}</span>
            </p>
          )}
        </div>

        <div className="space-y-1 border-t border-[#242424] pt-1 md:border-l md:border-t-0 md:pl-3 md:pt-0">
          <div className="font-mono text-[10px] uppercase text-[#929292]">EVENT LOG</div>
          {simLog.length === 0 ? (
            <div className="text-[11px] text-[#858585]">No simulation events logged yet.</div>
          ) : (
            <div className="max-h-14 space-y-0.5 overflow-y-auto font-mono text-[10px] text-[#929292]">
              {simLog.slice(0, 4).map((entry) => (
                <div key={entry.id}>
                  [{entry.time}] {entry.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
