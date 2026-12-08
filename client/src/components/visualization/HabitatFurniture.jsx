import React from 'react';
import * as THREE from 'three';

/**
 * Renders proportional, domain-authentic 3D interior equipment and furniture
 * tailored to each habitat compartment type.
 * Geometry is structured cleanly for future GLTF/GLB asset swapping.
 */
export const HabitatFurniture = React.memo(function HabitatFurniture({ zone, xRayMode = false }) {
  const { type, width, depth } = zone;
  const usableW = Math.max(0.5, width - 0.32);
  const usableD = Math.max(0.5, depth - 0.32);

  if (xRayMode) {
    return null;
  }

  if (type === 'sleeping') {
    const bunkCount = width >= 4.2 ? 2 : 1;
    const bunkW = Math.min(2.0, (usableW - 0.3) / bunkCount);
    const bunkD = Math.min(1.05, usableD * 0.6);

    return (
      <group name={`Furniture-Sleeping-${zone.zoneId}`}>
        {Array.from({ length: bunkCount }).map((_, idx) => {
          const bx = bunkCount === 2 ? (idx === 0 ? -usableW * 0.24 : usableW * 0.24) : 0;
          return (
            <group key={idx} position={[bx, 0, -usableD * 0.12]}>
              {/* Lower & Upper Sleep Pod Frame */}
              <mesh position={[0, 0.28, 0]}>
                <boxGeometry args={[bunkW, 0.42, bunkD]} />
                <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.52, 0]}>
                <boxGeometry args={[bunkW * 0.92, 0.12, bunkD * 0.88]} />
                <meshStandardMaterial color="#1D4ED8" roughness={0.65} />
              </mesh>
              <mesh position={[-bunkW * 0.32, 0.62, 0]}>
                <boxGeometry args={[0.32, 0.1, bunkD * 0.65]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.7} />
              </mesh>
              {/* Privacy Partition & Overhead Locker */}
              <mesh position={[0, 1.55, -bunkD * 0.35]}>
                <boxGeometry args={[bunkW, 0.35, 0.32]} />
                <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
              </mesh>
              {/* Personal Reading Light */}
              <mesh position={[-bunkW * 0.38, 1.12, -bunkD * 0.4]}>
                <boxGeometry args={[0.16, 0.05, 0.08]} />
                <meshStandardMaterial color="#93C5FD" emissive="#60A5FA" emissiveIntensity={0.8} />
              </mesh>
            </group>
          );
        })}
        {/* Crew Stowage Locker */}
        <mesh position={[usableW * 0.36, 0.9, usableD * 0.25]}>
          <boxGeometry args={[Math.min(0.55, usableW * 0.22), 1.75, Math.min(0.55, usableD * 0.28)]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (type === 'exercise') {
    const treadW = Math.min(1.8, usableW * 0.45);
    const treadD = Math.min(0.95, usableD * 0.45);
    return (
      <group name={`Furniture-Exercise-${zone.zoneId}`}>
        {/* Vibration-Isolated Treadmill Deck */}
        <group position={[-usableW * 0.22, 0, 0]}>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[treadW, 0.18, treadD]} />
            <meshStandardMaterial color="#18181B" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[treadW * 0.4, 0.65, 0]}>
            <boxGeometry args={[0.12, 1.05, treadD * 0.85]} />
            <meshStandardMaterial color="#F97316" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[treadW * 0.36, 1.15, 0]}>
            <boxGeometry args={[0.25, 0.2, treadD * 0.6]} />
            <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={0.35} />
          </mesh>
        </group>

        {/* ARED Resistive Exercise Rig */}
        <group position={[usableW * 0.24, 0, -usableD * 0.1]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[Math.min(1.2, usableW * 0.35), 0.12, Math.min(1.1, usableD * 0.5)]} />
            <meshStandardMaterial color="#27272A" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.95, -0.25]}>
            <boxGeometry args={[0.16, 1.8, 0.16]} />
            <meshStandardMaterial color="#EA580C" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.15, 0.05]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, Math.min(1.1, usableW * 0.34), 10]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>
    );
  }

  if (type === 'medical') {
    return (
      <group name={`Furniture-Medical-${zone.zoneId}`}>
        {/* Examination / Trauma Restraint Table */}
        <mesh position={[-usableW * 0.15, 0.45, 0]}>
          <boxGeometry args={[Math.min(2.0, usableW * 0.58), 0.14, Math.min(0.85, usableD * 0.45)]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.25} roughness={0.35} />
        </mesh>
        <mesh position={[-usableW * 0.15, 0.2, 0]}>
          <boxGeometry args={[Math.min(1.1, usableW * 0.35), 0.4, Math.min(0.5, usableD * 0.28)]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
        </mesh>
        {/* Red Cross Telemetry Accent */}
        <mesh position={[-usableW * 0.15, 0.53, 0]}>
          <boxGeometry args={[0.42, 0.02, 0.14]} />
          <meshStandardMaterial color="#FF4D4D" emissive="#FF4D4D" emissiveIntensity={0.5} />
        </mesh>
        {/* Medical Diagnostic Workstation & Supply Cabinet */}
        <mesh position={[usableW * 0.32, 0.85, -usableD * 0.22]}>
          <boxGeometry args={[Math.min(0.65, usableW * 0.24), 1.65, Math.min(0.55, usableD * 0.32)]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[usableW * 0.32, 1.2, -usableD * 0.22 + 0.29]}>
          <boxGeometry args={[0.42, 0.28, 0.03]} />
          <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={0.45} />
        </mesh>
      </group>
    );
  }

  if (type === 'work') {
    const deskW = Math.min(2.4, usableW * 0.65);
    return (
      <group name={`Furniture-Work-${zone.zoneId}`}>
        {/* Command / Science Console Desk */}
        <mesh position={[0, 0.72, -usableD * 0.18]}>
          <boxGeometry args={[deskW, 0.08, Math.min(0.85, usableD * 0.36)]} />
          <meshStandardMaterial color="#1E293B" metalness={0.75} roughness={0.3} />
        </mesh>
        {/* Dual Telemetry Displays */}
        {[-deskW * 0.24, deskW * 0.24].map((mx, idx) => (
          <mesh key={idx} position={[mx, 1.05, -usableD * 0.25]}>
            <boxGeometry args={[deskW * 0.38, 0.45, 0.05]} />
            <meshStandardMaterial color="#00D9FF" emissive="#00A6C7" emissiveIntensity={0.55} />
          </mesh>
        ))}
        {/* Payload Science Rack */}
        <mesh position={[usableW * 0.34, 0.95, usableD * 0.18]}>
          <boxGeometry args={[Math.min(0.75, usableW * 0.22), 1.85, Math.min(0.75, usableD * 0.35)]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.28} />
        </mesh>
      </group>
    );
  }

  if (type === 'food') {
    return (
      <group name={`Furniture-Food-${zone.zoneId}`}>
        {/* Galley Food Prep & Rehydration Counter */}
        <mesh position={[0, 0.45, -usableD * 0.28]}>
          <boxGeometry args={[Math.min(2.6, usableW * 0.8), 0.88, Math.min(0.65, usableD * 0.3)]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.91, -usableD * 0.28]}>
          <boxGeometry args={[Math.min(2.6, usableW * 0.8), 0.05, Math.min(0.68, usableD * 0.32)]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.25} />
        </mesh>
        {/* Crew Dining Table */}
        <mesh position={[0, 0.74, usableD * 0.18]}>
          <boxGeometry args={[Math.min(1.7, usableW * 0.58), 0.06, Math.min(0.9, usableD * 0.36)]} />
          <meshStandardMaterial color="#22C55E" metalness={0.35} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.36, usableD * 0.18]}>
          <cylinderGeometry args={[0.1, 0.16, 0.72, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (type === 'life_support') {
    return (
      <group name={`Furniture-ECLSS-${zone.zoneId}`}>
        {/* Oxygen Generation & Water Recovery Columns */}
        {[-usableW * 0.26, 0, usableW * 0.26].map((tx, idx) => (
          <mesh key={idx} position={[tx, 0.95, 0]}>
            <cylinderGeometry args={[Math.min(0.32, usableW * 0.11), Math.min(0.32, usableW * 0.11), 1.85, 16]} />
            <meshStandardMaterial
              color={idx === 1 ? '#10B981' : '#334155'}
              metalness={0.85}
              roughness={0.25}
            />
          </mesh>
        ))}
        {/* Overhead Manifold Pipe */}
        <mesh position={[0, 1.9, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, usableW * 0.75, 12]} />
          <meshStandardMaterial color="#00D9FF" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    );
  }

  if (type === 'hygiene') {
    return (
      <group name={`Furniture-Hygiene-${zone.zoneId}`}>
        <mesh position={[-usableW * 0.2, 0.95, 0]}>
          <boxGeometry args={[Math.min(0.95, usableW * 0.45), 1.9, Math.min(0.95, usableD * 0.55)]} />
          <meshStandardMaterial color="#134E4A" metalness={0.55} roughness={0.4} />
        </mesh>
        <mesh position={[usableW * 0.24, 0.5, -usableD * 0.2]}>
          <boxGeometry args={[Math.min(0.65, usableW * 0.3), 0.95, Math.min(0.5, usableD * 0.3)]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (type === 'storage' || type === 'utility') {
    const rackCount = usableW >= 2.2 ? 2 : 1;
    return (
      <group name={`Furniture-Storage-${zone.zoneId}`}>
        {Array.from({ length: rackCount }).map((_, idx) => {
          const rx = rackCount === 2 ? (idx === 0 ? -usableW * 0.24 : usableW * 0.24) : 0;
          return (
            <group key={idx} position={[rx, 0, 0]}>
              <mesh position={[0, 0.95, 0]}>
                <boxGeometry args={[Math.min(0.95, usableW * 0.38), 1.85, Math.min(1.4, usableD * 0.75)]} />
                <meshStandardMaterial color={type === 'utility' ? '#52525B' : '#475569'} metalness={0.78} roughness={0.3} />
              </mesh>
              <mesh position={[0, 1.5, 0]}>
                <boxGeometry args={[Math.min(0.98, usableW * 0.4), 0.08, Math.min(1.42, usableD * 0.77)]} />
                <meshStandardMaterial color={type === 'utility' ? '#F5B942' : '#94A3B8'} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  if (type === 'airlock') {
    return (
      <group name={`Furniture-Airlock-${zone.zoneId}`}>
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[Math.min(0.9, usableW * 0.36), Math.min(0.9, usableW * 0.36), 2.05, 20, 1, true]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.85} roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.05, -usableD * 0.32]}>
          <boxGeometry args={[0.9, 1.8, 0.14]} />
          <meshStandardMaterial color="#1E293B" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (type === 'emergency_exit') {
    return (
      <group name={`Furniture-Exit-${zone.zoneId}`}>
        {/* Pressurized Egress Hatch Frame */}
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[Math.min(1.2, width * 0.85), 2.05, 0.22]} />
          <meshStandardMaterial color="#18181B" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Illuminated Yellow Egress Ring */}
        <mesh position={[0, 1.05, 0.13]}>
          <boxGeometry args={[Math.min(0.95, width * 0.68), 1.75, 0.04]} />
          <meshStandardMaterial color="#F5B942" emissive="#F5B942" emissiveIntensity={0.55} />
        </mesh>
      </group>
    );
  }

  if (type === 'corridor') {
    return (
      <group name={`Furniture-Corridor-${zone.zoneId}`}>
        {/* Recessed Deck Guidance Strip */}
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[Math.max(0.3, width - 0.3), 0.02, 0.12]} />
          <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={0.35} />
        </mesh>
      </group>
    );
  }

  return null;
});
