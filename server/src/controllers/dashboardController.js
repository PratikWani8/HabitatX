import mongoose from 'mongoose';
import { Mission } from '../models/Mission.js';
import { HabitatLayout } from '../models/HabitatLayout.js';
import { Validation } from '../models/Validation.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getDashboardOverview(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    const [layoutAgg, missionAgg] = await Promise.all([
      HabitatLayout.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalDesigns: { $sum: 1 },
            scoredSum: {
              $sum: {
                $cond: [{ $gt: ['$score.overall', 0] }, '$score.overall', 0],
              },
            },
            scoredCount: {
              $sum: {
                $cond: [{ $gt: ['$score.overall', 0] }, 1, 0],
              },
            },
            designsRequiringAttention: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $gt: ['$validationSummary.criticalCount', 0] },
                      {
                        $and: [
                          { $gt: ['$score.overall', 0] },
                          { $lt: ['$score.overall', 70] },
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Mission.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            activeMissions: {
              $sum: {
                $cond: [{ $ne: ['$status', 'Archived'] }, 1, 0],
              },
            },
            totalCrewCapacity: {
              $sum: { $ifNull: ['$crewCapacity', { $ifNull: ['$crewSize', 0] }] },
            },
          },
        },
      ]),
    ]);

    const lStats = layoutAgg[0] || {};
    const mStats = missionAgg[0] || {};
    const scoredCount = lStats.scoredCount || 0;

    return sendSuccess(res, {
      totalDesigns: lStats.totalDesigns || 0,
      activeMissions: mStats.activeMissions || 0,
      averageScore: scoredCount > 0 ? Math.round(lStats.scoredSum / scoredCount) : 0,
      totalCrewCapacity: mStats.totalCrewCapacity || 0,
      designsRequiringAttention: lStats.designsRequiringAttention || 0,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardAnalytics(req, res, next) {
  try {
    const userId = req.user._id;
    const [layouts, missions, recentValidations] = await Promise.all([
      HabitatLayout.find({ userId })
        .select('layoutName missionId version score totalArea occupiedArea updatedAt zones.type zones.area zones.width zones.height')
        .populate('missionId', 'missionName destination crewSize missionDuration')
        .sort({ updatedAt: -1 })
        .lean(),
      Mission.find({ userId })
        .select('missionName missionDuration crewSize destination')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Validation.find({ userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('layoutId issues.issueId issues.severity issues.category issues.description createdAt')
        .populate('layoutId', 'layoutName')
        .lean(),
    ]);

    const buckets = [
      { range: '0-49', count: 0 },
      { range: '50-69', count: 0 },
      { range: '70-84', count: 0 },
      { range: '85-100', count: 0 },
    ];
    const zoneAreaMap = {};

    for (const layout of layouts) {
      const s = layout.score?.overall || 0;
      if (s < 50) buckets[0].count += 1;
      else if (s < 70) buckets[1].count += 1;
      else if (s < 85) buckets[2].count += 1;
      else buckets[3].count += 1;

      for (const z of layout.zones || []) {
        const area = z.area || z.width * z.height;
        zoneAreaMap[z.type] = (zoneAreaMap[z.type] || 0) + area;
      }
    }

    const spaceUtilization = layouts.slice(0, 8).map((l) => {
      const total = l.totalArea || 1;
      const occupied = l.occupiedArea || 0;
      return {
        name: l.layoutName.length > 16 ? `${l.layoutName.slice(0, 14)}..` : l.layoutName,
        utilization: Math.min(100, Math.round((occupied / total) * 100)),
        occupiedArea: Number(occupied.toFixed(1)),
        totalArea: Number(total.toFixed(1)),
      };
    });

    const missionDurations = missions.map((m) => ({
      name: m.missionName.length > 16 ? `${m.missionName.slice(0, 14)}..` : m.missionName,
      durationDays: m.missionDuration,
      crewSize: m.crewSize,
      destination: m.destination,
    }));

    const zoneAllocation = Object.entries(zoneAreaMap).map(([type, area]) => ({
      type,
      area: Number(area.toFixed(1)),
    }));

    const recentActivity = layouts.slice(0, 6).map((l) => ({
      layoutId: l._id,
      layoutName: l.layoutName,
      missionName: l.missionId?.missionName || 'Unassigned Mission',
      version: l.version || 1,
      score: l.score?.overall || 0,
      updatedAt: l.updatedAt,
    }));

    const recentAlerts = [];
    for (const val of recentValidations) {
      for (const issue of val.issues || []) {
        if (issue.severity === 'critical' || issue.severity === 'warning') {
          recentAlerts.push({
            id: `${val._id}-${issue.issueId}`,
            layoutId: val.layoutId?._id || val.layoutId,
            layoutName: val.layoutId?.layoutName || 'Habitat Layout',
            severity: issue.severity,
            category: issue.category,
            description: issue.description,
            createdAt: val.createdAt,
          });
        }
        if (recentAlerts.length >= 8) break;
      }
      if (recentAlerts.length >= 8) break;
    }

    return sendSuccess(res, {
      scoreDistribution: buckets,
      spaceUtilization,
      missionDurations,
      zoneAllocation,
      recentActivity,
      recentAlerts,
    });
  } catch (err) {
    next(err);
  }
}

export async function getRecentProjects(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [layouts, total] = await Promise.all([
      HabitatLayout.find({ userId: req.user._id })
        .select('layoutName missionId score validationSummary zones.zoneId updatedAt')
        .populate('missionId', 'missionName destination crewSize missionDuration habitatShape dimensions')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      HabitatLayout.countDocuments({ userId: req.user._id }),
    ]);

    const projects = layouts.map((l) => ({
      id: l._id,
      layoutName: l.layoutName,
      missionId: l.missionId?._id || null,
      missionName: l.missionId?.missionName || 'Custom Mission',
      missionType: l.missionId?.destination || 'Custom',
      crewSize: l.missionId?.crewSize || 0,
      missionDuration: l.missionId?.missionDuration || 0,
      habitatShape: l.missionId?.habitatShape || 'Rectangular',
      dimensions: l.missionId?.dimensions || null,
      score: l.score?.overall || 0,
      criticalCount: l.validationSummary?.criticalCount || 0,
      warningCount: l.validationSummary?.warningCount || 0,
      zoneCount: (l.zones || []).length,
      updatedAt: l.updatedAt,
    }));

    return sendSuccess(res, projects, 'Recent projects retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
}
