import {
  computeOverlapFromAABBs,
  getHabitatBounds,
  getZoneAABB,
  isZoneInsideBounds,
} from '../../utils/geometry.js';
import { runHabitatValidation } from '../validation/validationService.js';
import { calculateHabitatScore } from '../scoring/scoringService.js';

function cloneZonesShallow(zones) {
  return zones.map((z) => ({ ...z }));
}

function snap(val, step = 0.5) {
  return Number((Math.round(val / step) * step).toFixed(2));
}

function buildOtherAABBs(zones, skipIndex) {
  const aabbs = [];
  for (let i = 0; i < zones.length; i++) {
    if (i !== skipIndex) {
      aabbs.push(getZoneAABB(zones[i]));
    }
  }
  return aabbs;
}

function hasOverlapWithAABBs(candidateAABB, otherAABBs) {
  for (let i = 0; i < otherAABBs.length; i++) {
    if (computeOverlapFromAABBs(candidateAABB, otherAABBs[i]) > 0.02) {
      return true;
    }
  }
  return false;
}

/**
 * Generates valid non-overlapping candidate positions for a zone inside precomputed habitat bounds.
 */
function findValidPositions(zone, zoneIndex, allZones, bounds, step = 1.0) {
  const candidates = [];
  const otherAABBs = buildOtherAABBs(allZones, zoneIndex);
  const maxX = Math.max(0, bounds.width - zone.width);
  const maxY = Math.max(0, bounds.height - zone.height);

  for (let x = 0; x <= maxX + 0.01; x += step) {
    const sx = snap(x, 0.5);
    for (let y = 0; y <= maxY + 0.01; y += step) {
      const sy = snap(y, 0.5);
      const testZone = { ...zone, x: sx, y: sy };
      if (!isZoneInsideBounds(testZone, bounds)) continue;
      if (!hasOverlapWithAABBs(getZoneAABB(testZone), otherAABBs)) {
        candidates.push(testZone);
      }
    }
  }
  return candidates;
}

function sampleDistributedCandidates(candidates, limit = 24) {
  if (candidates.length <= limit) return candidates;
  const sampled = [];
  const step = candidates.length / limit;
  for (let i = 0; i < limit; i++) {
    sampled.push(candidates[Math.floor(i * step)]);
  }
  return sampled;
}

/**
 * Deterministic constraint-based layout optimizer.
 * Evaluates candidate moves across boundaries, overlaps, acoustic separation,
 * functional adjacency, and evacuation connectivity.
 */
