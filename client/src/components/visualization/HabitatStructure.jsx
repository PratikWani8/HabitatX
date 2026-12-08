import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Generates realistic structural hull geometry:
 * - Rectangular, Cylindrical, Circular, Modular, Custom hulls
 * - Deck plating, structural ribs, viewport windows, ceiling/roof, ventilation trunk & cable trays
 * - Respects cutaway/transparent/X-ray/exploded visibility states reversibly
 */
export const HabitatStructure = React.memo(function HabitatStructure({
  hull,
  hideRoof = true,
  hiddenWalls = {},
  hiddenModuleIds = [],
  isolatedModuleId = null,
  xRayMode = false,
  transparentExterior = false,
  explodedFactor = 0,
  showStructure = true,
  sectionPlaneY = null,
}) {
  const { shape, width, depth, height, radius, modules = [] } = hull;
  const wallThick = 0.14;
  const roofLift = explodedFactor * 2.8;
  const wallOpacity = xRayMode ? 0.12 : transparentExterior ? 0.24 : 0.72;
  const isTransparent = xRayMode || transparentExterior || wallOpacity < 1;

  const clippingPlanes = useMemo(() => {
    if (sectionPlaneY === null || sectionPlaneY === undefined) return [];
    return [new THREE.Plane(new THREE.Vector3(0, -1, 0), Number(sectionPlaneY))];
  }, [sectionPlaneY]);

  const ribPositionsX = useMemo(() => {
    const ribCountX = Math.max(2, Math.floor(width / 2.5));
    return Array.from({ length: ribCountX }, (_, i) => ((i + 0.5) * width) / ribCountX);
  }, [width]);

  if (!showStructure) return null;

  if (shape === 'Cylindrical' || shape === 'Circular') {
    const r = radius || width / 2;
    const isCylinder = shape === 'Cylindrical';

    return (
      <group name="HabitatStructure-Curved">
        {/* Pressurized Floor Deck */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[r, 0.02, r]} receiveShadow>
          <circleGeometry args={[r, 48]} />
          <meshStandardMaterial color="#11151C" metalness={0.65} roughness={0.42} />
        </mesh>

        {/* Deck Trim Ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[r, 0.03, r]}>
          <ringGeometry args={[Math.max(0.2, r - 0.18), r, 48]} />
          <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={0.25} />
        </mesh>

        {/* Curved Outer Pressure Shell */}
        <mesh position={[r, height / 2, r]}>
          <cylinderGeometry
            args={[
              r,
              r,
              height,
              48,
              1,
              true,
              hiddenWalls.south ? Math.PI * 0.45 : 0,
              hiddenWalls.south ? Math.PI * 1.15 : Math.PI * 2,
            ]}
          />
          <meshStandardMaterial
            color={xRayMode ? '#00D9FF' : '#1E2530'}
            transparent
            opacity={xRayMode ? 0.12 : transparentExterior ? 0.22 : 0.42}
            wireframe={xRayMode}
            side={THREE.DoubleSide}
            metalness={0.8}
            roughness={0.28}
            clippingPlanes={clippingPlanes}
          />
        </mesh>

        {/* Structural Radial Ribs */}
        {[0, 1, 2, 3].map((idx) => {
          const angle = (idx * Math.PI) / 2;
          return (
            <mesh
              key={`rib-${idx}`}
              position={[r + Math.cos(angle) * (r - 0.08), height / 2, r + Math.sin(angle) * (r - 0.08)]}
              rotation={[0, -angle, 0]}
            >
              <boxGeometry args={[0.14, height, 0.16]} />
              <meshStandardMaterial color="#2C3440" metalness={0.85} roughness={0.25} />
            </mesh>
          );
        })}

        {/* Overhead Ventilation Ring & Lighting */}
        {!hideRoof && (
          <group position={[r, height + roofLift, r]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[r, 48]} />
              <meshStandardMaterial
                color="#141922"
                transparent={isTransparent}
                opacity={xRayMode ? 0.14 : 0.85}
                side={THREE.DoubleSide}
                metalness={0.7}
                roughness={0.35}
              />
            </mesh>
            {isCylinder && (
              <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r * 0.55, 0.09, 10, 36]} />
                <meshStandardMaterial color="#38BDF8" metalness={0.8} roughness={0.3} />
              </mesh>
            )}
          </group>
        )}
      </group>
    );
  }

  if ((shape === 'Modular' || shape === 'Custom') && modules.length > 0) {
    return (
      <group name="HabitatStructure-Modular">
        {modules.map((m, idx) => {
          if (hiddenModuleIds.includes(m.id)) return null;
          if (isolatedModuleId && isolatedModuleId !== m.id) return null;

          const cx = m.x + m.width / 2;
          const cz = m.y + m.height / 2;
          // Radial separation around habitat centroid when exploded
          const habCx = width / 2;
          const habCz = depth / 2;
          const offsetX = explodedFactor * (cx - habCx) * 0.45;
          const offsetZ = explodedFactor * (cz - habCz) * 0.45;

          return (
            <group key={m.id} position={[cx + offsetX, 0, cz + offsetZ]} name={`Module-${m.id}`}>
              {/* Floor Deck */}
              <mesh position={[0, 0.02, 0]} receiveShadow>
                <boxGeometry args={[m.width, 0.04, m.height]} />
                <meshStandardMaterial color="#11151C" metalness={0.65} roughness={0.42} />
              </mesh>

              {/* Perimeter Walls */}
              {!hiddenWalls.north && (
                <mesh position={[0, height / 2, -m.height / 2]}>
                  <boxGeometry args={[m.width, height, wallThick]} />
                  <meshStandardMaterial
                    color={xRayMode ? '#00D9FF' : '#1E2530'}
                    transparent={isTransparent}
                    opacity={wallOpacity}
                    wireframe={xRayMode}
                    metalness={0.8}
                    roughness={0.28}
                    clippingPlanes={clippingPlanes}
                  />
                </mesh>
              )}
              {!hiddenWalls.south && (
                <mesh position={[0, height / 2, m.height / 2]}>
                  <boxGeometry args={[m.width, height, wallThick]} />
                  <meshStandardMaterial
                    color={xRayMode ? '#00D9FF' : '#1A2029'}
                    transparent={isTransparent}
                    opacity={xRayMode ? 0.1 : 0.28}
                    wireframe={xRayMode}
                    metalness={0.8}
                    clippingPlanes={clippingPlanes}
                  />
                </mesh>
              )}
              {!hiddenWalls.west && (
                <mesh position={[-m.width / 2, height / 2, 0]}>
                  <boxGeometry args={[wallThick, height, m.height]} />
                  <meshStandardMaterial
                    color={xRayMode ? '#00D9FF' : '#1E2530'}
                    transparent={isTransparent}
                    opacity={wallOpacity}
                    wireframe={xRayMode}
                    metalness={0.8}
                    clippingPlanes={clippingPlanes}
                  />
                </mesh>
              )}
              {!hiddenWalls.east && (
                <mesh position={[m.width / 2, height / 2, 0]}>
                  <boxGeometry args={[wallThick, height, m.height]} />
                  <meshStandardMaterial
                    color={xRayMode ? '#00D9FF' : '#1A2029'}
                    transparent={isTransparent}
                    opacity={xRayMode ? 0.1 : 0.28}
                    wireframe={xRayMode}
                    metalness={0.8}
                    clippingPlanes={clippingPlanes}
                  />
                </mesh>
              )}

              {/* Docking Collar / Inter-Module Ring */}
              {idx > 0 && (
                <mesh position={[-m.width / 2, 1.15, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.85, 0.85, 0.25, 20, 1, true]} />
                  <meshStandardMaterial color="#00D9FF" metalness={0.85} roughness={0.25} side={THREE.DoubleSide} />
                </mesh>
              )}

              {/* Ceiling / Roof */}
              {!hideRoof && (
                <mesh position={[0, height + roofLift, 0]}>
                  <boxGeometry args={[m.width, 0.08, m.height]} />
                  <meshStandardMaterial
                    color="#141922"
                    transparent={isTransparent}
                    opacity={xRayMode ? 0.15 : 0.85}
                    metalness={0.7}
                  />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    );
  }

  // Rectangular Habitat Hull
  return (
    <group name="HabitatStructure-Rectangular">
      {/* Main Structural Deck */}
      <mesh position={[width / 2, 0.02, depth / 2]} receiveShadow>
        <boxGeometry args={[width, 0.04, depth]} />
        <meshStandardMaterial color="#11151C" metalness={0.65} roughness={0.44} />
      </mesh>

      {/* North Wall (Back) + Recessed Viewport Windows */}
      {!hiddenWalls.north && (
        <group position={[width / 2, height / 2, 0]}>
          <mesh>
            <boxGeometry args={[width, height, wallThick]} />
            <meshStandardMaterial
              color={xRayMode ? '#00D9FF' : '#1C222C'}
              transparent={isTransparent}
              opacity={wallOpacity}
              wireframe={xRayMode}
              metalness={0.8}
              roughness={0.28}
              clippingPlanes={clippingPlanes}
            />
          </mesh>
          {/* Viewport Windows */}
          {[width * -0.25, width * 0.25].map((wx, idx) => (
            <mesh key={`win-n-${idx}`} position={[wx, 0.25, wallThick / 2 + 0.01]}>
              <boxGeometry args={[1.4, 0.7, 0.04]} />
              <meshStandardMaterial
                color="#0EA5E9"
                emissive="#0369A1"
                emissiveIntensity={0.45}
                transparent
                opacity={0.7}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* South Wall (Front, translucent by default for clear viewing) */}
      {!hiddenWalls.south && (
        <mesh position={[width / 2, height / 2, depth]}>
          <boxGeometry args={[width, height, wallThick]} />
          <meshStandardMaterial
            color={xRayMode ? '#00D9FF' : '#181E27'}
            transparent
            opacity={xRayMode ? 0.1 : transparentExterior ? 0.16 : 0.24}
            wireframe={xRayMode}
            metalness={0.8}
            clippingPlanes={clippingPlanes}
          />
        </mesh>
      )}

      {/* West Wall */}
      {!hiddenWalls.west && (
        <mesh position={[0, height / 2, depth / 2]}>
          <boxGeometry args={[wallThick, height, depth]} />
          <meshStandardMaterial
            color={xRayMode ? '#00D9FF' : '#1C222C'}
            transparent={isTransparent}
            opacity={wallOpacity}
            wireframe={xRayMode}
            metalness={0.8}
            clippingPlanes={clippingPlanes}
          />
        </mesh>
      )}

      {/* East Wall */}
      {!hiddenWalls.east && (
        <mesh position={[width, height / 2, depth / 2]}>
          <boxGeometry args={[wallThick, height, depth]} />
          <meshStandardMaterial
            color={xRayMode ? '#00D9FF' : '#181E27'}
            transparent
            opacity={xRayMode ? 0.1 : transparentExterior ? 0.16 : 0.26}
            wireframe={xRayMode}
            metalness={0.8}
            clippingPlanes={clippingPlanes}
          />
        </mesh>
      )}

      {/* Interior Structural Ribs along North Wall */}
      {ribPositionsX.map((rx, idx) => (
        <mesh key={`srib-${idx}`} position={[rx, height / 2, 0.1]}>
          <boxGeometry args={[0.14, height, 0.14]} />
          <meshStandardMaterial color="#2D3748" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Overhead Ventilation Duct & Cable Tray Spine */}
      <group position={[width / 2, height - 0.18 + roofLift, depth / 2]}>
        <mesh position={[0, 0, -0.35]}>
          <boxGeometry args={[Math.max(2, width - 1), 0.16, 0.26]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.04, 0.35]}>
          <boxGeometry args={[Math.max(2, width - 1), 0.08, 0.22]} />
          <meshStandardMaterial color="#F5B942" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* Ceiling / Roof */}
      {!hideRoof && (
        <group position={[width / 2, height + roofLift, depth / 2]}>
          <mesh>
            <boxGeometry args={[width, 0.08, depth]} />
            <meshStandardMaterial
              color="#141922"
              transparent={isTransparent}
              opacity={xRayMode ? 0.15 : 0.88}
              metalness={0.7}
            />
          </mesh>
          {/* Ceiling LED Lighting Strips */}
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[Math.max(2, width - 2), 0.03, 0.18]} />
            <meshStandardMaterial color="#E0F7FF" emissive="#00D9FF" emissiveIntensity={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
});
