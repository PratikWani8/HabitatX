import { distanceFromAABBs, getHabitatBounds } from '../../utils/geometry.js';
import { buildZoneIndex, runDijkstra } from '../../utils/graph.js';
import { analyzeEvacuation } from '../evacuation/evacuationService.js';

function buildPassableGraph(zones = [], connections = [], index = null) {
  const { zoneById, centers, aabbs } = index || buildZoneIndex(zones);
  const adj = new Map();
  for (const z of zones) adj.set(z.zoneId, []);

  const addEdge = (a, b) => {
    const ca = centers.get(a.zoneId);
    const cb = centers.get(b.zoneId);
    const w = Math.hypot(ca.x - cb.x, ca.y - cb.y);
    adj.get(a.zoneId).push({ to: b.zoneId, weight: w });
    adj.get(b.zoneId).push({ to: a.zoneId, weight: w });
  };

  for (const c of connections) {
    const a = zoneById.get(c.fromZoneId);
    const b = zoneById.get(c.toZoneId);
    if (a && b) addEdge(a, b);
  }

  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      if (distanceFromAABBs(aabbs[i], aabbs[j]) <= 0.65) {
        addEdge(zones[i], zones[j]);
      }
    }
  }
  return { adj, centers };
}

function reconstructPath3D(prev, centers, startId, goalId) {
  const ids = [];
  let cur = goalId;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    ids.unshift(cur);
    if (cur === startId) break;
    cur = prev.get(cur);
  }
  if (ids[0] !== startId) return null;

  return {
    zoneIds: ids,
    waypoints3D: ids
      .map((id) => centers.get(id))
      .filter(Boolean)
      .map((c) => ({ x: c.x, y: 0.2, z: c.y })),
  };
}

/**
 * Deterministic graph-based crew movement simulation between functional activity zones.
 */
export function simulateCrewMovement(layout, mission) {
  const zones = layout?.zones || [];
  const connections = layout?.connections || [];
  const crewSize = mission?.crewSize || 4;
  const index = buildZoneIndex(zones);
  const { adj, centers } = buildPassableGraph(zones, connections, index);

  const byType = (type) => zones.filter((z) => z.type === type);
  const sleepZones = byType('sleeping');
  const workZones = byType('work');
  const foodZones = byType('food');
  const exerciseZones = byType('exercise');
  const hygieneZones = byType('hygiene');
  const medicalZones = byType('medical');

  const pairs = [];
  const addPair = (aList, bList, label) => {
    if (aList.length > 0 && bList.length > 0) {
      pairs.push({ from: aList[0], to: bList[0], label });
    }
  };

  addPair(sleepZones, hygieneZones, 'Morning Hygiene');
  addPair(sleepZones, foodZones, 'Crew Meal Shift');
  addPair(sleepZones, workZones, 'Crew Duty Shift');
  addPair(foodZones, workZones, 'Workstation Duty');
  addPair(workZones, exerciseZones, 'Countermeasure Exercise');
  addPair(sleepZones, medicalZones, 'Medical Checkup');

  if (pairs.length === 0) {
    const occupied = zones.filter(
      (z) => z.type !== 'corridor' && z.type !== 'emergency_exit' && z.customProperties?.isOccupied !== false
    );
    if (occupied.length >= 2) {
      pairs.push({ from: occupied[0], to: occupied[1], label: 'Routine Transit' });
    }
  }

  // Cache shortest-path trees by start zoneId so repeated pairs reuse the same Dijkstra run
  const treeCache = new Map();
  const getTree = (startId) => {
    if (!treeCache.has(startId)) {
      treeCache.set(startId, runDijkstra(zones, adj, startId));
    }
    return treeCache.get(startId);
  };

  const transitCounts = {};
  const paths = [];
  const maxAgents = Math.max(1, Math.min(crewSize, 8));

  for (let i = 0; i < maxAgents; i++) {
    if (pairs.length === 0) break;
    const pair = pairs[i % pairs.length];
    const { dist, prev } = getTree(pair.from.zoneId);
    const d = dist.get(pair.to.zoneId);
    if (d !== undefined && d < Infinity) {
      const sp = reconstructPath3D(prev, centers, pair.from.zoneId, pair.to.zoneId);
      if (sp) {
        for (const zid of sp.zoneIds) {
          transitCounts[zid] = (transitCounts[zid] || 0) + 1;
        }
        paths.push({
          agentId: `crew_${i + 1}`,
          role: mission?.crewRoles?.[i] || `Crew ${i + 1}`,
          activity: pair.label,
          fromZoneId: pair.from.zoneId,
          fromZoneName: pair.from.name,
          toZoneId: pair.to.zoneId,
          toZoneName: pair.to.name,
          distanceMeters: Number(d.toFixed(2)),
          waypoints3D: sp.waypoints3D,
        });
      }
    }
  }

  const zoneVisits = zones.map((z) => ({
    zoneId: z.zoneId,
    name: z.name,
    type: z.type,
    transitLoad: transitCounts[z.zoneId] || 0,
    congested: z.type === 'corridor' && (transitCounts[z.zoneId] || 0) >= 3,
  }));

  return {
    available: paths.length > 0,
    reason:
      paths.length === 0
        ? 'Place connected functional zones (e.g. Sleeping, Work, Food, Corridor) to compute crew movement paths.'
        : null,
    crewCount: crewSize,
    paths,
    zoneVisits,
    congestedCorridors: zoneVisits.filter((v) => v.congested).map((v) => v.name),
    note: 'Movement routes use shortest-path graph traversal across connected/adjacent compartments.',
  };
}

/**
 * Deterministic topology-based environmental, airflow, and resource-network simulation.
 * Computes single-pass Dijkstra trees from active ECLSS and Utility sources instead of 2N searches.
 */
