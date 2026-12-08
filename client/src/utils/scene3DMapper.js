import { getHabitatBounds } from './habitatGeometry';
import { ZONE_DEFINITIONS } from '../constants/theme';

/**
 * Deterministic 2D -> 3D scene mapper.
 * Converts the single source of truth (useEditorStore mission, zones, connections,
 * validationResult, evacuationResult) into structured 3D geometry descriptors
 * in physical metres (X = 2D X, Y = elevation, Z = 2D Y).
 */
export function mapLayoutTo3DScene({
  layoutId,
  layoutName,
  mission,
  zones = [],
  connections = [],
  validationResult = null,
  evacuationResult = null,
}) {
  const bounds = getHabitatBounds(mission);
  const ceilingHeight = bounds.ceilingHeight || 3.5;
  const minCorridorWidth = mission?.engineeringRequirements?.minCorridorWidth ?? 1.2;

  const issues = validationResult?.issues || [];
  const evacuation = evacuationResult || validationResult?.evacuationAnalysis || null;

  const issuesByZone = {};
  for (const issue of issues) {
    for (const zid of issue.affectedZones || []) {
      if (!issuesByZone[zid]) issuesByZone[zid] = [];
      issuesByZone[zid].push(issue);
    }
  }

  const zones3D = zones.map((z) => {
    const def = ZONE_DEFINITIONS[z.type] || ZONE_DEFINITIONS.work;
    const width = Number(z.width) || 1;
    const depth = Number(z.height) || 1;
    const isCorridor = z.type === 'corridor';
    const isExit = z.type === 'emergency_exit';
    const partitionHeight = isCorridor
      ? 0.12
      : isExit
        ? Math.min(ceilingHeight - 0.2, 2.3)
        : Math.min(ceilingHeight - 0.15, 2.65);

    const centerX = Number(z.x) + width / 2;
    const centerZ = Number(z.y) + depth / 2;
    const zoneIssues = issuesByZone[z.zoneId] || [];
    const hasCritical = zoneIssues.some((i) => i.severity === 'critical');
    const hasWarning = zoneIssues.some((i) => i.severity === 'warning');

    const connectedIds = connections
      .filter((c) => c.fromZoneId === z.zoneId || c.toZoneId === z.zoneId)
      .map((c) => (c.fromZoneId === z.zoneId ? c.toZoneId : c.fromZoneId));

    // Check adjacency if no explicit connections exist
    const adjacentIds = zones
      .filter((other) => other.zoneId !== z.zoneId)
      .filter((other) => {
        const dx = Math.max(0, z.x - (other.x + other.width), other.x - (z.x + width));
        const dy = Math.max(0, z.y - (other.y + other.height), other.y - (z.y + depth));
        return Math.hypot(dx, dy) <= 0.6;
      })
      .map((o) => o.zoneId);

    const doorSide = determineDoorSide(z, zones, bounds);

    return {
      zoneId: z.zoneId,
      type: z.type,
      typeLabel: def.label,
      name: z.name,
      x: Number(Number(z.x).toFixed(2)),
      y: Number(Number(z.y).toFixed(2)),
      width: Number(width.toFixed(2)),
      depth: Number(depth.toFixed(2)),
      height: Number(partitionHeight.toFixed(2)),
      area: Number((width * depth).toFixed(2)),
      volume: Number((width * depth * ceilingHeight).toFixed(2)),
      center: {
        x: Number(centerX.toFixed(2)),
        y: Number((partitionHeight / 2).toFixed(2)),
        z: Number(centerZ.toFixed(2)),
      },
      rotationDeg: Number(z.rotation || 0),
      rotationY: -((Number(z.rotation || 0) * Math.PI) / 180),
      color: z.color || def.color,
      noiseLevel: z.noiseLevel ?? def.defaultNoise,
      capacity: z.capacity ?? def.defaultCapacity,
      priority: z.priority || def.priority,
      customProperties: z.customProperties || {},
      connectedZoneIds: Array.from(new Set([...connectedIds, ...adjacentIds])),
      doorSide,
      corridorClearanceOk: !isCorridor || Math.min(width, depth) >= minCorridorWidth,
      validationStatus: hasCritical ? 'critical' : hasWarning ? 'warning' : validationResult ? 'passed' : 'unvalidated',
      issues: zoneIssues,
    };
  });

  const evacuationRoutes3D = (evacuation?.routes || []).map((r) => ({
    ...r,
    waypoints3D: (r.waypoints || []).map((wp) => ({
      x: Number(wp.x),
      y: 0.25,
      z: Number(wp.y),
    })),
  }));

  return {
    layoutId,
    layoutName: layoutName || 'Untitled Habitat',
    missionName: mission?.missionName || 'Custom Habitat',
    destination: mission?.destination || 'Custom',
    crewSize: mission?.crewSize || 4,
    hull: {
      shape: bounds.shape,
      width: Number(bounds.width),
      depth: Number(bounds.height),
      height: Number(ceilingHeight),
      radius: Number(bounds.radius || bounds.width / 2),
      modules: bounds.modules || [],
    },
    zones: zones3D,
    connections,
    evacuationAnalysis: evacuation,
    evacuationRoutes: evacuationRoutes3D,
    validationIssues: issues,
  };
}

function determineDoorSide(zone, allZones, bounds) {
  if (zone.type === 'corridor' || zone.type === 'emergency_exit') return 'open';
  const corridors = allZones.filter((z) => z.type === 'corridor');
  if (corridors.length > 0) {
    const zcx = zone.x + zone.width / 2;
    const zcy = zone.y + zone.height / 2;
    let best = corridors[0];
    let bestDist = Infinity;
    for (const c of corridors) {
      const d = Math.hypot(c.x + c.width / 2 - zcx, c.y + c.height / 2 - zcy);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    const dx = best.x + best.width / 2 - zcx;
    const dy = best.y + best.height / 2 - zcy;
    if (Math.abs(dy) >= Math.abs(dx)) {
      return dy >= 0 ? 'south' : 'north';
    }
    return dx >= 0 ? 'east' : 'west';
  }
  // Face inward toward habitat center
  const cx = bounds.width / 2;
  const cy = bounds.height / 2;
  const dx = cx - (zone.x + zone.width / 2);
  const dy = cy - (zone.y + zone.height / 2);
  if (Math.abs(dy) >= Math.abs(dx)) return dy >= 0 ? 'south' : 'north';
  return dx >= 0 ? 'east' : 'west';
}
