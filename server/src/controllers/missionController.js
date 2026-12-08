import { Mission } from '../models/Mission.js';
import { HabitatLayout } from '../models/HabitatLayout.js';
import { Validation } from '../models/Validation.js';
import { Report } from '../models/Report.js';
import { Comparison } from '../models/Comparison.js';
import { ZONE_DEFAULTS } from '../constants/zones.js';
import { calculateHabitatMetrics, computeLayoutMetrics, getHabitatBounds } from '../utils/geometry.js';
import { runWithOptionalTransaction } from '../utils/dbTransaction.js';
import { findOwnedMission } from '../utils/resourceAccess.js';
import { sendSuccess } from '../utils/apiResponse.js';

function buildStarterZones(mission) {
  const bounds = getHabitatBounds(mission);
  const w = bounds.width;
  const h = bounds.height;
  const cx = bounds.shape === 'Cylindrical' || bounds.shape === 'Circular' ? bounds.radius : w / 2;
  const cy = bounds.shape === 'Cylindrical' || bounds.shape === 'Circular' ? bounds.radius : h / 2;
  const ceiling = bounds.ceilingHeight || 3.5;

  const startX = Math.max(0.5, cx - Math.min(w, 12) * 0.35);
  const startY = Math.max(0.5, cy - Math.min(h, 8) * 0.3);

  const corridorWidth = Math.min(6.5, Math.max(4.0, w * 0.45));
  const raw = [
    {
      zoneId: 'zone_sleep_1',
      type: 'sleeping',
      name: 'Crew Quarters A',
      x: Number(startX.toFixed(2)),
      y: Number(startY.toFixed(2)),
      width: ZONE_DEFAULTS.sleeping.width,
      height: ZONE_DEFAULTS.sleeping.height,
      rotation: 0,
      capacity: Math.max(2, Math.ceil(mission.crewSize / 2)),
      noiseLevel: ZONE_DEFAULTS.sleeping.noiseLevel,
      priority: ZONE_DEFAULTS.sleeping.priority,
      color: ZONE_DEFAULTS.sleeping.color,
      customProperties: { isOccupied: true, acousticIsolation: 8, notes: 'Primary sleep module' },
    },
    {
      zoneId: 'zone_corridor_1',
      type: 'corridor',
      name: 'Central Spine Corridor',
      x: Number(startX.toFixed(2)),
      y: Number((startY + 2.6).toFixed(2)),
      width: corridorWidth,
      height: ZONE_DEFAULTS.corridor.height,
      rotation: 0,
      capacity: ZONE_DEFAULTS.corridor.capacity,
      noiseLevel: ZONE_DEFAULTS.corridor.noiseLevel,
      priority: ZONE_DEFAULTS.corridor.priority,
      color: ZONE_DEFAULTS.corridor.color,
      customProperties: { isOccupied: false, notes: 'Main crew translation corridor' },
    },
    {
      zoneId: 'zone_work_1',
      type: 'work',
      name: 'Command & Science Lab',
      x: Number((startX + 3.2).toFixed(2)),
      y: Number(startY.toFixed(2)),
      width: 3.5,
      height: 2.5,
      rotation: 0,
      capacity: ZONE_DEFAULTS.work.capacity,
      noiseLevel: 55,
      priority: ZONE_DEFAULTS.work.priority,
      color: ZONE_DEFAULTS.work.color,
      customProperties: { isOccupied: true, notes: 'Avionics & payload racks' },
    },
    {
      zoneId: 'zone_exit_1',
      type: 'emergency_exit',
      name: 'Primary Egress Hatch',
      x: Number((startX + corridorWidth + 0.1).toFixed(2)),
      y: Number((startY + 2.6).toFixed(2)),
      width: 1.4,
      height: 1.4,
      rotation: 0,
      capacity: ZONE_DEFAULTS.emergency_exit.capacity,
      noiseLevel: ZONE_DEFAULTS.emergency_exit.noiseLevel,
      priority: ZONE_DEFAULTS.emergency_exit.priority,
      color: ZONE_DEFAULTS.emergency_exit.color,
      customProperties: { isOccupied: false, notes: 'Primary EVA / Evacuation port' },
    },
  ];

  return raw.map((z) => ({
    ...z,
    floor: 1,
    area: Number((z.width * z.height).toFixed(2)),
    volume: Number((z.width * z.height * ceiling).toFixed(2)),
  }));
}

