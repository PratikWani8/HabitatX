import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  buildWallColliders,
  findSafeSpawnPoint,
  resolveFirstPersonPosition,
} from '../../utils/collision3D';
import { useViewer3DStore } from '../../store/viewer3DStore';

export function FirstPersonController({
  hull,
  zones = [],
  astronautConfig = {},
  onCollisionWarning,
}) {
  const { camera, gl } = useThree();
  const keysRef = useRef({});
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const posRef = useRef({ x: 4, z: 4 });

  const eyeHeight = astronautConfig.eyeHeightMeters || 1.65;
  const walkSpeed = astronautConfig.walkSpeedMetersPerSec || 2.2;
  const playerRadius = Math.max(0.2, (astronautConfig.shoulderWidthMeters || 0.55) / 2);

  const colliders = useMemo(() => buildWallColliders(hull, zones), [hull, zones]);

  // Spawn inside corridor or habitat center
  useEffect(() => {
    const spawn = findSafeSpawnPoint(hull, zones);
    posRef.current = { x: spawn.x, z: spawn.z };
    camera.position.set(spawn.x, eyeHeight, spawn.z);
    yawRef.current = 0;
    pitchRef.current = 0;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(0, 0, 0);
  }, [hull, eyeHeight, camera]);

  // Keyboard, mouse-look & touch-look handlers
  useEffect(() => {
    const dom = gl.domElement;

    const applyLookDelta = (dx, dy) => {
      yawRef.current -= dx * 0.0028;
      pitchRef.current = Math.max(
        -Math.PI / 2.4,
        Math.min(Math.PI / 2.4, pitchRef.current - dy * 0.0024)
      );
    };

    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };

    const onMouseDown = (e) => {
      draggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      draggingRef.current = false;
    };
    const onMouseMove = (e) => {
      let dx = 0;
      let dy = 0;
      if (document.pointerLockElement === dom) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (draggingRef.current) {
        dx = e.clientX - lastMouseRef.current.x;
        dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      } else {
        return;
      }
      applyLookDelta(dx, dy);
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      draggingRef.current = true;
      lastMouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e) => {
      if (!draggingRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - lastMouseRef.current.x;
      const dy = touch.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: touch.clientX, y: touch.clientY };
      applyLookDelta(dx, dy);
    };
    const onTouchEnd = () => {
      draggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      useViewer3DStore.getState().resetFpsVirtualMove();
    };
  }, [gl]);

  useFrame((_, delta) => {
    const keys = keysRef.current;
    const virtualMove = useViewer3DStore.getState().fpsVirtualMove;
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yawRef.current;
    camera.rotation.x = pitchRef.current;

    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      yawRef.current
    );
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      yawRef.current
    );

    const move = new THREE.Vector3();
    if (keys.KeyW || keys.ArrowUp || virtualMove.forward) move.add(forward);
    if (keys.KeyS || keys.ArrowDown || virtualMove.backward) move.sub(forward);
    if (keys.KeyD || keys.ArrowRight || virtualMove.right) move.add(right);
    if (keys.KeyA || keys.ArrowLeft || virtualMove.left) move.sub(right);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(walkSpeed * Math.min(delta, 0.05));
      const candidate = {
        x: posRef.current.x + move.x,
        z: posRef.current.z + move.z,
      };
      const resolved = resolveFirstPersonPosition(
        posRef.current,
        candidate,
        hull,
        colliders,
        playerRadius
      );
      posRef.current = { x: resolved.x, z: resolved.z };
      onCollisionWarning?.(resolved.collided);
    }

    camera.position.set(posRef.current.x, eyeHeight, posRef.current.z);
  });

  return null;
}
