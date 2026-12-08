import { BARRIER_ZONE_TYPES, OCCUPIED_ZONE_TYPES } from '../../constants/zones.js';
import { computeOverlapFromAABBs, distanceFromAABBs } from '../../utils/geometry.js';
import { buildZoneIndex, runDijkstra } from '../../utils/graph.js';

/**
 * Graph-based emergency evacuation analyzer using O((V + E) log V) Dijkstra shortest-path.
 * Nodes = zones, corridors, airlocks, emergency exits.
 * Edges = explicit connections OR physical adjacency (edge distance <= 0.45m) without blocking obstacles.
 */
export function analyzeEvacuation(layout, mission = null) {
  const zones = layout?.zones || [];
  const connections = layout?.connections || [];
  const minCorridorWidth = mission?.engineeringRequirements?.minCorridorWidth ?? 1.2;

  const { zoneById, centers, aabbs } = buildZoneIndex(zones);
  const indexById = new Map();
  for (let i = 0; i < zones.length; i++) {
    indexById.set(zones[i].zoneId, i);
  }

  const exits = [];
  const nonExits = [];
  for (let i = 0; i < zones.length; i++) {
    if (zones[i].type === 'emergency_exit') {
      exits.push(zones[i]);
    } else {
      nonExits.push(zones[i]);
    }
  }

  // Identify blocked exits:
  // 1) Overlapped by a non-corridor zone
  // 2) Isolated from all passable neighbors and explicit connections
  const blockedExitIds = new Set();
  const blockedReasons = {};

  for (const exit of exits) {
    const exitIdx = indexById.get(exit.zoneId);
    const exitAABB = aabbs[exitIdx];

    let overlappingBlocker = null;
    for (const z of nonExits) {
      if (z.type === 'corridor') continue;
      const zAABB = aabbs[indexById.get(z.zoneId)];
      if (computeOverlapFromAABBs(exitAABB, zAABB) > 0.05) {
        overlappingBlocker = z;
        break;
      }
    }

    if (overlappingBlocker) {
      blockedExitIds.add(exit.zoneId);
      blockedReasons[exit.zoneId] = `Exit "${exit.name}" is physically obstructed by "${overlappingBlocker.name}".`;
      continue;
    }

    if (nonExits.length > 0) {
      const hasExplicitConn = connections.some(
        (c) => c.fromZoneId === exit.zoneId || c.toZoneId === exit.zoneId
      );
      let hasPassableNeighbor = false;
      if (!hasExplicitConn) {
        for (const z of nonExits) {
          if (z.type === 'storage' || z.type === 'utility') continue;
          const zAABB = aabbs[indexById.get(z.zoneId)];
          if (distanceFromAABBs(exitAABB, zAABB) <= 0.75) {
            hasPassableNeighbor = true;
            break;
          }
        }
      }
      if (!hasExplicitConn && !hasPassableNeighbor) {
        blockedExitIds.add(exit.zoneId);
        blockedReasons[exit.zoneId] = `Exit "${exit.name}" has no connected corridor or passable adjacent zone within 0.75m.`;
      }
    }
  }

  // Build undirected adjacency graph
  const adj = new Map();
  for (const z of zones) {
    adj.set(z.zoneId, []);
  }

  const addEdge = (a, b) => {
    const ca = centers.get(a.zoneId);
    const cb = centers.get(b.zoneId);
    const weight = Math.hypot(ca.x - cb.x, ca.y - cb.y);
    adj.get(a.zoneId).push({ to: b.zoneId, weight });
    adj.get(b.zoneId).push({ to: a.zoneId, weight });
  };

  for (const conn of connections) {
    const a = zoneById.get(conn.fromZoneId);
    const b = zoneById.get(conn.toZoneId);
    if (a && b) addEdge(a, b);
  }

  for (let i = 0; i < zones.length; i++) {
    const a = zones[i];
    if (blockedExitIds.has(a.zoneId)) continue;
    const aIsBarrier = BARRIER_ZONE_TYPES.has(a.type);

    for (let j = i + 1; j < zones.length; j++) {
      const b = zones[j];
      if (blockedExitIds.has(b.zoneId)) continue;
      if (aIsBarrier && BARRIER_ZONE_TYPES.has(b.type)) continue;

      if (distanceFromAABBs(aabbs[i], aabbs[j]) <= 0.45) {
        addEdge(a, b);
      }
    }
  }

  const accessibleExits = exits.filter((e) => !blockedExitIds.has(e.zoneId));
  const occupiedZones = zones.filter(
    (z) =>
      z.type !== 'emergency_exit' &&
      z.type !== 'corridor' &&
      z.customProperties?.isOccupied !== false &&
      OCCUPIED_ZONE_TYPES.has(z.type)
  );

  // Run Dijkstra once per accessible exit (backwards over symmetric passable edges)
  const exitDijkstras = accessibleExits.map((ex) => ({
    exit: ex,
    ...runDijkstra(zones, adj, ex.zoneId, {
      zoneById,
      skipRelayTypes: BARRIER_ZONE_TYPES,
    }),
  }));

  const unreachableZones = [];
  const routes = [];
  const transitCounts = {};

  for (const oz of occupiedZones) {
    let bestExitRun = null;
    let bestDistance = Infinity;
    let reachableExitCount = 0;

    for (const run of exitDijkstras) {
      const d = run.dist.get(oz.zoneId);
      if (d !== undefined && d < Infinity) {
        reachableExitCount += 1;
        if (d < bestDistance) {
          bestDistance = d;
          bestExitRun = run;
        }
      }
    }

    if (!bestExitRun) {
      unreachableZones.push(oz.name);
      routes.push({
        fromZoneId: oz.zoneId,
        fromZoneName: oz.name,
        toExitId: null,
        toExitName: 'NONE',
        reachable: false,
        distanceMeters: null,
        alternativeExits: 0,
        waypoints: [centers.get(oz.zoneId)],
      });
    } else {
      // Walk from oz -> exit using `prev` computed from exit
      const pathIds = [];
      let cur = oz.zoneId;
      const seenGuard = new Set();
      while (cur && !seenGuard.has(cur)) {
        seenGuard.add(cur);
        pathIds.push(cur);
        if (cur === bestExitRun.exit.zoneId) break;
        cur = bestExitRun.prev.get(cur);
      }

      for (let k = 1; k < pathIds.length - 1; k++) {
        const nodeId = pathIds[k];
        transitCounts[nodeId] = (transitCounts[nodeId] || 0) + 1;
      }

      routes.push({
        fromZoneId: oz.zoneId,
        fromZoneName: oz.name,
        toExitId: bestExitRun.exit.zoneId,
        toExitName: bestExitRun.exit.name,
        reachable: true,
        distanceMeters: Number(bestDistance.toFixed(2)),
        alternativeExits: Math.max(0, reachableExitCount - 1),
        waypoints: pathIds.map((id) => centers.get(id)).filter(Boolean),
      });
    }
  }

  const bottlenecks = [];
  const congestionThreshold = Math.max(3, Math.ceil(occupiedZones.length * 0.75));
  for (const z of zones) {
    if (z.type === 'corridor' && Math.min(z.width, z.height) < minCorridorWidth) {
      bottlenecks.push(
        `Corridor "${z.name}" width (${Math.min(z.width, z.height).toFixed(2)}m) is narrower than ${minCorridorWidth}m.`
      );
    }
    if ((transitCounts[z.zoneId] || 0) >= congestionThreshold && accessibleExits.length < 2) {
      bottlenecks.push(
        `"${z.name}" is a single-point egress bottleneck for ${transitCounts[z.zoneId]} occupied zones.`
      );
    }
  }

  return {
    totalExits: exits.length,
    accessibleExits: accessibleExits.length,
    blockedExits: blockedExitIds.size,
    blockedExitIds: Array.from(blockedExitIds),
    blockedReasons,
    unreachableZones,
    occupiedZoneCount: occupiedZones.length,
    routes,
    bottlenecks,
  };
}

export function simulateEvacuationWithDisabledExits(layout, mission, disabledExitIds = []) {
  const disabledSet = new Set(disabledExitIds);
  if (disabledSet.size === 0) {
    return analyzeEvacuation(layout, mission);
  }
  const simZones = (layout?.zones || []).map((z) =>
    disabledSet.has(z.zoneId)
      ? { ...z, type: 'utility', name: `${z.name} (SIMULATED BLOCKED)` }
      : z
  );
  return analyzeEvacuation({ ...layout, zones: simZones }, mission);
}