export function optimizeHabitatLayout(layout, mission) {
  const originalZones = cloneZonesShallow(layout.zones || []);
  const bounds = getHabitatBounds(mission);
  const baseValidation = runHabitatValidation({ ...layout, zones: originalZones }, mission);
  const baseScore = calculateHabitatScore(baseValidation);

  let bestZones = cloneZonesShallow(originalZones);
  let bestValidation = baseValidation;
  let bestScore = baseScore;
  const changes = [];

  if (originalZones.length === 0) {
    return {
      originalScore: baseScore.overallScore,
      optimizedScore: baseScore.overallScore,
      scoreDelta: 0,
      originalCategoryScores: baseScore.categoryScores,
      optimizedCategoryScores: baseScore.categoryScores,
      originalIssuesCount: baseValidation.issues.length,
      optimizedIssuesCount: baseValidation.issues.length,
      proposedZones: originalZones,
      changes: [],
      disclaimer:
        'Optimization improves score against configured rules; it does not certify flight safety or replace human engineering review.',
    };
  }

  // Pass 1: Fix out-of-bounds and overlapping zones first
  const workingZones = cloneZonesShallow(bestZones);
  for (let idx = 0; idx < workingZones.length; idx++) {
    const z = workingZones[idx];
    const outOfBounds = !isZoneInsideBounds(z, bounds);
    const overlaps = hasOverlapWithAABBs(getZoneAABB(z), buildOtherAABBs(workingZones, idx));

    if (outOfBounds || overlaps) {
      const validSpots = findValidPositions(z, idx, workingZones, bounds, 1.0);
      if (validSpots.length > 0) {
        validSpots.sort(
          (a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y)
        );
        workingZones[idx] = validSpots[0];
      }
    }
  }

  const pass1Val = runHabitatValidation({ ...layout, zones: workingZones }, mission);
  const pass1Score = calculateHabitatScore(pass1Val);
  if (
    pass1Score.overallScore > bestScore.overallScore ||
    pass1Score.criticalCount < bestScore.criticalCount
  ) {
    bestZones = cloneZonesShallow(workingZones);
    bestValidation = pass1Val;
    bestScore = pass1Score;
  }

  // Pass 2: Iterative improvement on problematic zones (noisy zones, hygiene, storage, sleeping, medical)
  const priorityMoveTypes = new Set([
    'exercise',
    'utility',
    'life_support',
    'hygiene',
    'storage',
    'sleeping',
    'medical',
  ]);

  const maxIterations = 2;
  for (let iter = 0; iter < maxIterations; iter++) {
    let improvedThisPass = false;
    for (let idx = 0; idx < workingZones.length; idx++) {
      const z = workingZones[idx];
      if (!priorityMoveTypes.has(z.type)) continue;

      const otherAABBs = buildOtherAABBs(workingZones, idx);
      const gridSpots = findValidPositions(z, idx, workingZones, bounds, 1.5);
      const nearSpots = [];

      const corridors = workingZones.filter((c) => c.type === 'corridor');
      if (corridors.length > 0) {
        const c = corridors[0];
        const candidatesNear = [
          { ...z, x: snap(c.x), y: snap(Math.max(0, c.y - z.height - 0.1)) },
          { ...z, x: snap(c.x), y: snap(c.y + c.height + 0.1) },
          { ...z, x: snap(c.x + c.width - z.width), y: snap(Math.max(0, c.y - z.height - 0.1)) },
          { ...z, x: snap(c.x + c.width - z.width), y: snap(c.y + c.height + 0.1) },
        ];
        for (const ns of candidatesNear) {
          if (isZoneInsideBounds(ns, bounds) && !hasOverlapWithAABBs(getZoneAABB(ns), otherAABBs)) {
            nearSpots.push(ns);
          }
        }
      }

      // Evaluate up to 24 evenly distributed candidate positions + corridor-adjacent spots
      const remainingBudget = Math.max(4, 24 - nearSpots.length);
      const sample = [...nearSpots, ...sampleDistributedCandidates(gridSpots, remainingBudget)].slice(0, 24);

      let localBestZone = z;
      let localBestScore = bestScore;
      let localBestVal = bestValidation;

      const trial = cloneZonesShallow(workingZones);
      for (const cand of sample) {
        trial[idx] = cand;
        const val = runHabitatValidation({ ...layout, zones: trial }, mission);
        const sc = calculateHabitatScore(val);

        const isBetter =
          sc.criticalCount < localBestScore.criticalCount ||
          (sc.criticalCount === localBestScore.criticalCount &&
            sc.overallScore > localBestScore.overallScore);

        if (isBetter) {
          localBestZone = cand;
          localBestScore = sc;
          localBestVal = val;
        }
      }

      if (localBestZone.zoneId && (localBestZone.x !== z.x || localBestZone.y !== z.y)) {
        workingZones[idx] = localBestZone;
        bestZones = cloneZonesShallow(workingZones);
        bestScore = localBestScore;
        bestValidation = localBestVal;
        improvedThisPass = true;
      }
    }
    if (!improvedThisPass) break;
  }

  // Summarize actual coordinate deltas
  for (const orig of originalZones) {
    const next = bestZones.find((z) => z.zoneId === orig.zoneId);
    if (next && (Math.abs(next.x - orig.x) > 0.05 || Math.abs(next.y - orig.y) > 0.05)) {
      changes.push({
        zoneId: orig.zoneId,
        zoneName: orig.name,
        type: orig.type,
        action: 'MOVE_ZONE',
        from: { x: orig.x, y: orig.y },
        to: { x: next.x, y: next.y },
        reason: describeMoveReason(orig, next, baseValidation, bestValidation),
      });
    }
  }

  return {
    originalScore: baseScore.overallScore,
    optimizedScore: bestScore.overallScore,
    scoreDelta: bestScore.overallScore - baseScore.overallScore,
    originalCategoryScores: baseScore.categoryScores,
    optimizedCategoryScores: bestScore.categoryScores,
    originalIssuesCount: baseValidation.issues.length,
    optimizedIssuesCount: bestValidation.issues.length,
    originalCriticalCount: baseScore.criticalCount,
    optimizedCriticalCount: bestScore.criticalCount,
    proposedZones: bestZones,
    changes,
    disclaimer:
      'Optimization improves score against configured rules; it does not certify flight safety or replace human engineering review.',
  };
}

function describeMoveReason(orig, next, beforeVal, afterVal) {
  const hadNoise = beforeVal.issues.some(
    (i) => i.category === 'Noise Conflict' && i.affectedZones.includes(orig.zoneId)
  );
  const stillNoise = afterVal.issues.some(
    (i) => i.category === 'Noise Conflict' && i.affectedZones.includes(orig.zoneId)
  );
  if (hadNoise && !stillNoise) {
    return 'Increased acoustic separation from quiet crew sleeping/medical compartments.';
  }
  const hadOverlap = beforeVal.issues.some(
    (i) => i.category === 'Zone Overlap' && i.affectedZones.includes(orig.zoneId)
  );
  if (hadOverlap) {
    return 'Resolved geometric overlap inside habitat boundary.';
  }
  const dist = Math.hypot(next.x - orig.x, next.y - orig.y).toFixed(1);
  return `Repositioned by ${dist}m to improve connectivity, adjacency, and overall layout score.`;
}
