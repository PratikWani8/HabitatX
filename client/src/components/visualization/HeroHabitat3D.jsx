import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Line, Html } from '@react-three/drei';

function SceneCleanup() {
  const { scene } = useThree();
  useEffect(() => {
    return () => {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose?.());
          } else {
            obj.material.dispose?.();
          }
        }
      });
    };
  }, [scene]);
  return null;
}

function ModularStation() {
  const groupRef = useRef();

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.12;
    }
  });

  const ringPoints = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const theta = (i / 64) * Math.PI * 2;
      pts.push([Math.cos(theta) * 4.4, 0, Math.sin(theta) * 4.4]);
    }
    return pts;
  }, []);

  return (
    <group ref={groupRef}>
      {/* Central Core Hub */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 2.2, 24]} />
        <meshStandardMaterial color="#d3dae6" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[1.08, 1.08, 0.16, 24]} />
        <meshStandardMaterial color="#d3dae6" emissive="#00D9FF" emissiveIntensity={0.4} metalness={0.5} roughness={0.2} />
      </mesh>

      {/* Habitation Module (X+) */}
      <group position={[2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.78, 0.78, 2.6, 20]} />
          <meshStandardMaterial color="#d3dae6" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.81, 0.81, 0.1, 20]} />
          <meshStandardMaterial color="#d3dae6" emissive="#3B82F6" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* Science & Command Module (X-) */}
      <group position={[-2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.78, 0.78, 2.6, 20]} />
          <meshStandardMaterial color="#d3dae6" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.8, 0]}>
          <cylinderGeometry args={[0.81, 0.81, 0.1, 20]} />
          <meshStandardMaterial color="#d3dae6" emissive="#00D9FF" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Medical & ECLSS Module (Z+) */}
      <group position={[0, 0, 1.9]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.68, 0.68, 2.0, 20]} />
          <meshStandardMaterial color="#d3dae6" metalness={0.82} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.71, 0.71, 0.08, 20]} />
          <meshStandardMaterial color="#d3dae6" emissive="#20C997" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* Airlock & Evacuation Node (Z-) */}
      <group position={[0, 0, -1.8]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.62, 0.72, 1.7, 16]} />
          <meshStandardMaterial color="#d3dae6" metalness={0.82} roughness={0.32} />
        </mesh>
        <mesh position={[0, -0.7, 0]}>
          <cylinderGeometry args={[0.64, 0.64, 0.08, 16]} />
          <meshStandardMaterial color="#d3dae6" emissive="#F5B942" emissiveIntensity={0.45} />
        </mesh>
      </group>

      {/* Solar Arrays */}
      <group position={[0, 1.5, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 1.6, 8]} />
          <meshStandardMaterial color="#d3dae6" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[6.4, 0.04, 1.2]} />
          <meshStandardMaterial color="#D3AF37" metalness={0.7} roughness={0.2} emissive="#D3AF37" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* Orbital Telemetry Reference Ring */}
      <Line points={ringPoints} color="#00D9FF" opacity={0.28} transparent lineWidth={1} />

      {/* Technical Callouts */}
      <Html position={[2.6, 1.05, 0]} center distanceFactor={10} zIndexRange={[8, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded border border-[#242424] bg-[#0A0A0A]/90 px-2 py-0.5 font-mono text-[10px] text-[#00D9FF]">
          HAB-01 // CREW QUARTERS
        </div>
      </Html>
      <Html position={[-2.6, -1.0, 0]} center distanceFactor={10} zIndexRange={[8, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded border border-[#242424] bg-[#0A0A0A]/90 px-2 py-0.5 font-mono text-[10px] text-[#F5F5F5]">
          LAB-02 // COMMAND &amp; WORK
        </div>
      </Html>
      <Html position={[0, -1.0, -2.1]} center distanceFactor={10} zIndexRange={[8, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded border border-[#F5B942]/40 bg-[#0A0A0A]/90 px-2 py-0.5 font-mono text-[10px] text-[#F5B942]">
          AIRLOCK // EGRESS PORT
        </div>
      </Html>
    </group>
  );
}

export function HeroHabitat3D() {
  return (
    <div className="relative z-0 isolate h-[420px] w-full overflow-hidden rounded border border-[#242424] bg-[#070707] lg:h-[500px]">
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded border border-[#242424] bg-[#0A0A0A]/90 px-2.5 py-1 font-mono text-[10px] text-[#929292]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00D9FF]" />
        <span>REAL-TIME 3D VIEWPORT // DRAG TO ORBIT</span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded border border-[#242424] bg-[#0A0A0A]/90 px-2.5 py-1 font-mono text-[10px] text-[#858585]">
        VOLUME: 560 m³ | MODULES: 5 | STATUS: NOMINAL
      </div>

      <Canvas camera={{ position: [5.5, 3.6, 6.2], fov: 42 }}>
        <SceneCleanup />
        <color attach="background" args={['#060608']} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[6, 8, 5]} intensity={1.35} color="#ffffff" />
        <pointLight position={[-5, -3, -4]} intensity={0.6} color="#00D9FF" />
        <Stars radius={60} depth={30} count={1400} factor={2.5} saturation={0} fade speed={0.4} />
        <ModularStation />
        <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.4} maxPolarAngle={Math.PI - 0.4} />
      </Canvas>
    </div>
  );
}
