import { Report } from '../models/Report.js';
import {
  buildReportSnapshot,
  generateValidationCSV,
  streamReportPDF,
} from '../services/reports/reportService.js';
import { assertOwnership, findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function generateReport(req, res, next) {
  try {
    const { layoutId, reportType, layoutImageBase64 } = req.body;
    const { layout, mission } = await findOwnedLayoutAndMission(layoutId, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
    });

    const snapshot = buildReportSnapshot(layout, mission, req.user, reportType, layoutImageBase64);

    const report = await Report.create({
      userId: req.user._id,
      missionId: mission._id,
      layoutId: layout._id,
      reportType,
      reportMetadata: {
        title: snapshot.title,
        generatedBy: snapshot.generatedBy,
        overallScore: snapshot.score.overallScore,
        snapshot,
      },
    });

    return sendSuccess(res, report, 'Mission report generated', 201);
  } catch (err) {
    next(err);
  }
}

export async function getReports(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      Report.find({ userId: req.user._id })
        .select('-reportMetadata.snapshot.layoutImageBase64')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Report.countDocuments({ userId: req.user._id }),
    ]);

    return sendSuccess(res, reports, 'Reports retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
}

export async function getReportById(req, res, next) {
  try {
    const report = assertOwnership(
      await Report.findById(req.params.id).lean(),
      req.user._id,
      'Report not found'
    );
    return sendSuccess(res, report, 'Report retrieved');
  } catch (err) {
    next(err);
  }
}

export async function downloadReport(req, res, next) {
  try {
    const report = assertOwnership(
      await Report.findById(req.params.id).lean(),
      req.user._id,
      'Report not found'
    );

    const format = (req.query.format || 'pdf').toLowerCase();
    const snapshot = report.reportMetadata?.snapshot;
    if (!snapshot) return next(new AppError('Report snapshot unavailable', 400));

    const safeName = (report.reportMetadata.title || 'habitatx-report')
      .replace(/[^a-z0-9-_]+/gi, '_')
      .toLowerCase();

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.json"`);
      return res.send(JSON.stringify(snapshot, null, 2));
    }

    if (format === 'csv') {
      const csv = generateValidationCSV(snapshot);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.csv"`);
      return res.send(csv);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.pdf"`);
    streamReportPDF(snapshot, res);
  } catch (err) {
    next(err);
  }
}
