import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useViewer3DStore } from '../../store/viewer3DStore';

function interpolateWaypoints(waypoints = [], t = 0) {
  if (waypoints.length === 0) return { x: 0, y: 0.8, z: 0 };
  if (waypoints.length === 1) return waypoints[0];
  const segCount = waypoints.length - 1;
  const scaled = Math.max(0, Math.min(0.9999, t)) * segCount;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  const a = waypoints[idx];
  const b = waypoints[idx + 1];
  return {
    x: a.x + (b.x - a.x) * localT,
    y: a.y + (b.y - a.y) * localT,
    z: a.z + (b.z - a.z) * localT,
  };
}

export const SimulationRenderer = React.memo(function SimulationRenderer({
  sceneData,
  crewSimData,
  envSimData,
}) {
  const activeSimulation = useViewer3DStore((s) => s.activeSimulation);
  const failedResourceZoneId = useViewer3DStore((s) => s.failedResourceZoneId);

  const progressRef = useRef(useViewer3DStore.getState().simProgress);
  const lastUiSyncRef = useRef(0);
  const agentRefs = useRef(new Map());
  const airRefs = useRef(new Map());

  const allAgents = useMemo(() => {
    if (!sceneData) return [];
    if (activeSimulation === 'crew_movement' && crewSimData?.paths?.length > 0) {
      return crewSimData.paths.map((p) => ({
        id: p.agentId,
        label: `${p.role} -> ${p.toZoneName}`,
        waypoints: p.waypoints3D || [],
        color: '#4D9DFF',
      }));
    }
    if (activeSimulation === 'evacuation' && sceneData.evacuationRoutes?.length > 0) {
      return sceneData.evacuationRoutes
        .filter((r) => r.reachable && r.waypoints3D?.length >= 2)
        .map((r, idx) => ({
          id: `evac_${r.fromZoneId}_${idx}`,
          label: `${r.fromZoneName} -> ${r.toExitName}`,
          waypoints: r.waypoints3D,
          color: '#20C997',
        }));
    }
    return [];
  }, [sceneData, activeSimulation, crewSimData]);

  const airStreams = useMemo(() => {
    if (!sceneData || activeSimulation !== 'airflow' || !envSimData?.airflowStreams?.length) {
      return [];
    }
    return envSimData.airflowStreams.map((s, idx) => ({
      id: `airp_${idx}`,
      waypoints: s.waypoints3D || [],
      phaseOffset: idx * 0.17,
    }));
  }, [sceneData, activeSimulation, envSimData]);

  const failedZone = useMemo(() => {
    if (!sceneData || activeSimulation !== 'resource_failure' || !failedResourceZoneId) {
      return null;
    }
    return sceneData.zones.find((z) => z.zoneId === failedResourceZoneId) || null;
  }, [sceneData, activeSimulation, failedResourceZoneId]);

  const applyPositions = useCallback(
    (t) => {
      for (const agent of allAgents) {
        const obj = agentRefs.current.get(agent.id);
        if (obj) {
          const p = interpolateWaypoints(agent.waypoints, t);
          obj.position.set(p.x, 0.85, p.z);
        }
      }
      for (const stream of airStreams) {
        const obj = airRefs.current.get(stream.id);
        if (obj) {
          const p = interpolateWaypoints(stream.waypoints, (t + stream.phaseOffset) % 1);
          obj.position.set(p.x, p.y, p.z);
        }
      }
    },
    [allAgents, airStreams]
  );

  // Apply initial positions & sync manual scrubbing when paused
  useEffect(() => {
    progressRef.current = useViewer3DStore.getState().simProgress;
    applyPositions(progressRef.current);

    return useViewer3DStore.subscribe((state) => {
      if (!state.isPlaying && state.simProgress !== progressRef.current) {
        progressRef.current = state.simProgress;
        applyPositions(state.simProgress);
      }
    });
  }, [applyPositions]);

  useFrame((_, delta) => {
    const state = useViewer3DStore.getState();
    if (!state.isPlaying) return;

    const next = progressRef.current + delta * 0.14 * state.simSpeed;
    progressRef.current = next >= 1 ? 0 : next;
    applyPositions(progressRef.current);

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastUiSyncRef.current >= 100) {
      lastUiSyncRef.current = now;
      state.setSimProgress(progressRef.current);
    }
  });

  if (!sceneData) return null;

  return (
    <group name="SimulationRenderer">
      {allAgents.map((agent) => {
        const initPos = interpolateWaypoints(agent.waypoints, progressRef.current);
        return (
          <group
            key={agent.id}
            ref={(el) => {
              if (el) agentRefs.current.set(agent.id, el);
              else agentRefs.current.delete(agent.id);
            }}
            position={[initPos.x, 0.85, initPos.z]}
          >
            <mesh position={[0, 0, 0]}>
              <capsuleGeometry args={[0.16, 0.72, 6, 10]} />
              <meshStandardMaterial color={agent.color} emissive={agent.color} emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <sphereGeometry args={[0.15, 12, 12]} />
              <meshStandardMaterial color="#F5F5F5" metalness={0.3} roughness={0.2} />
            </mesh>
            <Html position={[0, 1.05, 0]} center zIndexRange={[8, 0]}>
              <div className="pointer-events-none whitespace-nowrap rounded border border-[#242424] bg-[#050505]/90 px-1.5 py-0.5 font-mono text-[9px] text-[#F5F5F5]">
                {agent.label}
              </div>
            </Html>
          </group>
        );
      })}

      {airStreams.map((ap) => {
        const initPos = interpolateWaypoints(ap.waypoints, (progressRef.current + ap.phaseOffset) % 1);
        return (
          <mesh
            key={ap.id}
            ref={(el) => {
              if (el) airRefs.current.set(ap.id, el);
              else airRefs.current.delete(ap.id);
            }}
            position={[initPos.x, initPos.y, initPos.z]}
          >
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#00D9FF" />
          </mesh>
        );
      })}

      {failedZone && (
        <mesh position={[failedZone.center.x, failedZone.height + 0.5, failedZone.center.z]}>
          <sphereGeometry args={[0.32, 16, 16]} />
          <meshStandardMaterial color="#FF4D4D" emissive="#FF4D4D" emissiveIntensity={0.9} />
        </mesh>
      )}
    </group>
  );
});
