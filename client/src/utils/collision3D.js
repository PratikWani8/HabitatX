/**
 * Deterministic First-Person human-scale collision & clearance utilities.
 * Coordinates are in metres (X = 2D X, Z = 2D Y).
 */

export function buildWallColliders(hull, zones = []) {
  const colliders = [];
  const wallT = 0.14;

  // Exterior hull bounds are clamped directly in resolveFirstPersonPosition,
  // while interior non-corridor/non-exit zones generate partition wall segments with doorway gaps.
  for (const z of zones) {
    if (z.type === 'corridor' || z.type === 'emergency_exit') continue;
    const minX = z.x;
    const maxX = z.x + z.width;
    const minZ = z.y;
    const maxZ = z.y + z.depth;
    const doorW = Math.min(1.05, Math.max(0.75, Math.min(z.width, z.depth) * 0.45));
    const sideSpanX = Math.max(0.05, (z.width - doorW) / 2);
    const sideSpanZ = Math.max(0.05, (z.depth - doorW) / 2);

    // North wall (z = minZ)
    if (z.doorSide === 'north') {
      colliders.push({ minX, maxX: minX + sideSpanX, minZ: minZ - wallT / 2, maxZ: minZ + wallT / 2 });
      colliders.push({ minX: maxX - sideSpanX, maxX, minZ: minZ - wallT / 2, maxZ: minZ + wallT / 2 });
    } else {
      colliders.push({ minX, maxX, minZ: minZ - wallT / 2, maxZ: minZ + wallT / 2 });
    }

    // South wall (z = maxZ)
    if (z.doorSide === 'south') {
      colliders.push({ minX, maxX: minX + sideSpanX, minZ: maxZ - wallT / 2, maxZ: maxZ + wallT / 2 });
      colliders.push({ minX: maxX - sideSpanX, maxX, minZ: maxZ - wallT / 2, maxZ: maxZ + wallT / 2 });
    } else {
      colliders.push({ minX, maxX, minZ: maxZ - wallT / 2, maxZ: maxZ + wallT / 2 });
    }

    // West wall (x = minX)
    if (z.doorSide === 'west') {
      colliders.push({ minX: minX - wallT / 2, maxX: minX + wallT / 2, minZ, maxZ: minZ + sideSpanZ });
      colliders.push({ minX: minX - wallT / 2, maxX: minX + wallT / 2, minZ: maxZ - sideSpanZ, maxZ });
    } else {
      colliders.push({ minX: minX - wallT / 2, maxX: minX + wallT / 2, minZ, maxZ });
    }

    // East wall (x = maxX)
    if (z.doorSide === 'east') {
      colliders.push({ minX: maxX - wallT / 2, maxX: maxX + wallT / 2, minZ, maxZ: minZ + sideSpanZ });
      colliders.push({ minX: maxX - wallT / 2, maxX: maxX + wallT / 2, minZ: maxZ - sideSpanZ, maxZ });
    } else {
      colliders.push({ minX: maxX - wallT / 2, maxX: maxX + wallT / 2, minZ, maxZ });
    }
  }

  return colliders;
}

export function resolveFirstPersonPosition(pos, nextPos, hull, colliders, playerRadius = 0.28) {
  let x = nextPos.x;
  let z = nextPos.z;
  const shape = hull?.shape || 'Rectangular';

  // 1. Exterior hull containment
  if (shape === 'Cylindrical' || shape === 'Circular') {
    const r = (hull?.radius || 6) - playerRadius - 0.15;
    const cx = hull?.radius || 6;
    const cz = hull?.radius || 6;
    const dx = x - cx;
    const dz = z - cz;
    const dist = Math.hypot(dx, dz);
    if (dist > r && dist > 0) {
      x = cx + (dx / dist) * r;
      z = cz + (dz / dist) * r;
    }
  } else if ((shape === 'Modular' || shape === 'Custom') && hull?.modules?.length > 0) {
    const insideAny = hull.modules.some(
      (m) =>
        x >= m.x + playerRadius &&
        x <= m.x + m.width - playerRadius &&
        z >= m.y + playerRadius &&
        z <= m.y + m.height - playerRadius
    );
    if (!insideAny) {
      return { x: pos.x, z: pos.z, collided: true };
    }
  } else {
    const minX = playerRadius + 0.12;
    const maxX = Math.max(minX, (hull?.width || 16) - playerRadius - 0.12);
    const minZ = playerRadius + 0.12;
    const maxZ = Math.max(minZ, (hull?.depth || 10) - playerRadius - 0.12);
    x = Math.max(minX, Math.min(maxX, x));
    z = Math.max(minZ, Math.min(maxZ, z));
  }

  // 2. Interior partition collision (circle vs AABB)
  let collided = false;
  for (const box of colliders) {
    const closestX = Math.max(box.minX, Math.min(x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < playerRadius * playerRadius) {
      collided = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = playerRadius - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        x = pos.x;
        z = pos.z;
      }
    }
  }

  return { x, z, collided };
}

export function findSafeSpawnPoint(hull, zones = []) {
  const corridors = zones.filter((z) => z.type === 'corridor');
  if (corridors.length > 0) {
    const c = corridors[0];
    return { x: c.center.x, z: c.center.z };
  }
  return { x: (hull?.width || 16) / 2, z: (hull?.depth || 10) / 2 };
}

export function computeHumanScaleClearances(zones = [], astronautConfig = {}, minCorridorWidth = 1.2) {
  const shoulder = astronautConfig.shoulderWidthMeters || 0.55;
  const minDoor = astronautConfig.minDoorClearanceMeters || 0.85;
  const warnings = [];

  for (const z of zones) {
    if (z.type === 'corridor') {
      const clearW = Math.min(z.width, z.depth);
      if (clearW < Math.max(minCorridorWidth, shoulder * 1.6)) {
        warnings.push({
          zoneId: z.zoneId,
          zoneName: z.name,
          measuredMeters: Number(clearW.toFixed(2)),
          requiredMeters: Number(Math.max(minCorridorWidth, shoulder * 1.6).toFixed(2)),
          message: `Corridor "${z.name}" (${clearW.toFixed(2)}m) is tighter than astronaut clearance (${Math.max(minCorridorWidth, shoulder * 1.6).toFixed(2)}m).`,
        });
      }
    } else if (z.type !== 'emergency_exit') {
      const doorW = Math.min(1.05, Math.max(0.75, Math.min(z.width, z.depth) * 0.45));
      if (doorW < minDoor) {
        warnings.push({
          zoneId: z.zoneId,
          zoneName: z.name,
          measuredMeters: Number(doorW.toFixed(2)),
          requiredMeters: minDoor,
          message: `Door aperture on "${z.name}" (${doorW.toFixed(2)}m) is below configured ${minDoor}m clearance.`,
        });
      }
    }
  }

  return warnings;
}
