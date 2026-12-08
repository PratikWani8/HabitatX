import React from 'react';

export const HabitatLighting = React.memo(function HabitatLighting({ hull, qualityMode = 'high' }) {
  const w = hull?.width || 16;
  const d = hull?.depth || 10;
  const h = hull?.height || 3.5;

  return (
    <group name="HabitatLighting">
      <ambientLight intensity={0.48} color="#DCE7F3" />
      <hemisphereLight args={['#B8D8F8', '#0D1015', 0.4]} />
      <directionalLight
        position={[w * 0.85 + 8, h + 16, d * 0.85 + 10]}
        intensity={1.15}
        color="#FFFFFF"
        castShadow={qualityMode === 'high'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[w / 2, h - 0.3, d / 2]} intensity={0.75} distance={24} color="#00D9FF" />
      {qualityMode === 'high' && (
        <>
          <pointLight position={[w * 0.25, h - 0.4, d * 0.5]} intensity={0.4} distance={14} color="#F5F5F5" />
          <pointLight position={[w * 0.75, h - 0.4, d * 0.5]} intensity={0.4} distance={14} color="#F5F5F5" />
        </>
      )}
    </group>
  );
});
