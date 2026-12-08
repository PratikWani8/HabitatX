import React from 'react';
import { Grid, Stars } from '@react-three/drei';

export const HabitatEnvironment = React.memo(function HabitatEnvironment({
  hull,
  destination = 'Moon',
  qualityMode = 'high',
}) {
  const cx = (hull?.width || 16) / 2;
  const cz = (hull?.depth || 10) / 2;

  return (
    <group name="HabitatEnvironment">
      <color attach="background" args={['#050507']} />
      {qualityMode === 'high' && (
        <Stars
          radius={90}
          depth={40}
          count={destination === 'Low Earth Orbit' || destination === 'Deep Space' ? 1400 : 700}
          factor={2.2}
          saturation={0}
          fade
          speed={0.2}
        />
      )}
      <Grid
        position={[cx, -0.02, cz]}
        args={[70, 70]}
        cellSize={1}
        cellThickness={0.45}
        cellColor="#14181F"
        sectionSize={5}
        sectionThickness={0.9}
        sectionColor="#242424"
        fadeDistance={52}
      />
      <axesHelper args={[2.5]} position={[0, 0.02, 0]} />
    </group>
  );
});
