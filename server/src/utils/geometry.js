/**
 * Real-world metric geometry calculations for space habitats and zones.
 * All coordinates and dimensions are in metres (m), areas in m², volumes in m³.
 */

export function calculateHabitatMetrics(habitatShape, dimensions = {}, usableVolumeFactor = 0.85) {
  const length = Number(dimensions.length) || 16;
  const width = Number(dimensions.width) || 10;
  const diameter = Number(dimensions.diameter) || 12;
  const height = Number(dimensions.height) || 3.5;
  const modules = Array.isArray(dimensions.modules) ? dimensions.modules : [];

  let floorArea = 0;
  let internalVolume = 0;

  if (habitatShape === 'Cylindrical' || habitatShape === 'Circular') {
    const radius = diameter / 2;
    floorArea = Math.PI * radius * radius;
    internalVolume = Math.PI * radius * radius * height;
  } else if ((habitatShape === 'Modular' || habitatShape === 'Custom') && modules.length > 0) {
    floorArea = modules.reduce((sum, m) => sum + Number(m.width || 0) * Number(m.height || 0), 0);
    internalVolume = floorArea * height;
  } else {
    floorArea = length * width;
    internalVolume = length * width * height;
  }

  const factor = Math.min(1, Math.max(0.4, Number(usableVolumeFactor) || 0.85));
  const usableVolume = internalVolume * factor;

  return {
    floorArea: Number(floorArea.toFixed(2)),
    internalVolume: Number(internalVolume.toFixed(2)),
    usableVolume: Number(usableVolume.toFixed(2)),
    availableVolume: Number(usableVolume.toFixed(2)),
  };
}

export function getHabitatBounds(mission) {
  const shape = mission?.habitatShape || 'Rectangular';
  const dims = mission?.dimensions || {};
  const height = Number(dims.height) || 3.5;

  if (shape === 'Cylindrical' || shape === 'Circular') {
    const d = Number(dims.diameter) || 12;
    return { shape, width: d, height: d, ceilingHeight: height, radius: d / 2, modules: [] };
  }

  if ((shape === 'Modular' || shape === 'Custom') && Array.isArray(dims.modules) && dims.modules.length > 0) {
    let maxX = 4;
    let maxY = 4;
    for (const m of dims.modules) {
      if (m.x + m.width > maxX) maxX = m.x + m.width;
      if (m.y + m.height > maxY) maxY = m.y + m.height;
    }
    return {
      shape,
      width: maxX,
      height: maxY,
      ceilingHeight: height,
      modules: dims.modules,
    };
  }

  return {
    shape,
    width: Number(dims.length) || 16,
    height: Number(dims.width) || 10,
    ceilingHeight: height,
    modules: [],
  };
}

function isAxisAligned(rotation) {
  const rot = Number(rotation) || 0;
  return rot === 0 || rot % 360 === 0;
}