export function simulateEnvironmentAndResources(layout, mission, options = {}) {
  const zones = layout?.zones || [];
  const connections = layout?.connections || [];
  const failedIds = new Set(options.failedZoneIds || []);
  const index = buildZoneIndex(zones);
  const { adj, centers } = buildPassableGraph(zones, connections, index);

  const eclssZones = zones.filter((z) => z.type === 'life_support');
  const utilityZones = zones.filter((z) => z.type === 'utility');

  const activeEclss = eclssZones.filter((z) => !failedIds.has(z.zoneId));
  const activeUtility = utilityZones.filter((z) => !failedIds.has(z.zoneId));

  // One Dijkstra pass per primary active ECLSS / Utility hub instead of 2*N runs
  const eclssTree = activeEclss.length > 0 ? runDijkstra(zones, adj, activeEclss[0].zoneId) : null;
  const utilityTree = activeUtility.length > 0 ? runDijkstra(zones, adj, activeUtility[0].zoneId) : null;

  const networkLinks = [];
  const airflowStreams = [];
  const zoneStates = [];

  for (const z of zones) {
    const isFailed = failedIds.has(z.zoneId);
    let connectedToEclss = activeEclss.length > 0;
    let connectedToPower = activeUtility.length > 0;
    const zCenter = centers.get(z.zoneId);

    if (eclssTree && z.type !== 'life_support') {
      const eclssSrc = activeEclss[0];
      const eclssDist = eclssTree.dist.get(z.zoneId);
      const sp =
        eclssDist !== undefined && eclssDist < Infinity
          ? reconstructPath3D(eclssTree.prev, centers, eclssSrc.zoneId, z.zoneId)
          : null;
      connectedToEclss = Boolean(sp);
      if (sp) {
        const eclssCenter = centers.get(eclssSrc.zoneId);
        airflowStreams.push({
          fromZoneId: eclssSrc.zoneId,
          toZoneId: z.zoneId,
          waypoints3D: sp.waypoints3D.map((p) => ({ x: p.x, y: 2.35, z: p.z })),
          relativeIntensity: Math.max(0.25, Number((1 - eclssDist / 25).toFixed(2))),
        });
        networkLinks.push({
          id: `o2_${eclssSrc.zoneId}_${z.zoneId}`,
          resourceType: 'oxygen',
          from: eclssCenter,
          to: zCenter,
          active: !isFailed,
        });
        networkLinks.push({
          id: `h2o_${eclssSrc.zoneId}_${z.zoneId}`,
          resourceType: 'water',
          from: eclssCenter,
          to: zCenter,
          active: !isFailed,
        });
      }
    }

    if (utilityTree && z.type !== 'utility') {
      const utilSrc = activeUtility[0];
      const utilDist = utilityTree.dist.get(z.zoneId);
      connectedToPower = utilDist !== undefined && utilDist < Infinity;
      if (connectedToPower) {
        networkLinks.push({
          id: `pwr_${utilSrc.zoneId}_${z.zoneId}`,
          resourceType: 'power',
          from: centers.get(utilSrc.zoneId),
          to: zCenter,
          active: !isFailed,
        });
      }
    }

    const baseLoad =
      z.type === 'utility' || z.type === 'life_support'
        ? 0.78
        : z.type === 'exercise' || z.type === 'food'
          ? 0.65
          : z.type === 'work'
            ? 0.55
            : 0.35;
    const coolingOffset = connectedToEclss ? 0 : 0.2;
    const relativeThermalLoad = Number(Math.min(1, baseLoad + coolingOffset).toFixed(2));

    zoneStates.push({
      zoneId: z.zoneId,
      name: z.name,
      type: z.type,
      failed: isFailed,
      connectedToEclss,
      connectedToPower,
      relativeThermalLoad,
      shieldingCategory:
        mission?.destination === 'Low Earth Orbit' || mission?.destination === 'Deep Space'
          ? z.type === 'sleeping' || z.type === 'medical'
            ? 'storm-shelter-priority'
            : 'hull-standard'
          : 'regolith-or-hull-baseline',
    });
  }

  return {
    available: zones.length > 0,
    hasEclss: eclssZones.length > 0,
    hasUtility: utilityZones.length > 0,
    missingSystems: [
      ...(eclssZones.length === 0 ? ['Life Support (ECLSS) zone required for active O2/Water/Airflow topology.'] : []),
      ...(utilityZones.length === 0 ? ['Utility Room zone required for active Power distribution links.'] : []),
    ],
    airflowStreams,
    networkLinks,
    zones: zoneStates,
    isApproximateModel: true,
    disclaimer:
      'Displays topological ECLSS/power connectivity and relative equipment heat index; certified CFD airflow, thermal, and radiation transport require dedicated external solvers.',
  };
}

export function buildStructurePayload(layout, mission) {
  const bounds = getHabitatBounds(mission);
  const zones = layout?.zones || [];
  const evac = analyzeEvacuation(layout, mission);

  return {
    hull: bounds,
    exteriorWalls:
      bounds.shape === 'Cylindrical' || bounds.shape === 'Circular'
        ? [{ type: 'curved_shell', radius: bounds.radius, height: bounds.ceilingHeight }]
        : [
            { id: 'north', length: bounds.width, height: bounds.ceilingHeight },
            { id: 'south', length: bounds.width, height: bounds.ceilingHeight },
            { id: 'west', length: bounds.height, height: bounds.ceilingHeight },
            { id: 'east', length: bounds.height, height: bounds.ceilingHeight },
          ],
    partitions: zones.filter((z) => z.type !== 'corridor' && z.type !== 'emergency_exit').length,
    exits: evac.totalExits,
    corridors: zones.filter((z) => z.type === 'corridor').length,
  };
}
