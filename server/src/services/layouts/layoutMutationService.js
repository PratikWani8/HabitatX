import { Validation } from '../../models/Validation.js';
import { computeLayoutMetrics, getHabitatBounds } from '../../utils/geometry.js';
import { runHabitatValidation } from '../validation/validationService.js';
import { calculateHabitatScore } from '../scoring/scoringService.js';

export const MAX_VERSION_HISTORY = 30;

export function enrichZones(zones = [], ceilingHeight = 3.5) {
  return zones.map((z) => {
    const area = Number((Number(z.width) * Number(z.height)).toFixed(2));
    const volume = Number((area * ceilingHeight).toFixed(2));
    return {
      ...z,
      area,
      volume,
    };
  });
}

export function applyZonesToLayout(layout, rawZones, mission) {
  const bounds = getHabitatBounds(mission);
  const enriched = enrichZones(rawZones, bounds.ceilingHeight);
  const metrics = computeLayoutMetrics(enriched, mission);

  layout.zones = enriched;
  layout.corridors = enriched.filter((z) => z.type === 'corridor');
  layout.exits = enriched.filter((z) => z.type === 'emergency_exit');
  layout.totalArea = metrics.totalArea;
  layout.occupiedArea = metrics.occupiedArea;
  layout.unusedArea = metrics.unusedArea;
  layout.totalVolume = metrics.totalVolume;

  return enriched;
}

export function appendLayoutVersionSnapshot(layout, note) {
  const currentVersion = layout.version || 1;
  layout.versionHistory.push({
    version: currentVersion,
    savedAt: new Date(),
    note: note || `Snapshot v${currentVersion}`,
    zones: layout.zones,
    connections: layout.connections,
    score: layout.score?.overall || 0,
  });

  if (layout.versionHistory.length > MAX_VERSION_HISTORY) {
    layout.versionHistory = layout.versionHistory.slice(-MAX_VERSION_HISTORY);
  }

  layout.version = currentVersion + 1;
}

export async function validateAndPersistLayout(
  layout,
  mission,
  userId,
  customRules = {},
  { createValidationRecord = true } = {}
) {
  const validationOutput = runHabitatValidation(layout, mission, customRules);
  const scoreOutput = calculateHabitatScore(validationOutput);

  layout.score = {
    overall: scoreOutput.overallScore,
    ...scoreOutput.categoryScores,
  };
  layout.validationSummary = {
    criticalCount: scoreOutput.criticalCount,
    warningCount: scoreOutput.warningCount,
    infoCount: scoreOutput.infoCount,
    passedCount: validationOutput.passedChecks.length,
    lastValidatedAt: new Date(),
  };

  await layout.save();

  let validationDoc = null;
  if (createValidationRecord) {
    validationDoc = await Validation.create({
      layoutId: layout._id,
      missionId: mission._id,
      userId,
      overallScore: scoreOutput.overallScore,
      categoryScores: scoreOutput.categoryScores,
      metrics: validationOutput.metrics,
      issues: validationOutput.issues,
      passedChecks: validationOutput.passedChecks,
      evacuationAnalysis: validationOutput.evacuationAnalysis,
    });
  }

  return { validationOutput, scoreOutput, validationDoc };
}
