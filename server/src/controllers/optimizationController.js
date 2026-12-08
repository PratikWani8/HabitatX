import { optimizeHabitatLayout } from '../services/optimization/optimizerService.js';
import { findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import {
  appendLayoutVersionSnapshot,
  applyZonesToLayout,
  validateAndPersistLayout,
} from '../services/layouts/layoutMutationService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function analyzeOptimization(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true }
    );
    const result = optimizeHabitatLayout(layout, mission);
    return sendSuccess(res, result, 'Optimization analysis complete');
  } catch (err) {
    next(err);
  }
}

export async function getOptimizationSuggestions(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true }
    );
    const result = optimizeHabitatLayout(layout, mission);
    return sendSuccess(res, result, 'Optimization suggestions generated (Suggestion Mode)');
  } catch (err) {
    next(err);
  }
}

export async function applyOptimization(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { excludeVersionHistory: false }
    );

    appendLayoutVersionSnapshot(layout, 'Pre-optimization backup');

    const nextZonesRaw = Array.isArray(req.body?.proposedZones)
      ? req.body.proposedZones
      : optimizeHabitatLayout(layout.toObject(), mission.toObject()).proposedZones;

    applyZonesToLayout(layout, nextZonesRaw, mission);

    const { validationOutput, scoreOutput } = await validateAndPersistLayout(
      layout,
      mission,
      req.user._id
    );

    return sendSuccess(
      res,
      {
        layout,
        score: scoreOutput,
        validation: validationOutput,
      },
      'Optimization applied and validated'
    );
  } catch (err) {
    next(err);
  }
}
