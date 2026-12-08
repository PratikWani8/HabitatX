import React, { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { FirstPersonController } from './FirstPersonController';

export function HabitatCamera({
  cameraMode = 'isometric',
  hull,
  zones = [],
  selectedZoneIds = [],
  resetNonce = 0,
  focusNonce = 0,
  astronautConfig,
  onCollisionWarning,
}) {
  const camera = useThree((s) => s.camera);
  const controlsRef = useRef(null);
  const cx = (hull?.width || 16) / 2;
  const cz = (hull?.depth || 10) / 2;
  const span = Math.max(hull?.width || 16, hull?.depth || 10);

  // Update camera projection & position cleanly on mode/reset change without unmounting default camera
  useEffect(() => {
    if (!camera) return;

    if (cameraMode === 'first_person') {
      if ('fov' in camera) {
        camera.fov = 68;
        camera.updateProjectionMatrix();
      }
      return;
    }

    if ('fov' in camera) {
      camera.fov = cameraMode === 'top' ? 18 : 44;
      camera.updateProjectionMatrix();
    }

    const ctrl = controlsRef.current;
    if (cameraMode === 'top') {
      camera.position.set(cx, span * 3.8 + 8, cz + 0.01);
      camera.lookAt(cx, 0, cz);
      if (ctrl) ctrl.target.set(cx, 0, cz);
    } else if (cameraMode === 'orbit') {
      camera.position.set(cx + span * 0.78, span * 0.65, cz + span * 0.85);
      if (ctrl) ctrl.target.set(cx, 0.8, cz);
    } else {
      // isometric
      camera.position.set(cx + span * 0.74, span * 0.74, cz + span * 0.74);
      if (ctrl) ctrl.target.set(cx, 0.6, cz);
    }
    ctrl?.update();
  }, [cameraMode, resetNonce, cx, cz, span, camera]);

  // Focus on selected zone
  useEffect(() => {
    if (!focusNonce || cameraMode === 'first_person' || !camera) return;
    if (selectedZoneIds.length === 0) return;
    const targetZone = zones.find((z) => z.zoneId === selectedZoneIds[0]);
    const ctrl = controlsRef.current;
    if (!targetZone || !ctrl) return;

    const zSpan = Math.max(targetZone.width, targetZone.depth, 3);
    if (cameraMode === 'top') {
      camera.position.set(targetZone.center.x, zSpan * 4.5 + 12, targetZone.center.z + 0.01);
    } else {
      camera.position.set(
        targetZone.center.x + zSpan * 1.4,
        zSpan * 1.2 + 2.5,
        targetZone.center.z + zSpan * 1.4
      );
    }
    ctrl.target.set(targetZone.center.x, 0.8, targetZone.center.z);
    ctrl.update();
  }, [focusNonce, cameraMode, selectedZoneIds, zones, camera]);

  if (cameraMode === 'first_person') {
    return (
      <FirstPersonController
        hull={hull}
        zones={zones}
        astronautConfig={astronautConfig}
        onCollisionWarning={onCollisionWarning}
      />
    );
  }

  if (!camera) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      camera={camera}
      enableRotate={cameraMode !== 'top'}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
}
