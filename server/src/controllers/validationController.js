import { Validation } from '../models/Validation.js';
import { findOwnedLayout, findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import { validateAndPersistLayout } from '../services/layouts/layoutMutationService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function runValidationForLayout(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { excludeVersionHistory: true }
    );

    const previousScore = layout.score?.overall || 0;
    const { validationOutput, scoreOutput, validationDoc } = await validateAndPersistLayout(
      layout,
      mission,
      req.user._id,
      req.body?.customRules || {}
    );

    return sendSuccess(res, {
      validationId: validationDoc._id,
      layoutId: layout._id,
      previousScore,
      scoreImprovement: scoreOutput.overallScore - previousScore,
      ...scoreOutput,
      ...validationOutput,
      createdAt: validationDoc.createdAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function getLatestValidation(req, res, next) {
  try {
    await findOwnedLayout(req.params.layoutId, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
    });

    const latest = await Validation.findOne({ layoutId: req.params.layoutId })
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, latest, latest ? 'Latest validation retrieved' : 'No validation run yet');
  } catch (err) {
    next(err);
  }
}

export async function getValidationHistory(req, res, next) {
  try {
    await findOwnedLayout(req.params.layoutId, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
    });

    const history = await Validation.find({ layoutId: req.params.layoutId })
      .sort({ createdAt: -1 })
      .limit(30)
      .select('overallScore categoryScores metrics issues createdAt')
      .lean();

    return sendSuccess(res, history, 'Validation history retrieved');
  } catch (err) {
    next(err);
  }
}
