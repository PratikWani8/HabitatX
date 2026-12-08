import { Comparison } from '../models/Comparison.js';
import { HabitatLayout } from '../models/HabitatLayout.js';
import { assertOwnership } from '../utils/resourceAccess.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

function buildComparisonMatrix(layouts) {
  const rows = layouts.map((l) => {
    const totalArea = l.totalArea || 1;
    const occupiedArea = l.occupiedArea || 0;
    const utilization = Number(Math.min(100, (occupiedArea / totalArea) * 100).toFixed(1));
    return {
      layoutId: l._id,
      layoutName: l.layoutName,
      missionName: l.missionId?.missionName || 'Custom',
      destination: l.missionId?.destination || 'Custom',
      crewSize: l.missionId?.crewSize || 0,
      missionDuration: l.missionId?.missionDuration || 0,
      totalVolume: l.totalVolume || 0,
      totalArea: l.totalArea || 0,
      occupiedArea,
      spaceUtilization: utilization,
      overallScore: l.score?.overall || 0,
      safetyScore: l.score?.safety || 0,
      zoneSeparationScore: l.score?.zoneSeparation || 0,
      accessibilityScore: l.score?.accessibility || 0,
      spaceEfficiencyScore: l.score?.spaceEfficiency || 0,
      crewComfortScore: l.score?.crewComfort || 0,
      missionRequirementsScore: l.score?.missionRequirements || 0,
      criticalIssues: l.validationSummary?.criticalCount || 0,
      warnings: l.validationSummary?.warningCount || 0,
      emergencyExits: (l.zones || []).filter((z) => z.type === 'emergency_exit').length,
    };
  });

  const bestByCategory = {};
  const metricKeys = [
    'overallScore',
    'safetyScore',
    'zoneSeparationScore',
    'accessibilityScore',
    'spaceEfficiencyScore',
  ];
  for (const key of metricKeys) {
    let best = null;
    for (const row of rows) {
      if (!best || row[key] > best[key]) {
        best = row;
      }
    }
    if (best) {
      bestByCategory[key] = {
        layoutId: best.layoutId,
        layoutName: best.layoutName,
        value: best[key],
      };
    }
  }

  return { rows, bestByCategory };
}

export async function createComparison(req, res, next) {
  try {
    const { comparisonName, layoutIds, notes } = req.body;
    const uniqueIds = [...new Set(layoutIds)];
    const layouts = await HabitatLayout.find({
      _id: { $in: uniqueIds },
      userId: req.user._id,
    })
      .select('-versionHistory')
      .populate('missionId', 'missionName destination crewSize missionDuration')
      .lean();

    if (layouts.length !== uniqueIds.length) {
      return next(new AppError('One or more selected layouts do not exist or access is denied.', 403));
    }

    const comparison = await Comparison.create({
      userId: req.user._id,
      comparisonName,
      layoutIds: uniqueIds,
      notes: notes || '',
    });

    const matrix = buildComparisonMatrix(layouts);
    return sendSuccess(res, { comparison, ...matrix }, 'Comparison saved', 201);
  } catch (err) {
    next(err);
  }
}

export async function getComparisons(req, res, next) {
  try {
    const list = await Comparison.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('layoutIds', 'layoutName score')
      .lean();
    return sendSuccess(res, list, 'Comparisons retrieved');
  } catch (err) {
    next(err);
  }
}

export async function getComparisonById(req, res, next) {
  try {
    const comparison = assertOwnership(
      await Comparison.findById(req.params.id).lean(),
      req.user._id,
      'Comparison not found'
    );

    const layouts = await HabitatLayout.find({
      _id: { $in: comparison.layoutIds },
      userId: req.user._id,
    })
      .select('-versionHistory')
      .populate('missionId', 'missionName destination crewSize missionDuration')
      .lean();

    const matrix = buildComparisonMatrix(layouts);
    return sendSuccess(res, { comparison, ...matrix }, 'Comparison details retrieved');
  } catch (err) {
    next(err);
  }
}

export async function deleteComparison(req, res, next) {
  try {
    const comparison = assertOwnership(
      await Comparison.findById(req.params.id),
      req.user._id,
      'Comparison not found'
    );

    await Comparison.deleteOne({ _id: comparison._id });
    return sendSuccess(res, null, 'Comparison deleted');
  } catch (err) {
    next(err);
  }
}