export async function createMission(req, res, next) {
  try {
    const body = req.body;
    const usableFactor = body.engineeringRequirements?.usableVolumeFactor ?? 0.85;
    const calculatedMetrics = calculateHabitatMetrics(
      body.habitatShape,
      body.dimensions,
      usableFactor
    );

    const result = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const [mission] = await Mission.create(
        [
          {
            userId: req.user._id,
            missionName: body.missionName,
            description: body.description || '',
            destination: body.destination,
            crewSize: body.crewSize,
            crewCapacity: body.crewCapacity || body.crewSize,
            crewRoles: body.crewRoles?.length
              ? body.crewRoles
              : ['Commander', 'Flight Engineer', 'Medical Officer', 'Science Specialist'],
            missionDuration: body.missionDuration,
            habitatShape: body.habitatShape,
            dimensions: body.dimensions,
            calculatedMetrics,
            engineeringRequirements: body.engineeringRequirements || {},
            resourceAssumptions: body.resourceAssumptions || {},
          },
        ],
        opts
      );

      let layout = null;
      if (body.createInitialLayout !== false) {
        const starterZones = body.seedStarterZones ? buildStarterZones(mission) : [];
        const metrics = computeLayoutMetrics(starterZones, mission);
        const [createdLayout] = await HabitatLayout.create(
          [
            {
              userId: req.user._id,
              missionId: mission._id,
              layoutName: body.initialLayoutName || `${mission.missionName} — Baseline Layout`,
              zones: starterZones,
              corridors: starterZones.filter((z) => z.type === 'corridor'),
              exits: starterZones.filter((z) => z.type === 'emergency_exit'),
              connections: [],
              layoutSettings: {
                scalePxPerMeter: req.user.preferences?.defaultScalePxPerMeter || 50,
                gridSizeMeters: 0.5,
                snapToGrid: true,
                showGrid: true,
                showConnections: true,
                showMeasurements: true,
              },
              ...metrics,
              version: 1,
            },
          ],
          opts
        );
        layout = createdLayout;
      }

      return { mission, layout };
    });

    return sendSuccess(res, result, 'Mission configured successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function getMissions(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [missions, total] = await Promise.all([
      Mission.find({ userId: req.user._id })
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Mission.countDocuments({ userId: req.user._id }),
    ]);

    return sendSuccess(res, missions, 'Missions retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMissionById(req, res, next) {
  try {
    const mission = await findOwnedMission(req.params.id, req.user._id, { lean: true });
    return sendSuccess(res, mission, 'Mission retrieved');
  } catch (err) {
    next(err);
  }
}

export async function updateMission(req, res, next) {
  try {
    const mission = await findOwnedMission(req.params.id, req.user._id);

    const updates = { ...req.body };
    const nextShape = updates.habitatShape || mission.habitatShape;
    const nextDims = updates.dimensions
      ? { ...mission.dimensions.toObject(), ...updates.dimensions }
      : mission.dimensions;
    const nextReqs = updates.engineeringRequirements
      ? { ...mission.engineeringRequirements.toObject(), ...updates.engineeringRequirements }
      : mission.engineeringRequirements;
    const nextRes = updates.resourceAssumptions
      ? { ...mission.resourceAssumptions.toObject(), ...updates.resourceAssumptions }
      : mission.resourceAssumptions;

    mission.set({
      ...updates,
      dimensions: nextDims,
      engineeringRequirements: nextReqs,
      resourceAssumptions: nextRes,
      calculatedMetrics: calculateHabitatMetrics(
        nextShape,
        nextDims,
        nextReqs.usableVolumeFactor ?? 0.85
      ),
    });

    await mission.save();
    return sendSuccess(res, mission, 'Mission updated');
  } catch (err) {
    next(err);
  }
}

export async function deleteMission(req, res, next) {
  try {
    const mission = await findOwnedMission(req.params.id, req.user._id);
    const linkedLayouts = await HabitatLayout.find({
      missionId: mission._id,
      userId: req.user._id,
    })
      .select('_id')
      .lean();
    const layoutIds = linkedLayouts.map((l) => l._id);

    await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      await Promise.all([
        Validation.deleteMany({ missionId: mission._id, userId: req.user._id }, opts),
        Report.deleteMany({ missionId: mission._id, userId: req.user._id }, opts),
        ...(layoutIds.length > 0
          ? [Comparison.updateMany({ userId: req.user._id }, { $pull: { layoutIds: { $in: layoutIds } } }, opts)]
          : []),
        HabitatLayout.deleteMany({ missionId: mission._id, userId: req.user._id }, opts),
        Mission.deleteOne({ _id: mission._id }, opts),
      ]);
    });

    return sendSuccess(res, null, 'Mission and linked layouts deleted');
  } catch (err) {
    next(err);
  }
}
