import React, { useMemo } from 'react';
import { Line, Html } from '@react-three/drei';

function interpolateColor(load = 0.35) {
  if (load >= 0.72) return '#FF4D4D';
  if (load >= 0.55) return '#F5B942';
  return '#20C997';
}

export const VisualizationLayers = React.memo(function VisualizationLayers({
  sceneData,
  layers,
  crewSimData,
  envSimData,
  onSelectZone,
}) {
  const zones = sceneData?.zones;
  const evacuationRoutes = sceneData?.evacuationRoutes;
  const evacuationAnalysis = sceneData?.evacuationAnalysis;

  const { zoneById, zoneByName } = useMemo(() => {
    const byId = new Map();
    const byName = new Map();
    for (const z of zones || []) {
      byId.set(z.zoneId, z);
      byName.set(z.name, z);
    }
    return { zoneById: byId, zoneByName: byName };
  }, [zones]);

  const warningZones = useMemo(
    () =>
      (zones || []).filter(
        (z) => z.validationStatus === 'critical' || z.validationStatus === 'warning'
      ),
    [zones]
  );

  const congestedVisits = useMemo(
    () => (crewSimData?.zoneVisits || []).filter((v) => v.congested),
    [crewSimData]
  );

  if (!sceneData) return null;

  return (
    <group name="VisualizationLayers">
      {/* C. Emergency Evacuation Routes & Exit Beacons */}
      {layers.evacuation &&
        (evacuationRoutes || []).map((route, idx) => {
          if (!route.waypoints3D || route.waypoints3D.length < 2) return null;
          const pts = route.waypoints3D.map((p) => [p.x, p.y, p.z]);
          const midPt = pts[Math.floor(pts.length / 2)];
          return (
            <group key={`evac-route-${idx}`}>
              <Line
                points={pts}
                color={route.reachable ? '#20C997' : '#FF4D4D'}
                lineWidth={3}
                dashed
                dashSize={0.45}
                gapSize={0.2}
              />
              {route.reachable && (
                <Html position={[midPt[0], 0.55, midPt[2]]} center zIndexRange={[8, 0]}>
                  <div className="pointer-events-none whitespace-nowrap rounded border border-[#20C997]/60 bg-[#050505]/90 px-1.5 py-0.5 font-mono text-[9px] text-[#20C997]">
                    {route.distanceMeters}m → {route.toExitName}
                  </div>
                </Html>
              )}
            </group>
          );
        })}

      {/* Unreachable Zone Red Markers */}
      {layers.evacuation &&
        (evacuationAnalysis?.unreachableZones || []).map((name) => {
          const z = zoneByName.get(name);
          if (!z) return null;
          return (
            <mesh key={`unreach-${z.zoneId}`} position={[z.center.x, z.height + 0.5, z.center.z]}>
              <octahedronGeometry args={[0.25]} />
              <meshStandardMaterial color="#FF4D4D" emissive="#FF4D4D" emissiveIntensity={0.8} />
            </mesh>
          );
        })}

      {/* B. Crew Movement Paths & Congested Corridors */}
      {layers.crewMovement &&
        (crewSimData?.paths || []).map((p, idx) => {
          if (!p.waypoints3D || p.waypoints3D.length < 2) return null;
          const pts = p.waypoints3D.map((wp) => [wp.x, 0.35 + idx * 0.03, wp.z]);
          return (
            <Line
              key={`crew-path-${p.agentId}`}
              points={pts}
              color="#4D9DFF"
              lineWidth={2.2}
              transparent
              opacity={0.85}
            />
          );
        })}

      {layers.crewMovement &&
        congestedVisits.map((v) => {
          const z = zoneById.get(v.zoneId);
          if (!z) return null;
          return (
            <mesh key={`cong-${z.zoneId}`} position={[z.center.x, 0.08, z.center.z]}>
              <boxGeometry args={[z.width * 0.95, 0.03, z.depth * 0.95]} />
              <meshBasicMaterial color="#F5B942" transparent opacity={0.4} />
            </mesh>
          );
        })}

      {/* E. Temperature Distribution Overlay (from Environment Simulation) */}
      {layers.temperature &&
        (envSimData?.zones || []).map((ez) => {
          const z = zoneById.get(ez.zoneId);
          if (!z) return null;
          const col = interpolateColor(ez.relativeThermalLoad);
          return (
            <group key={`therm-${z.zoneId}`} position={[z.center.x, 0.09, z.center.z]}>
              <mesh>
                <boxGeometry args={[z.width * 0.92, 0.03, z.depth * 0.92]} />
                <meshBasicMaterial color={col} transparent opacity={0.48} />
              </mesh>
              <Html position={[0, 0.4, 0]} center zIndexRange={[8, 0]}>
                <div className="pointer-events-none whitespace-nowrap rounded border border-[#242424] bg-[#050505]/90 px-1.5 py-0.5 font-mono text-[9px] text-[#F5F5F5]">
                  HEAT IDX: {Math.round(ez.relativeThermalLoad * 100)}%
                </div>
              </Html>
            </group>
          );
        })}

      {/* F. Radiation Shielding Zones */}
      {layers.radiationShielding &&
        (envSimData?.zones || []).map((ez) => {
          const z = zoneById.get(ez.zoneId);
          if (!z) return null;
          const isStormShelter = ez.shieldingCategory === 'storm-shelter-priority';
          return (
            <mesh key={`rad-${z.zoneId}`} position={[z.center.x, z.height / 2, z.center.z]}>
              <boxGeometry args={[z.width + 0.14, z.height + 0.12, z.depth + 0.14]} />
              <meshStandardMaterial
                color={isStormShelter ? '#20C997' : '#4D9DFF'}
                transparent
                opacity={isStormShelter ? 0.2 : 0.08}
                wireframe={!isStormShelter}
              />
            </mesh>
          );
        })}

      {/* G. Resource Networks (O2, Water, Power) */}
      {layers.resourceNetworks &&
        (envSimData?.networkLinks || []).map((link) => {
          const color = !link.active
            ? '#FF4D4D'
            : link.resourceType === 'oxygen'
              ? '#00D9FF'
              : link.resourceType === 'water'
                ? '#4D9DFF'
                : '#F5B942';
          const yOffset =
            link.resourceType === 'oxygen' ? 2.2 : link.resourceType === 'water' ? 2.05 : 2.35;
          return (
            <Line
              key={link.id}
              points={[
                [link.from.x, yOffset, link.from.y],
                [link.to.x, yOffset, link.to.y],
              ]}
              color={color}
              lineWidth={link.active ? 1.8 : 2.6}
              dashed={!link.active}
              dashSize={0.25}
              gapSize={0.15}
            />
          );
        })}

      {/* D. Air Circulation Streamlines */}
      {layers.airCirculation &&
        (envSimData?.airflowStreams || []).map((stream, idx) => {
          if (!stream.waypoints3D || stream.waypoints3D.length < 2) return null;
          return (
            <Line
              key={`air-${idx}`}
              points={stream.waypoints3D.map((p) => [p.x, p.y, p.z])}
              color="#38BDF8"
              lineWidth={1.6}
              transparent
              opacity={0.75}
            />
          );
        })}

      {/* I. Engineering Warnings (clickable 3D beacons) */}
      {layers.engineeringWarnings &&
        warningZones.map((z) => {
          const color = z.validationStatus === 'critical' ? '#FF4D4D' : '#F5B942';
          return (
            <group
              key={`warn-beacon-${z.zoneId}`}
              position={[z.center.x, z.height + 0.72, z.center.z]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectZone?.(z.zoneId, false);
              }}
            >
              <mesh>
                <coneGeometry args={[0.18, 0.36, 4]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.65} />
              </mesh>
            </group>
          );
        })}
    </group>
  );
});
