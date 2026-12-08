import {
  computeOverlapFromAABBs,
  distanceFromAABBs,
  getHabitatBounds,
  getZoneAABB,
  isZoneInsideBounds,
} from '../../utils/geometry.js';
import { analyzeEvacuation } from '../evacuation/evacuationService.js';

function makeIssue(
  id,
  severity,
  category,
  description,
  affectedZones = [],
  location = {},
  suggestedCorrection = '',
  ruleReference = ''
) {
  return {
    issueId: id,
    severity,
    category,
    description,
    affectedZones,
    location: {
      x: Number((location.x || 0).toFixed(2)),
      y: Number((location.y || 0).toFixed(2)),
      overlapArea: Number((location.overlapArea || 0).toFixed(2)),
    },
    suggestedCorrection,
    ruleReference,
  };
}

/**
 * Deterministic multi-rule habitat engineering validation engine.
 */
export function runHabitatValidation(layout, mission, customRules = {}) {
  const zones = layout?.zones || [];
  const reqs = {
    minPersonalAreaPerCrew: 4.5,
    requiredStorageCapacity: 12,
    requiredEmergencyExits: 2,
    exerciseAreaMin: 8,
    medicalAreaMin: 6,
    foodStorageMin: 6,
    minCorridorWidth: 1.2,
    acousticSeparationMeters: 2.0,
    ...(mission?.engineeringRequirements?.toObject?.() || mission?.engineeringRequirements || {}),
    ...customRules,
  };

  const crewSize = mission?.crewSize || 4;
  const missionDuration = mission?.missionDuration || 180;
  const bounds = getHabitatBounds(mission);
  const totalArea = mission?.calculatedMetrics?.floorArea || bounds.width * bounds.height;
  const ceilingHeight = bounds.ceilingHeight || 3.5;

  // Precompute AABBs and group zones in one pass
  const aabbs = new Array(zones.length);
  const indexById = new Map();
  const zoneByName = new Map();
  const sleepingZones = [];
  const noisyZones = [];
  const quietZones = [];
  const corridors = [];
  const foodZones = [];
  const storageZones = [];
  const hygieneZones = [];
  const medicalZones = [];

  let occupiedArea = 0;
  let sleepingArea = 0;
  let storageArea = 0;
  let exerciseArea = 0;
  let medicalArea = 0;
  let foodArea = 0;

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    aabbs[i] = getZoneAABB(z);
    indexById.set(z.zoneId, i);
    zoneByName.set(z.name, z);

    const zArea = z.width * z.height;
    occupiedArea += zArea;

    if (z.type === 'sleeping') {
      sleepingZones.push(z);
      sleepingArea += zArea;
      quietZones.push({ zone: z, index: i });
    } else if (z.type === 'medical') {
      medicalZones.push(z);
      medicalArea += zArea;
      quietZones.push({ zone: z, index: i });
    } else if (z.type === 'exercise') {
      exerciseArea += zArea;
    } else if (z.type === 'corridor') {
      corridors.push(z);
    } else if (z.type === 'food') {
      foodZones.push({ zone: z, index: i });
      foodArea += zArea;
    } else if (z.type === 'storage') {
      storageZones.push({ zone: z, index: i });
      storageArea += zArea;
    } else if (z.type === 'hygiene') {
      hygieneZones.push({ zone: z, index: i });
    }

    if (
      z.type === 'exercise' ||
      z.type === 'utility' ||
      z.type === 'life_support' ||
      (z.noiseLevel || 0) >= 65
    ) {
      noisyZones.push({ zone: z, index: i });
    }
  }

  const issues = [];
  const passedChecks = [];
  let seq = 1;
  const nextId = (prefix) => `${prefix}_${seq++}`;

  // ------------------------------------------------------------------
  // A. SPACE UTILIZATION & BOUNDARY CONTAINMENT
  // ------------------------------------------------------------------
  const unusedArea = Math.max(0, totalArea - occupiedArea);
  const spaceUtilizationPercent =
    totalArea > 0 ? Number(((occupiedArea / totalArea) * 100).toFixed(1)) : 0;
  const areaPerCrew = Number((occupiedArea / Math.max(1, crewSize)).toFixed(2));
  const volumePerCrew = Number(((totalArea * ceilingHeight) / Math.max(1, crewSize)).toFixed(2));

  let outOfBoundsCount = 0;
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (!isZoneInsideBounds(z, bounds)) {
      outOfBoundsCount += 1;
      issues.push(
        makeIssue(
          nextId('BND'),
          'critical',
          'Habitat Boundary',
          `Zone "${z.name}" extends outside the configured ${bounds.shape} habitat hull boundary.`,
          [z.zoneId],
          { x: z.x, y: z.y },
          `Move or resize "${z.name}" so all corners stay within the habitat perimeter.`,
          'ENG-BND-01'
        )
      );
    }
  }
  if (outOfBoundsCount === 0 && zones.length > 0) {
    passedChecks.push(
      makeIssue(
        nextId('BND'),
        'passed',
        'Habitat Boundary',
        'All placed zones lie cleanly inside the habitat hull boundary.',
        [],
        {},
        '',
        'ENG-BND-01'
      )
    );
  }

  if (occupiedArea > totalArea + 0.5) {
    issues.push(
      makeIssue(
        nextId('SPC'),
        'critical',
        'Space Utilization',
        `Total zone area (${occupiedArea.toFixed(1)} m²) exceeds available floor area (${totalArea.toFixed(1)} m²).`,
        [],
        {},
        'Reduce zone dimensions or eliminate overlaps.',
        'ENG-SPC-01'
      )
    );
  } else if (zones.length > 0 && spaceUtilizationPercent < 25) {
    issues.push(
      makeIssue(
        nextId('SPC'),
        'warning',
        'Space Utilization',
        `Low habitat utilization (${spaceUtilizationPercent}%). Large unassigned areas remain.`,
        [],
        {},
        'Add missing mission compartments or compact unused dead space.',
        'ENG-SPC-02'
      )
    );
  } else if (zones.length > 0) {
    passedChecks.push(
      makeIssue(
        nextId('SPC'),
        'passed',
        'Space Utilization',
        `Habitat space utilization is ${spaceUtilizationPercent}% (${occupiedArea.toFixed(1)} / ${totalArea.toFixed(1)} m²).`,
        [],
        {},
        '',
        'ENG-SPC-02'
      )
    );
  }

  // Excessively large single non-corridor zone check (> 45% of floor area)
  for (const z of zones) {
    const zArea = z.width * z.height;
    if (z.type !== 'corridor' && totalArea > 0 && zArea / totalArea > 0.45) {
      issues.push(
        makeIssue(
          nextId('SPC'),
          'warning',
          'Space Utilization',
          `Zone "${z.name}" occupies ${((zArea / totalArea) * 100).toFixed(0)}% of the entire habitat floor.`,
          [z.zoneId],
          { x: z.x, y: z.y },
          'Subdivide oversized zone to leave room for corridors and other functions.',
          'ENG-SPC-03'
        )
      );
    }
  }

  // Personal sleeping area per crew member
  const requiredSleepingArea = reqs.minPersonalAreaPerCrew * crewSize;
  if (sleepingArea < requiredSleepingArea) {
    issues.push(
      makeIssue(
        nextId('CREW'),
        'warning',
        'Personal Living Space',
        `Sleeping area (${sleepingArea.toFixed(1)} m²) is below configured assumption (${requiredSleepingArea.toFixed(1)} m² for ${crewSize} crew).`,
        sleepingZones.map((z) => z.zoneId),
        {},
        `Expand sleeping quarters by at least ${(requiredSleepingArea - sleepingArea).toFixed(1)} m².`,
        'ENG-CREW-01'
      )
    );
  } else {
    passedChecks.push(
      makeIssue(
        nextId('CREW'),
        'passed',
        'Personal Living Space',
        `Sleeping quarters (${sleepingArea.toFixed(1)} m²) satisfy configured personal space (${requiredSleepingArea.toFixed(1)} m²).`,
        sleepingZones.map((z) => z.zoneId),
        {},
        '',
        'ENG-CREW-01'
      )
    );
  }

  // ------------------------------------------------------------------
  // B. ZONE OVERLAP DETECTION
  // ------------------------------------------------------------------
  let overlapCount = 0;
  for (let i = 0; i < zones.length; i++) {
    const a = zones[i];
    const aAABB = aabbs[i];
    for (let j = i + 1; j < zones.length; j++) {
      const overlapArea = computeOverlapFromAABBs(aAABB, aabbs[j]);
      if (overlapArea > 0.02) {
        const b = zones[j];
        overlapCount += 1;
        issues.push(
          makeIssue(
            nextId('OVL'),
            'critical',
            'Zone Overlap',
            `Zones "${a.name}" and "${b.name}" physically overlap by ${overlapArea.toFixed(2)} m².`,
            [a.zoneId, b.zoneId],
            {
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
              overlapArea,
            },
            `Separate "${a.name}" and "${b.name}" so they do not intersect.`,
            'ENG-GEO-01'
          )
        );
      }
    }
  }
  if (overlapCount === 0 && zones.length > 0) {
    passedChecks.push(
      makeIssue(
        nextId('OVL'),
        'passed',
        'Zone Overlap',
        'Zero geometric overlaps detected between compartments.',
        [],
        {},
        '',
        'ENG-GEO-01'
      )
    );
  }

  // ------------------------------------------------------------------
  // C. NOISE CONFLICT DETECTION
  // ------------------------------------------------------------------
  let noiseConflictCount = 0;
  for (const nEntry of noisyZones) {
    const n = nEntry.zone;
    const nAABB = aabbs[nEntry.index];
    const nIso = n.customProperties?.acousticIsolation || 0;

    for (const qEntry of quietZones) {
      const q = qEntry.zone;
      if (n.zoneId === q.zoneId) continue;
      const dist = distanceFromAABBs(nAABB, aabbs[qEntry.index]);
      const isolationBonus = (nIso + (q.customProperties?.acousticIsolation || 0)) * 0.05;
      const effectiveThreshold = Math.max(0.5, reqs.acousticSeparationMeters - isolationBonus);

      if (dist < effectiveThreshold) {
        noiseConflictCount += 1;
        issues.push(
          makeIssue(
            nextId('ACU'),
            'warning',
            'Noise Conflict',
            `High-noise zone "${n.name}" (${n.noiseLevel} dB) is ${dist.toFixed(2)}m from quiet zone "${q.name}" (threshold ${effectiveThreshold.toFixed(2)}m).`,
            [n.zoneId, q.zoneId],
            { x: q.x, y: q.y },
            `Move "${n.name}" at least ${effectiveThreshold.toFixed(1)}m away from "${q.name}" or increase acoustic isolation.`,
            'ENG-ACU-01'
          )
        );
      }
    }
  }
  if (noiseConflictCount === 0 && noisyZones.length > 0 && quietZones.length > 0) {
    passedChecks.push(
      makeIssue(
        nextId('ACU'),
        'passed',
        'Noise Separation',
        'All noisy equipment/exercise areas maintain configured acoustic separation from sleeping and medical bays.',
        [],
        {},
        '',
        'ENG-ACU-01'
      )
    );
  }

  // ------------------------------------------------------------------
  // D. EMERGENCY EXIT & EVACUATION GRAPH VALIDATION
  // ------------------------------------------------------------------
  const evacuationAnalysis = analyzeEvacuation(layout, mission);

  if (evacuationAnalysis.totalExits === 0) {
    issues.push(
      makeIssue(
        nextId('EVAC'),
        'critical',
        'Emergency Exit',
        'No emergency exit hatch has been placed in the habitat layout.',
        [],
        {},
        `Place at least ${reqs.requiredEmergencyExits} Emergency Exit zone(s) connected to the main corridor.`,
        'ENG-EVAC-01'
      )
    );
  } else if (evacuationAnalysis.totalExits < reqs.requiredEmergencyExits) {
    issues.push(
      makeIssue(
        nextId('EVAC'),
        'warning',
        'Emergency Exit',
        `Only ${evacuationAnalysis.totalExits} emergency exit(s) present; mission configuration expects ${reqs.requiredEmergencyExits}.`,
        [],
        {},
        'Add redundant emergency exit hatches for dual-egress resilience.',
        'ENG-EVAC-02'
      )
    );
  }

  for (const blockedId of evacuationAnalysis.blockedExitIds) {
    const idx = indexById.get(blockedId);
    const ex = idx !== undefined ? zones[idx] : null;
    issues.push(
      makeIssue(
        nextId('EVAC'),
        'critical',
        'Blocked Emergency Exit',
        evacuationAnalysis.blockedReasons[blockedId] || `Emergency exit "${ex?.name}" is blocked.`,
        [blockedId],
        ex ? { x: ex.x, y: ex.y } : {},
        'Clear obstructions around the exit and ensure an adjacent corridor or passable door.',
        'ENG-EVAC-03'
      )
    );
  }

  if (evacuationAnalysis.unreachableZones.length > 0) {
    const unreachableIds = evacuationAnalysis.unreachableZones
      .map((name) => zoneByName.get(name)?.zoneId)
      .filter(Boolean);
    issues.push(
      makeIssue(
        nextId('EVAC'),
        'critical',
        'Evacuation Route',
        `Occupied zones with no accessible evacuation route to an exit: ${evacuationAnalysis.unreachableZones.join(', ')}.`,
        unreachableIds,
        {},
        'Connect isolated compartments to corridors or directly link them to an unobstructed emergency exit.',
        'ENG-EVAC-04'
      )
    );
  } else if (
    evacuationAnalysis.totalExits > 0 &&
    evacuationAnalysis.blockedExits === 0 &&
    evacuationAnalysis.occupiedZoneCount > 0
  ) {
    passedChecks.push(
      makeIssue(
        nextId('EVAC'),
        'passed',
        'Evacuation Connectivity',
        `All ${evacuationAnalysis.occupiedZoneCount} occupied zone(s) have verified graph paths to accessible emergency exits.`,
        [],
        {},
        '',
        'ENG-EVAC-04'
      )
    );
  }

  // ------------------------------------------------------------------
  // E. ACCESSIBILITY CHECK
  // ------------------------------------------------------------------
  for (const c of corridors) {
    const minDim = Math.min(c.width, c.height);
    if (minDim < reqs.minCorridorWidth) {
      issues.push(
        makeIssue(
          nextId('ACC'),
          'warning',
          'Corridor Accessibility',
          `Corridor "${c.name}" clearance (${minDim.toFixed(2)}m) is below minimum width (${reqs.minCorridorWidth}m).`,
          [c.zoneId],
          { x: c.x, y: c.y },
          `Widen "${c.name}" to at least ${reqs.minCorridorWidth}m for safe EVA/stretcher transit.`,
          'ENG-ACC-01'
        )
      );
    }
  }

  // ------------------------------------------------------------------
  // F. ZONE ADJACENCY CHECK (Configurable functional heuristics)
  // ------------------------------------------------------------------
  for (const hEntry of hygieneZones) {
    const h = hEntry.zone;
    const hAABB = aabbs[hEntry.index];
    for (const fEntry of foodZones) {
      if (distanceFromAABBs(hAABB, aabbs[fEntry.index]) < 0.75) {
        const f = fEntry.zone;
        issues.push(
          makeIssue(
            nextId('ADJ'),
            'warning',
            'Zone Adjacency',
            `Hygiene zone "${h.name}" is directly adjacent to Food/Galley "${f.name}" (< 0.75m).`,
            [h.zoneId, f.zoneId],
            { x: f.x, y: f.y },
            'Separate hygiene and food preparation zones for contamination control.',
            'ENG-ADJ-01'
          )
        );
      }
    }
  }

  if (foodZones.length > 0 && storageZones.length > 0) {
    let minFoodStorDist = Infinity;
    let bestFoodId = foodZones[0].zone.zoneId;
    let bestStorageId = storageZones[0].zone.zoneId;

    for (const fEntry of foodZones) {
      const fAABB = aabbs[fEntry.index];
      for (const sEntry of storageZones) {
        const d = distanceFromAABBs(fAABB, aabbs[sEntry.index]);
        if (d < minFoodStorDist) {
          minFoodStorDist = d;
          bestFoodId = fEntry.zone.zoneId;
          bestStorageId = sEntry.zone.zoneId;
        }
      }
    }

    if (minFoodStorDist > 5.0) {
      issues.push(
        makeIssue(
          nextId('ADJ'),
          'info',
          'Zone Adjacency',
          `Food/Galley is ${minFoodStorDist.toFixed(1)}m from the nearest Storage bay.`,
          [bestFoodId, bestStorageId],
          {},
          'Consider placing dry/cold storage closer to the galley to streamline meal prep.',
          'ENG-ADJ-02'
        )
      );
    } else {
      passedChecks.push(
        makeIssue(
          nextId('ADJ'),
          'passed',
          'Zone Adjacency',
          'Food preparation and storage zones are conveniently co-located.',
          [],
          {},
          '',
          'ENG-ADJ-02'
        )
      );
    }
  }

  // ------------------------------------------------------------------
  // G. MISSION REQUIREMENT VALIDATION (Dynamic with crew & duration)
  // ------------------------------------------------------------------
  const durationFactor = missionDuration >= 180 ? 1.25 : missionDuration >= 90 ? 1.1 : 1.0;
  const requiredStorageArea = Number((reqs.requiredStorageCapacity * durationFactor).toFixed(1));

  if (storageArea < requiredStorageArea) {
    issues.push(
      makeIssue(
        nextId('REQ'),
        'warning',
        'Mission Requirements',
        `Storage area (${storageArea.toFixed(1)} m²) is below mission-adjusted assumption (${requiredStorageArea} m² for ${missionDuration} days).`,
        storageZones.map((s) => s.zone.zoneId),
        {},
        `Add or expand Storage zones to at least ${requiredStorageArea} m².`,
        'ENG-REQ-01'
      )
    );
  }

  if (missionDuration >= 30 && exerciseArea < reqs.exerciseAreaMin) {
    issues.push(
      makeIssue(
        nextId('REQ'),
        'warning',
        'Mission Requirements',
        `Exercise countermeasure area (${exerciseArea.toFixed(1)} m²) is below configured minimum (${reqs.exerciseAreaMin} m²) for a ${missionDuration}-day mission.`,
        [],
        {},
        `Allocate at least ${reqs.exerciseAreaMin} m² for crew exercise.`,
        'ENG-REQ-02'
      )
    );
  }

  if (medicalArea < reqs.medicalAreaMin) {
    issues.push(
      makeIssue(
        nextId('REQ'),
        'warning',
        'Mission Requirements',
        `Medical bay area (${medicalArea.toFixed(1)} m²) is below configured minimum (${reqs.medicalAreaMin} m²).`,
        medicalZones.map((z) => z.zoneId),
        {},
        `Allocate at least ${reqs.medicalAreaMin} m² for medical diagnostics & care.`,
        'ENG-REQ-03'
      )
    );
  }

  if (foodArea < reqs.foodStorageMin) {
    issues.push(
      makeIssue(
        nextId('REQ'),
        'info',
        'Mission Requirements',
        `Food & Galley area (${foodArea.toFixed(1)} m²) is below configured target (${reqs.foodStorageMin} m²).`,
        foodZones.map((f) => f.zone.zoneId),
        {},
        `Expand Food & Galley zone to at least ${reqs.foodStorageMin} m².`,
        'ENG-REQ-04'
      )
    );
  }

  if (hygieneZones.length === 0) {
    issues.push(
      makeIssue(
        nextId('REQ'),
        'warning',
        'Mission Requirements',
        'No Hygiene zone placed in the habitat.',
        [],
        {},
        'Add at least one Hygiene compartment for crew health.',
        'ENG-REQ-05'
      )
    );
  }

  return {
    metrics: {
      totalArea: Number(totalArea.toFixed(2)),
      occupiedArea: Number(occupiedArea.toFixed(2)),
      unusedArea: Number(unusedArea.toFixed(2)),
      spaceUtilizationPercent,
      areaPerCrew,
      volumePerCrew,
      zoneCount: zones.length,
    },
    issues,
    passedChecks,
    evacuationAnalysis: {
      totalExits: evacuationAnalysis.totalExits,
      accessibleExits: evacuationAnalysis.accessibleExits,
      blockedExits: evacuationAnalysis.blockedExits,
      unreachableZones: evacuationAnalysis.unreachableZones,
      routes: evacuationAnalysis.routes,
      bottlenecks: evacuationAnalysis.bottlenecks,
    },
  };
}
