import React from 'react';
import { Line, Html } from '@react-three/drei';

/**
 * 3D Measurement Tools Overlay:
 * - Renders active point-to-point ruler segments and metre callouts
 * - Renders floor-level dimension lines for selected zone or hull dimensions
 */
export const MeasurementTools = React.memo(function MeasurementTools({
  hull,
  zones = [],
  selectedZoneIds = [],
  activeTool = 'select',
  measurementPoints = [],
  measurementResults = [],
  showZoneDimensions = true,
  onAddPoint,
}) {
  const selectedZone =
    selectedZoneIds.length === 1
      ? zones.find((z) => z.zoneId === selectedZoneIds[0])
      : null;

  return (
    <group name="MeasurementTools">
      {/* Interactive floor click plane when Measure Tool is active */}
      {activeTool === 'measure' && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[(hull?.width || 16) / 2, 0.08, (hull?.depth || 10) / 2]}
          onClick={(e) => {
            e.stopPropagation();
            const pt = e.point;
            onAddPoint?.({
              x: Number(pt.x.toFixed(2)),
              y: 0.1,
              z: Number(pt.z.toFixed(2)),
            });
          }}
        >
          <planeGeometry args={[Math.max(30, (hull?.width || 16) + 8), Math.max(30, (hull?.depth || 10) + 8)]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}

      {/* Pending measurement start marker */}
      {measurementPoints.map((pt, idx) => (
        <mesh key={`mp-${idx}`} position={[pt.x, 0.16, pt.z]}>
          <sphereGeometry args={[0.14, 14, 14]} />
          <meshBasicMaterial color="#00D9FF" />
        </mesh>
      ))}

      {/* Completed point-to-point measurements */}
      {measurementResults.map((m) => {
        const midX = (m.a.x + m.b.x) / 2;
        const midZ = (m.a.z + m.b.z) / 2;
        return (
          <group key={m.id}>
            <Line
              points={[
                [m.a.x, 0.18, m.a.z],
                [m.b.x, 0.18, m.b.z],
              ]}
              color="#00D9FF"
              lineWidth={2.5}
            />
            <mesh position={[m.a.x, 0.18, m.a.z]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshBasicMaterial color="#00D9FF" />
            </mesh>
            <mesh position={[m.b.x, 0.18, m.b.z]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshBasicMaterial color="#00D9FF" />
            </mesh>
            <Html position={[midX, 0.45, midZ]} center zIndexRange={[8, 0]}>
              <div className="pointer-events-none whitespace-nowrap rounded border border-[#00D9FF] bg-[#050505]/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00D9FF]">
                {m.distance.toFixed(2)} m
              </div>
            </Html>
          </group>
        );
      })}

      {/* Hull & Selected Zone Dimension Guides */}
      {showZoneDimensions && selectedZone && (
        <group>
          <Line
            points={[
              [selectedZone.x, 0.12, selectedZone.y - 0.3],
              [selectedZone.x + selectedZone.width, 0.12, selectedZone.y - 0.3],
            ]}
            color="#F5B942"
            lineWidth={2}
          />
          <Html
            position={[selectedZone.center.x, 0.35, selectedZone.y - 0.35]}
            center
            zIndexRange={[8, 0]}
          >
            <div className="pointer-events-none whitespace-nowrap rounded border border-[#F5B942]/60 bg-[#050505]/90 px-1.5 py-0.5 font-mono text-[10px] text-[#F5B942]">
              W: {selectedZone.width}m · D: {selectedZone.depth}m · H: {hull?.height || 3.5}m
            </div>
          </Html>
        </group>
      )}
    </group>
  );
});
