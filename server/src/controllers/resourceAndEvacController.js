import { calculateMissionResources } from '../services/resources/resourceService.js';
import { simulateEvacuationWithDisabledExits } from '../services/evacuation/evacuationService.js';
import { findOwnedLayoutAndMission, findOwnedMission } from '../utils/resourceAccess.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function calculateResources(req, res, next) {
  try {
    const result = calculateMissionResources(req.body);
    return sendSuccess(res, result, 'Resource requirements calculated');
  } catch (err) {
    next(err);
  }
}

export async function getResourcesForMission(req, res, next) {
  try {
    const mission = await findOwnedMission(req.params.missionId, req.user._id, { lean: true });

    const result = calculateMissionResources({
      crewSize: mission.crewSize,
      missionDuration: mission.missionDuration,
      ...(mission.resourceAssumptions || {}),
    });
    return sendSuccess(res, result, 'Mission resource plan retrieved');
  } catch (err) {
    next(err);
  }
}

export async function simulateEvacuationScenario(req, res, next) {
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

    return sendSuccess(
      res,
      {
        totalExits: analysis.totalExits,
        accessibleExits: analysis.accessibleExits,
        blockedExits: analysis.blockedExits,
        blockedReasons: analysis.blockedReasons,
        unreachableZones: analysis.unreachableZones,
        occupiedZoneCount: analysis.occupiedZoneCount,
        routes: analysis.routes,
        bottlenecks: analysis.bottlenecks,
        note: 'Graph connectivity and geometric path distances in metres; real human egress time requires an explicit movement/flow model.',
      },
      'Evacuation simulation complete'
    );
  } catch (err) {
    next(err);
  }
}
