import React from 'react';
import { Html } from '@react-three/drei';
import { HabitatFurniture } from './HabitatFurniture';

/**
 * Renders each 2D habitat zone as a realistic 3D compartment with:
 * - Floor deck pad
 * - Partition walls with automatic doorway cutout toward connected corridor/center
 * - Proportional interior furniture & equipment
 * - Selection highlight, validation warning state, and optional floating telemetry tag
 */
export const HabitatModules = React.memo(function HabitatModules({
  zones = [],
  selectedZoneIds = [],
  onSelectZone,
  showFurniture = true,
  showBoundaries = true,
  showLabels = true,
  showWarnings = true,
  xRayMode = false,
  explodedFactor = 0,
  hull,
}) {
  const habCx = (hull?.width || 16) / 2;
  const habCz = (hull?.depth || 10) / 2;
  const wallThick = 0.08;

  return (
    <group name="HabitatModules">
      {zones.map((z) => {
        const isSelected = selectedZoneIds.includes(z.zoneId);
        const isCorridor = z.type === 'corridor';
        const isExit = z.type === 'emergency_exit';

        const expX = explodedFactor * (z.center.x - habCx) * 0.35;
        const expZ = explodedFactor * (z.center.z - habCz) * 0.35;

        const warnColor =
          showWarnings && z.validationStatus === 'critical'
            ? '#FF4D4D'
            : showWarnings && z.validationStatus === 'warning'
              ? '#F5B942'
              : null;

        const outlineColor = isSelected ? '#FFFFFF' : warnColor || z.color;
        const doorW = Math.min(1.05, Math.max(0.75, Math.min(z.width, z.depth) * 0.45));

        return (
          <group
            key={z.zoneId}
            name={`Zone-${z.zoneId}`}
            position={[z.center.x + expX, 0, z.center.z + expZ]}
            rotation={[0, z.rotationY || 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectZone?.(z.zoneId, e.shiftKey);
            }}
          >
            {/* Floor Footprint */}
            <mesh position={[0, 0.045, 0]} receiveShadow>
              <boxGeometry args={[z.width, 0.03, z.depth]} />
              <meshStandardMaterial
                color={warnColor || z.color}
                transparent
                opacity={isSelected ? 0.55 : xRayMode ? 0.18 : 0.32}
                roughness={0.5}
              />
            </mesh>

            {/* Boundary Highlight Frame */}
            {showBoundaries && (
              <mesh position={[0, 0.065, 0]}>
                <boxGeometry args={[z.width, 0.015, z.depth]} />
                <meshBasicMaterial color={outlineColor} wireframe />
              </mesh>
            )}

            {/* Interior Partition Walls with Doorway Opening */}
            {!isCorridor && !isExit && (
              <ZonePartitions
                width={z.width}
                depth={z.depth}
                height={z.height}
                wallThick={wallThick}
                doorSide={z.doorSide}
                doorW={doorW}
                color={isSelected ? '#00D9FF' : '#26303D'}
                xRayMode={xRayMode}
                isSelected={isSelected}
              />
            )}

            {/* Proportional Furniture & Equipment */}
            {showFurniture && <HabitatFurniture zone={z} xRayMode={xRayMode} />}

            {/* Floating Zone Label */}
            {showLabels && (
              <Html position={[0, z.height + 0.32, 0]} center distanceFactor={15} zIndexRange={[8, 0]}>
                <div
                  className={`pointer-events-none whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] ${
                    isSelected
                      ? 'border-[#00D9FF] bg-[#050505]/95 text-[#00D9FF]'
                      : warnColor === '#FF4D4D'
                        ? 'border-[#FF4D4D] bg-[#0A0A0A]/90 text-[#FF4D4D]'
                        : warnColor === '#F5B942'
                          ? 'border-[#F5B942] bg-[#0A0A0A]/90 text-[#F5B942]'
                          : 'border-[#242424] bg-[#0A0A0A]/90 text-[#F5F5F5]'
                  }`}
                >
                  {z.name} · {z.width}×{z.depth}m
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
});

const ZonePartitions = React.memo(function ZonePartitions({
  width,
  depth,
  height,
  wallThick,
  doorSide,
  doorW,
  color,
  xRayMode,
  isSelected,
}) {
  const opacity = xRayMode ? 0.14 : isSelected ? 0.45 : 0.28;
  const sideSpanX = Math.max(0.05, (width - doorW) / 2);
  const sideSpanZ = Math.max(0.05, (depth - doorW) / 2);

  return (
    <group>
      {/* North Wall */}
      {doorSide === 'north' ? (
        <>
          <mesh position={[-(width / 2 - sideSpanX / 2), height / 2, -depth / 2]}>
            <boxGeometry args={[sideSpanX, height, wallThick]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[width / 2 - sideSpanX / 2, height / 2, -depth / 2]}>
            <boxGeometry args={[sideSpanX, height, wallThick]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, height / 2, -depth / 2]}>
          <boxGeometry args={[width, height, wallThick]} />
          <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
        </mesh>
      )}

      {/* South Wall */}
      {doorSide === 'south' ? (
        <>
          <mesh position={[-(width / 2 - sideSpanX / 2), height / 2, depth / 2]}>
            <boxGeometry args={[sideSpanX, height, wallThick]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[width / 2 - sideSpanX / 2, height / 2, depth / 2]}>
            <boxGeometry args={[sideSpanX, height, wallThick]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, height / 2, depth / 2]}>
          <boxGeometry args={[width, height, wallThick]} />
          <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
        </mesh>
      )}

      {/* West Wall */}
      {doorSide === 'west' ? (
        <>
          <mesh position={[-width / 2, height / 2, -(depth / 2 - sideSpanZ / 2)]}>
            <boxGeometry args={[wallThick, height, sideSpanZ]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[-width / 2, height / 2, depth / 2 - sideSpanZ / 2]}>
            <boxGeometry args={[wallThick, height, sideSpanZ]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      ) : (
        <mesh position={[-width / 2, height / 2, 0]}>
          <boxGeometry args={[wallThick, height, depth]} />
          <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
        </mesh>
      )}

      {/* East Wall */}
      {doorSide === 'east' ? (
        <>
          <mesh position={[width / 2, height / 2, -(depth / 2 - sideSpanZ / 2)]}>
            <boxGeometry args={[wallThick, height, sideSpanZ]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[width / 2, height / 2, depth / 2 - sideSpanZ / 2]}>
            <boxGeometry args={[wallThick, height, sideSpanZ]} />
            <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      ) : (
        <mesh position={[width / 2, height / 2, 0]}>
          <boxGeometry args={[wallThick, height, depth]} />
          <meshStandardMaterial color={color} transparent opacity={opacity} metalness={0.6} roughness={0.35} />
        </mesh>
      )}
    </group>
  );
});
