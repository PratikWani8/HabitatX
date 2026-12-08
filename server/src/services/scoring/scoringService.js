/**
 * Deterministic Weighted Habitat Scoring Engine.
 * Weights:
 * - Space Efficiency: 20%
 * - Safety and Emergency Access: 25%
 * - Zone Separation: 20%
 * - Crew Accessibility: 15%
 * - Crew Comfort: 10%
 * - Mission Requirements: 10%
 */

const WEIGHTS = {
  spaceEfficiency: 0.20,
  safety: 0.25,
  zoneSeparation: 0.20,
  accessibility: 0.15,
  crewComfort: 0.10,
  missionRequirements: 0.10,
};

function clampScore(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function calculateHabitatScore(validationOutput) {
  const { metrics, issues, evacuationAnalysis } = validationOutput;

  // 1. Space Efficiency (20%)
  let spaceEfficiency = 100;
  const util = metrics.spaceUtilizationPercent || 0;
  if (metrics.zoneCount === 0) {
    spaceEfficiency = 0;
  } else if (util > 100) {
    spaceEfficiency -= Math.min(80, (util - 100) * 2);
  } else if (util < 55) {
    spaceEfficiency -= Math.min(55, (55 - util) * 1.1);
  } else if (util > 92) {
    spaceEfficiency -= 10; // Too cramped, little circulation margin
  }
  const spaceIssues = issues.filter((i) => i.category === 'Space Utilization' || i.category === 'Habitat Boundary');
  for (const i of spaceIssues) {
    spaceEfficiency -= i.severity === 'critical' ? 25 : 10;
  }

  // 2. Safety & Emergency Access (25%)
  let safety = 100;
  if (metrics.zoneCount === 0) {
    safety = 0;
  } else {
    if (evacuationAnalysis.totalExits === 0) safety -= 55;
    safety -= evacuationAnalysis.blockedExits * 30;
    safety -= evacuationAnalysis.unreachableZones.length * 22;
    const overlapIssues = issues.filter((i) => i.category === 'Zone Overlap');
    safety -= overlapIssues.length * 20;
  }

  // 3. Zone Separation (20%)
  let zoneSeparation = 100;
  if (metrics.zoneCount === 0) {
    zoneSeparation = 0;
  } else {
    const sepIssues = issues.filter(
      (i) => i.category === 'Noise Conflict' || i.category === 'Zone Adjacency'
    );
    for (const i of sepIssues) {
      zoneSeparation -= i.severity === 'critical' ? 25 : i.severity === 'warning' ? 15 : 4;
    }
  }

  // 4. Crew Accessibility (15%)
  let accessibility = 100;
  if (metrics.zoneCount === 0) {
    accessibility = 0;
  } else {
    const accIssues = issues.filter((i) => i.category === 'Corridor Accessibility');
    accessibility -= accIssues.length * 18;
    accessibility -= evacuationAnalysis.unreachableZones.length * 18;
    accessibility -= evacuationAnalysis.bottlenecks.length * 10;
  }

  // 5. Crew Comfort (10%)
  let crewComfort = 100;
  if (metrics.zoneCount === 0) {
    crewComfort = 0;
  } else {
    const personalIssues = issues.filter((i) => i.category === 'Personal Living Space');
    crewComfort -= personalIssues.length * 25;
    const noiseCount = issues.filter((i) => i.category === 'Noise Conflict').length;
    crewComfort -= noiseCount * 15;
  }

  // 6. Mission Requirements (10%)
  let missionRequirements = 100;
  if (metrics.zoneCount === 0) {
    missionRequirements = 0;
  } else {
    const reqIssues = issues.filter((i) => i.category === 'Mission Requirements');
    for (const i of reqIssues) {
      missionRequirements -= i.severity === 'critical' ? 30 : i.severity === 'warning' ? 18 : 8;
    }
  }

  const categoryScores = {
    spaceEfficiency: clampScore(spaceEfficiency),
    safety: clampScore(safety),
    zoneSeparation: clampScore(zoneSeparation),
    accessibility: clampScore(accessibility),
    crewComfort: clampScore(crewComfort),
    missionRequirements: clampScore(missionRequirements),
  };

  const overallScore = clampScore(
    categoryScores.spaceEfficiency * WEIGHTS.spaceEfficiency +
      categoryScores.safety * WEIGHTS.safety +
      categoryScores.zoneSeparation * WEIGHTS.zoneSeparation +
      categoryScores.accessibility * WEIGHTS.accessibility +
      categoryScores.crewComfort * WEIGHTS.crewComfort +
      categoryScores.missionRequirements * WEIGHTS.missionRequirements
  );

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  return {
    overallScore,
    categoryScores,
    weights: WEIGHTS,
    criticalCount,
    warningCount,
    infoCount,
    hasCriticalSafetyViolations: criticalCount > 0,
  };
}
