import { describe, it, expect } from 'vitest';
import {
  calculateHabitatMetrics,
  computeOverlapArea,
  distanceBetweenZones,
  getRotatedZoneCorners,
  getZoneAABB,
  isZoneInsideHabitat,
} from '../src/utils/geometry.js';
import { runHabitatValidation } from '../src/services/validation/validationService.js';
import { calculateHabitatScore } from '../src/services/scoring/scoringService.js';
import {
  analyzeEvacuation,
  simulateEvacuationWithDisabledExits,
} from '../src/services/evacuation/evacuationService.js';
import {
  simulateCrewMovement,
  simulateEnvironmentAndResources,
} from '../src/services/simulation/simulationService.js';
import { optimizeHabitatLayout } from '../src/services/optimization/optimizerService.js';
import { appendLayoutVersionSnapshot, MAX_VERSION_HISTORY } from '../src/services/layouts/layoutMutationService.js';

describe('Phase 9 — Engineering Geometry, Validation, Graph & Optimizer Edge Cases', () => {
  it('computes exact metrics, rotated AABBs, overlaps, and hull containment across Rectangular, Cylindrical, and Modular hulls', () => {
    const modMetrics = calculateHabitatMetrics(
      'Modular',
      {
        height: 4,
        modules: [
          { id: 'm1', x: 0, y: 0, width: 10, height: 6 },
          { id: 'm2', x: 10, y: 1, width: 6, height: 4 },
        ],
      },
      0.8
    );
    expect(modMetrics.floorArea).toBe(84);
    expect(modMetrics.internalVolume).toBe(336);
    expect(modMetrics.usableVolume).toBe(268.8);

    const z0 = { zoneId: 'z0', x: 2, y: 2, width: 4, height: 2, rotation: 0 };
    expect(getZoneAABB(z0)).toEqual({ minX: 2, maxX: 6, minY: 2, maxY: 4 });
    expect(getRotatedZoneCorners(z0)).toEqual([
      { x: 2, y: 2 },
      { x: 6, y: 2 },
      { x: 6, y: 4 },
      { x: 2, y: 4 },
    ]);

    const z90 = { zoneId: 'z90', x: 2, y: 2, width: 4, height: 2, rotation: 90 };
    const aabb90 = getZoneAABB(z90);
    expect(aabb90.minX).toBeCloseTo(3, 5);
    expect(aabb90.maxX).toBeCloseTo(5, 5);
    expect(aabb90.minY).toBeCloseTo(1, 5);
    expect(aabb90.maxY).toBeCloseTo(5, 5);

    const zOther = { zoneId: 'zo', x: 4, y: 2, width: 2, height: 2, rotation: 0 };
    expect(computeOverlapArea(z90, zOther)).toBeCloseTo(2, 2);
    expect(distanceBetweenZones(z0, { zoneId: 'zf', x: 9, y: 2, width: 2, height: 2 })).toBe(3);

    const cylMission = { habitatShape: 'Cylindrical', dimensions: { diameter: 12, height: 3.5 } };
    expect(isZoneInsideHabitat({ x: 4.5, y: 4.5, width: 3, height: 3, rotation: 0 }, cylMission)).toBe(true);
    expect(isZoneInsideHabitat({ x: 0, y: 0, width: 3, height: 3, rotation: 0 }, cylMission)).toBe(false);

    const modMission = {
      habitatShape: 'Modular',
      dimensions: {
        height: 3.5,
        modules: [
          { id: 'm1', x: 0, y: 0, width: 8, height: 6 },
          { id: 'm2', x: 8, y: 2, width: 6, height: 4 },
        ],
      },
    };
    expect(isZoneInsideHabitat({ x: 9, y: 2.5, width: 4, height: 3, rotation: 0 }, modMission)).toBe(true);
    expect(isZoneInsideHabitat({ x: 9, y: 0, width: 4, height: 1.5, rotation: 0 }, modMission)).toBe(false);
  });

  it('evaluates acoustic isolation bonus, hygiene/food contamination adjacency, narrow corridors, and duration-adjusted storage', () => {
    const mission = {
      crewSize: 4,
      missionDuration: 200,
      habitatShape: 'Rectangular',
      dimensions: { length: 16, width: 10, height: 3.5 },
      calculatedMetrics: { floorArea: 160 },
      engineeringRequirements: {
        minPersonalAreaPerCrew: 4.5,
        requiredStorageCapacity: 12,
        requiredEmergencyExits: 2,
        exerciseAreaMin: 8,
        medicalAreaMin: 6,
        foodStorageMin: 6,
        minCorridorWidth: 1.2,
        acousticSeparationMeters: 2.0,
      },
    };

    const layout = {
      zones: [
        {
          zoneId: 'sleep',
          type: 'sleeping',
          name: 'Sleep',
          x: 0.5,
          y: 0.5,
          width: 4,
          height: 3,
          noiseLevel: 25,
          customProperties: { acousticIsolation: 20, isOccupied: true },
        },
        {
          zoneId: 'exer',
          type: 'exercise',
          name: 'Gym',
          x: 5.5,
          y: 0.5,
          width: 3,
          height: 3,
          noiseLevel: 75,
          customProperties: { acousticIsolation: 10, isOccupied: true },
        },
        { zoneId: 'hyg', type: 'hygiene', name: 'Hygiene', x: 0.5, y: 5.5, width: 2.5, height: 2 },
        { zoneId: 'food', type: 'food', name: 'Galley', x: 3.2, y: 5.5, width: 3, height: 2 },
        { zoneId: 'corr', type: 'corridor', name: 'Narrow Spine', x: 0.5, y: 3.6, width: 10, height: 0.9 },
        { zoneId: 'stor', type: 'storage', name: 'Storage', x: 10, y: 5.5, width: 3, height: 3 },
        { zoneId: 'exit1', type: 'emergency_exit', name: 'Exit 1', x: 10.6, y: 3.6, width: 1.5, height: 1.5 },
      ],
      connections: [],
    };

    const val = runHabitatValidation(layout, mission);
    const rules = new Set(val.issues.map((i) => i.ruleReference));

    // Acoustic isolation reduced threshold from 2.0m to 0.5m, so 1.0m distance passes!
    expect(rules.has('ENG-ACU-01')).toBe(false);
    expect(val.passedChecks.some((c) => c.ruleReference === 'ENG-ACU-01')).toBe(true);

    expect(rules.has('ENG-ADJ-01')).toBe(true); // Hygiene 0.2m from Food
    expect(rules.has('ENG-ACC-01')).toBe(true); // Corridor 0.9m < 1.2m
    expect(rules.has('ENG-REQ-01')).toBe(true); // Storage 9m2 < 12 * 1.25 = 15m2
    expect(rules.has('ENG-CREW-01')).toBe(true); // Sleep 12m2 < 18m2
    expect(rules.has('ENG-EVAC-02')).toBe(true); // 1 exit < 2 required
  });

  it('computes multi-exit alternative counts, disabled-exit contingencies, and single-pass environment topology', () => {
    const layout = {
      zones: [
        { zoneId: 's1', type: 'sleeping', name: 'Sleep', x: 1, y: 1, width: 3, height: 2.5 },
        { zoneId: 'w1', type: 'work', name: 'Lab', x: 4.2, y: 1, width: 3, height: 2.5 },
        { zoneId: 'c1', type: 'corridor', name: 'Spine', x: 1, y: 3.7, width: 8, height: 1.5 },
        { zoneId: 'e1', type: 'emergency_exit', name: 'Exit A', x: 0.2, y: 3.7, width: 0.7, height: 1.5 },
        { zoneId: 'e2', type: 'emergency_exit', name: 'Exit B', x: 9.2, y: 3.7, width: 1.2, height: 1.5 },
        { zoneId: 'eclss', type: 'life_support', name: 'ECLSS', x: 1, y: 5.4, width: 3, height: 2 },
        { zoneId: 'util', type: 'utility', name: 'Utility', x: 4.5, y: 5.4, width: 2.5, height: 2 },
        { zoneId: 'iso', type: 'medical', name: 'Isolated Med', x: 13, y: 7, width: 2.5, height: 2 },
      ],
      connections: [],
    };
    const mission = {
      crewSize: 4,
      destination: 'Deep Space',
      habitatShape: 'Rectangular',
      dimensions: { length: 16, width: 10, height: 3.5 },
      engineeringRequirements: { minCorridorWidth: 1.2 },
    };

    const evac = analyzeEvacuation(layout, mission);
    expect(evac.totalExits).toBe(2);
    expect(evac.accessibleExits).toBe(2);
    expect(evac.unreachableZones).toEqual(['Isolated Med']);
    const sleepRoute = evac.routes.find((r) => r.fromZoneId === 's1');
    expect(sleepRoute.reachable).toBe(true);
    expect(sleepRoute.alternativeExits).toBe(1);

    const simBlocked = simulateEvacuationWithDisabledExits(layout, mission, ['e1', 'e2']);
    expect(simBlocked.accessibleExits).toBe(0);
    expect(simBlocked.unreachableZones).toContain('Sleep');
    expect(simBlocked.unreachableZones).toContain('Lab');

    const crew = simulateCrewMovement(layout, mission);
    expect(crew.available).toBe(true);
    expect(crew.paths.length).toBeGreaterThan(0);

    const envSim = simulateEnvironmentAndResources(layout, mission, { failedZoneIds: ['util'] });
    expect(envSim.hasEclss).toBe(true);
    expect(envSim.hasUtility).toBe(true);
    const sleepEnv = envSim.zones.find((z) => z.zoneId === 's1');
    expect(sleepEnv.connectedToEclss).toBe(true);
    expect(sleepEnv.connectedToPower).toBe(false);
    expect(sleepEnv.shieldingCategory).toBe('storm-shelter-priority');
    const isoEnv = envSim.zones.find((z) => z.zoneId === 'iso');
    expect(isoEnv.connectedToEclss).toBe(false);
    expect(isoEnv.relativeThermalLoad).toBeGreaterThan(sleepEnv.relativeThermalLoad);
  });

  it('handles empty layouts cleanly in optimizer & scoring and caps versionHistory snapshots', () => {
    const mission = {
      crewSize: 4,
      missionDuration: 180,
      habitatShape: 'Rectangular',
      dimensions: { length: 16, width: 10, height: 3.5 },
      calculatedMetrics: { floorArea: 160 },
    };

    const emptyVal = runHabitatValidation({ zones: [], connections: [] }, mission);
    const emptyScore = calculateHabitatScore(emptyVal);
    expect(emptyScore.overallScore).toBe(0);

    const emptyOpt = optimizeHabitatLayout({ zones: [], connections: [] }, mission);
    expect(emptyOpt.proposedZones).toEqual([]);
    expect(emptyOpt.changes).toEqual([]);

    const fakeLayout = { version: 1, versionHistory: [], zones: [], connections: [], score: { overall: 50 } };
    for (let i = 0; i < MAX_VERSION_HISTORY + 10; i++) {
      appendLayoutVersionSnapshot(fakeLayout, `Snap ${i}`);
    }
    expect(fakeLayout.versionHistory).toHaveLength(MAX_VERSION_HISTORY);
    expect(fakeLayout.version).toBe(MAX_VERSION_HISTORY + 11);
  });
});
