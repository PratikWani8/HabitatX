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
    const maxX = Math.max(...dims.modules.map((m) => m.x + m.width));
    const maxY = Math.max(...dims.modules.map((m) => m.y + m.height));
    return {
      shape,
      width: Math.max(4, maxX),
      height: Math.max(4, maxY),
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

export function snapValue(val, gridSize = 0.5, enabled = true) {
  if (!enabled) return Number(val.toFixed(2));
  const snapped = Math.round(val / gridSize) * gridSize;
  return Number(snapped.toFixed(2));
}

export function clampZoneToHabitat(zone, mission) {
  const bounds = getHabitatBounds(mission);
  const width = Math.max(0.5, Math.min(zone.width, bounds.width));
  const height = Math.max(0.5, Math.min(zone.height, bounds.height));
  let x = zone.x;
  let y = zone.y;

  const rot = Number(zone.rotation) || 0;
  const isAxisAligned = rot === 0 || rot % 360 === 0;
  let effW = width;
  let effH = height;
  if (!isAxisAligned) {
    const rad = (rot * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    effW = width * cos + height * sin;
    effH = width * sin + height * cos;
  }

  if (bounds.shape === 'Cylindrical' || bounds.shape === 'Circular') {
    const cx = bounds.radius;
    const cy = bounds.radius;
    const halfDiag = Math.hypot(width / 2, height / 2);
    const maxDist = Math.max(0.1, bounds.radius - halfDiag);
    const zcx = x + width / 2;
    const zcy = y + height / 2;
    const dx = zcx - cx;
    const dy = zcy - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist && dist > 0) {
      const ratio = maxDist / dist;
      x = cx + dx * ratio - width / 2;
      y = cy + dy * ratio - height / 2;
    }
    x = Math.max(0, Math.min(x, bounds.width - width));
    y = Math.max(0, Math.min(y, bounds.height - height));
  } else {
    const padX = Math.max(0, (effW - width) / 2);
    const padY = Math.max(0, (effH - height) / 2);
    const minX = Math.min(padX, Math.max(0, (bounds.width - width) / 2));
    const maxX = Math.max(minX, bounds.width - width - padX);
    const minY = Math.min(padY, Math.max(0, (bounds.height - height) / 2));
    const maxY = Math.max(minY, bounds.height - height - padY);
    x = Math.max(minX, Math.min(x, maxX));
    y = Math.max(minY, Math.min(y, maxY));
  }

  return {
    ...zone,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    width: Number(width.toFixed(2)),
    height: Number(height.toFixed(2)),
  };
}

export function zonesIntersect(a, b) {
  return (
    a.x < b.x + b.width - 0.02 &&
    a.x + a.width > b.x + 0.02 &&
    a.y < b.y + b.height - 0.02 &&
    a.y + a.height > b.y + 0.02
  );
}