export function getRotatedZoneCorners(zone) {
  if (isAxisAligned(zone.rotation)) {
    const x2 = zone.x + zone.width;
    const y2 = zone.y + zone.height;
    return [
      { x: zone.x, y: zone.y },
      { x: x2, y: zone.y },
      { x: x2, y: y2 },
      { x: zone.x, y: y2 },
    ];
  }

  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;
  const rad = ((zone.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = zone.width / 2;
  const hh = zone.height / 2;

  const hwc = hw * cos;
  const hws = hw * sin;
  const hhc = hh * cos;
  const hhs = hh * sin;

  return [
    { x: cx - hwc + hhs, y: cy - hws - hhc },
    { x: cx + hwc + hhs, y: cy + hws - hhc },
    { x: cx + hwc - hhs, y: cy + hws + hhc },
    { x: cx - hwc - hhs, y: cy - hws + hhc },
  ];
}

export function getZoneAABB(zone) {
  if (isAxisAligned(zone.rotation)) {
    return {
      minX: zone.x,
      maxX: zone.x + zone.width,
      minY: zone.y,
      maxY: zone.y + zone.height,
    };
  }

  const corners = getRotatedZoneCorners(zone);
  let minX = corners[0].x;
  let maxX = corners[0].x;
  let minY = corners[0].y;
  let maxY = corners[0].y;
  for (let i = 1; i < 4; i++) {
    const c = corners[i];
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }
  return { minX, maxX, minY, maxY };
}

export function isPointInModules(px, py, modules, tol = 0.05) {
  for (let i = 0; i < modules.length; i++) {
    const m = modules[i];
    if (
      px >= m.x - tol &&
      px <= m.x + m.width + tol &&
      py >= m.y - tol &&
      py <= m.y + m.height + tol
    ) {
      return true;
    }
  }
  return false;
}

export function isZoneInsideBounds(zone, bounds) {
  const tol = 0.05;

  if (bounds.shape === 'Cylindrical' || bounds.shape === 'Circular') {
    const cx = bounds.radius;
    const cy = bounds.radius;
    const maxDistSq = (bounds.radius + tol) * (bounds.radius + tol);
    const corners = getRotatedZoneCorners(zone);
    for (let i = 0; i < 4; i++) {
      const dx = corners[i].x - cx;
      const dy = corners[i].y - cy;
      if (dx * dx + dy * dy > maxDistSq) return false;
    }
    return true;
  }

  if (bounds.modules.length > 0) {
    const centerX = zone.x + zone.width / 2;
    const centerY = zone.y + zone.height / 2;
    if (!isPointInModules(centerX, centerY, bounds.modules, tol)) {
      return false;
    }
    const corners = getRotatedZoneCorners(zone);
    for (let i = 0; i < 4; i++) {
      if (!isPointInModules(corners[i].x, corners[i].y, bounds.modules, tol)) {
        return false;
      }
    }
    return true;
  }

  if (isAxisAligned(zone.rotation)) {
    return (
      zone.x >= -tol &&
      zone.y >= -tol &&
      zone.x + zone.width <= bounds.width + tol &&
      zone.y + zone.height <= bounds.height + tol
    );
  }

  const corners = getRotatedZoneCorners(zone);
  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    if (c.x < -tol || c.y < -tol || c.x > bounds.width + tol || c.y > bounds.height + tol) {
      return false;
    }
  }
  return true;
}

export function isZoneInsideHabitat(zone, mission) {
  return isZoneInsideBounds(zone, getHabitatBounds(mission));
}

export function computeOverlapFromAABBs(a, b) {
  const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  if (overlapX <= 0) return 0;
  const overlapY = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  if (overlapY <= 0) return 0;
  return Number((overlapX * overlapY).toFixed(3));
}

export function computeOverlapArea(z1, z2) {
  return computeOverlapFromAABBs(getZoneAABB(z1), getZoneAABB(z2));
}

export function distanceFromAABBs(a, b) {
  const dx = Math.max(0, Math.max(a.minX - b.maxX, b.minX - a.maxX));
  const dy = Math.max(0, Math.max(a.minY - b.maxY, b.minY - a.maxY));
  if (dx === 0 && dy === 0) return 0;
  return Number(Math.hypot(dx, dy).toFixed(3));
}

export function distanceBetweenZones(z1, z2) {
  return distanceFromAABBs(getZoneAABB(z1), getZoneAABB(z2));
}

export function computeLayoutMetrics(zones = [], mission = null) {
  const bounds = getHabitatBounds(mission);
  const missionArea =
    mission?.calculatedMetrics?.floorArea ||
    calculateHabitatMetrics(bounds.shape, mission?.dimensions).floorArea;
  const ceilingHeight = bounds.ceilingHeight || 3.5;

  let occupiedArea = 0;
  for (let i = 0; i < zones.length; i++) {
    occupiedArea += Number(zones[i].width) * Number(zones[i].height);
  }
  const unusedArea = Math.max(0, missionArea - occupiedArea);
  const totalVolume = missionArea * ceilingHeight;

  return {
    totalArea: Number(missionArea.toFixed(2)),
    occupiedArea: Number(occupiedArea.toFixed(2)),
    unusedArea: Number(unusedArea.toFixed(2)),
    totalVolume: Number(totalVolume.toFixed(2)),
  };
}
