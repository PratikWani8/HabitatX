import { build3DSceneData } from '../services/visualization/visualizationService.js';
import { runHabitatValidation } from '../services/validation/validationService.js';
import {
  buildStructurePayload,
  simulateCrewMovement,
  simulateEnvironmentAndResources,
} from '../services/simulation/simulationService.js';
import { getHabitatBounds } from '../utils/geometry.js';
import { findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function get3DVisualization(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const scene = build3DSceneData(layout, mission);
    return sendSuccess(res, scene, '3D scene geometry generated');
  } catch (err) {
    next(err);
  }
}

export async function get3DStructure(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const structure = buildStructurePayload(layout, mission);
    return sendSuccess(res, structure, '3D structural geometry retrieved');
  } catch (err) {
    next(err);
  }
}

export async function get3DLayers(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const validation = runHabitatValidation(layout, mission);
    const crewMovement = simulateCrewMovement(layout, mission);
    const environment = simulateEnvironmentAndResources(layout, mission);
    return sendSuccess(
      res,
      {
        validation,
        crewMovement,
        environment,
      },
      '3D engineering layers retrieved'
    );
  } catch (err) {
    next(err);
  }
}

export async function get3DMeasurements(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { lean: true, excludeVersionHistory: true, requireMission: false }
    );
    const bounds = getHabitatBounds(mission);
    const minCorridorWidth = mission?.engineeringRequirements?.minCorridorWidth ?? 1.2;

    const zones = (layout.zones || []).map((z) => ({
      zoneId: z.zoneId,
      name: z.name,
      type: z.type,
      widthMeters: z.width,
      depthMeters: z.height,
      heightMeters: bounds.ceilingHeight,
      areaM2: Number((z.width * z.height).toFixed(2)),
      volumeM3: Number((z.width * z.height * bounds.ceilingHeight).toFixed(2)),
      corridorWidthOk: z.type !== 'corridor' || Math.min(z.width, z.height) >= minCorridorWidth,
    }));

    return sendSuccess(
      res,
      {
        hull: bounds,
        minCorridorWidth,
        totalFloorAreaM2: layout.totalArea,
        occupiedAreaM2: layout.occupiedArea,
        totalVolumeM3: layout.totalVolume,
        zones,
      },
      '3D engineering measurements retrieved'
    );
  } catch (err) {
    next(err);
  }
}
