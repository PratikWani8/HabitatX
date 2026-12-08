import { simulateEvacuationWithDisabledExits } from '../services/evacuation/evacuationService.js';
import {
  simulateCrewMovement,
  simulateEnvironmentAndResources,
} from '../services/simulation/simulationService.js';
import { findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function runCrewMovementSimulation(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const result = simulateCrewMovement(layout, mission);
    return sendSuccess(res, result, 'Crew movement simulation complete');
  } catch (err) {
    next(err);
  }
}

export async function runEvacuationSimulation(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const analysis = simulateEvacuationWithDisabledExits(
      layout,
      mission,
      req.body?.disabledExitIds || []
    );
    return sendSuccess(res, analysis, 'Evacuation simulation complete');
  } catch (err) {
    next(err);
  }
}

export async function runEnvironmentSimulation(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const result = simulateEnvironmentAndResources(layout, mission, {
      failedZoneIds: req.body?.failedZoneIds || [],
    });
    return sendSuccess(res, result, 'Environmental & resource topology simulation complete');
  } catch (err) {
    next(err);
  }
}
