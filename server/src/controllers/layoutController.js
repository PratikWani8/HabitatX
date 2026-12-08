import mongoose from 'mongoose';
import { HabitatLayout } from '../models/HabitatLayout.js';
import { Mission } from '../models/Mission.js';
import { Validation } from '../models/Validation.js';
import { Report } from '../models/Report.js';
import { Comparison } from '../models/Comparison.js';
import { computeLayoutMetrics, getHabitatBounds } from '../utils/geometry.js';
import { runWithOptionalTransaction } from '../utils/dbTransaction.js';
import { findOwnedLayout, findOwnedMission } from '../utils/resourceAccess.js';
import {
  appendLayoutVersionSnapshot,
  applyZonesToLayout,
  enrichZones,
} from '../services/layouts/layoutMutationService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function createLayout(req, res, next) {
  try {
    const { missionId, layoutName, zones, connections, layoutSettings } = req.body;
    if (!mongoose.isValidObjectId(missionId)) {
      return next(new AppError('Invalid identifier for missionId', 400));
    }
    const mission = await findOwnedMission(missionId, req.user._id, { lean: true });

    const bounds = getHabitatBounds(mission);
    const enriched = enrichZones(zones, bounds.ceilingHeight);
    const metrics = computeLayoutMetrics(enriched, mission);

    const layout = await HabitatLayout.create({
      userId: req.user._id,
      missionId: mission._id,
      layoutName,
      zones: enriched,
      corridors: enriched.filter((z) => z.type === 'corridor'),
      exits: enriched.filter((z) => z.type === 'emergency_exit'),
      connections: connections || [],
      layoutSettings: layoutSettings || {},
      ...metrics,
      version: 1,
    });

    return sendSuccess(res, layout, 'Habitat layout created', 201);
  } catch (err) {
    next(err);
  }
}

export async function getLayouts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const filter = { userId: req.user._id };
    if (req.query.missionId) {
      if (!mongoose.isValidObjectId(req.query.missionId)) {
        return next(new AppError('Invalid identifier for missionId', 400));
      }
      filter.missionId = req.query.missionId;
    }

    const [layouts, total] = await Promise.all([
      HabitatLayout.find(filter)
        .select('-versionHistory')
        .populate(
          'missionId',
          'missionName destination crewSize missionDuration habitatShape dimensions calculatedMetrics engineeringRequirements resourceAssumptions'
        )
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      HabitatLayout.countDocuments(filter),
    ]);

    return sendSuccess(res, layouts, 'Layouts retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
}

export async function getLayoutById(req, res, next) {
  try {
    const layout = await findOwnedLayout(req.params.id, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
      populateMission: true,
    });
    return sendSuccess(res, layout, 'Layout retrieved');
  } catch (err) {
    next(err);
  }
}

export async function updateLayout(req, res, next) {
  try {
    const layout = await findOwnedLayout(req.params.id, req.user._id, {
      excludeVersionHistory: true,
    });
    const mission = await Mission.findById(layout.missionId).lean();

    if (req.body.layoutName !== undefined) {
      layout.layoutName = req.body.layoutName;
    }
    if (req.body.zones !== undefined) {
      applyZonesToLayout(layout, req.body.zones, mission);
    }
    if (req.body.connections !== undefined) {
      layout.connections = req.body.connections;
    }
    if (req.body.layoutSettings !== undefined) {
      layout.layoutSettings = {
        ...layout.layoutSettings?.toObject?.(),
        ...layout.layoutSettings,
        ...req.body.layoutSettings,
      };
    }

    await layout.save();
    const populated = await HabitatLayout.findById(layout._id)
      .select('-versionHistory')
      .populate('missionId')
      .lean();
    return sendSuccess(res, populated, 'Layout saved');
  } catch (err) {
    next(err);
  }
}

export async function deleteLayout(req, res, next) {
  try {
    const layout = await findOwnedLayout(req.params.id, req.user._id, {
      excludeVersionHistory: true,
    });

    await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      await Promise.all([
        Validation.deleteMany({ layoutId: layout._id, userId: req.user._id }, opts),
        Report.deleteMany({ layoutId: layout._id, userId: req.user._id }, opts),
        Comparison.updateMany(
          { userId: req.user._id },
          { $pull: { layoutIds: layout._id } },
          opts
        ),
        HabitatLayout.deleteOne({ _id: layout._id }, opts),
      ]);
    });

    return sendSuccess(res, null, 'Layout deleted');
  } catch (err) {
    next(err);
  }
}

export async function duplicateLayout(req, res, next) {
  try {
    const source = await findOwnedLayout(req.params.id, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
    });

    const copy = await HabitatLayout.create({
      userId: req.user._id,
      missionId: source.missionId,
      layoutName: `${source.layoutName} (Copy)`,
      zones: source.zones || [],
      corridors: source.corridors || [],
      exits: source.exits || [],
      connections: source.connections || [],
      layoutSettings: source.layoutSettings || {},
      totalArea: source.totalArea,
      occupiedArea: source.occupiedArea,
      unusedArea: source.unusedArea,
      totalVolume: source.totalVolume,
      score: source.score,
      validationSummary: source.validationSummary,
      version: 1,
    });

    return sendSuccess(res, copy, 'Layout duplicated', 201);
  } catch (err) {
    next(err);
  }
}

export async function createLayoutVersion(req, res, next) {
  try {
    const layout = await findOwnedLayout(req.params.id, req.user._id, {
      excludeVersionHistory: false,
    });
    appendLayoutVersionSnapshot(layout, req.body?.note);
    await layout.save();
    return sendSuccess(res, layout, `Saved version v${layout.version}`, 201);
  } catch (err) {
    next(err);
  }
}
