import { Validation } from '../models/Validation.js';
import { findOwnedLayout, findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import { validateAndPersistLayout } from '../services/layouts/layoutMutationService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function calculateScoreForLayout(req, res, next) {
  try {
    const { layout, mission } = await findOwnedLayoutAndMission(
      req.params.layoutId,
      req.user._id,
      { excludeVersionHistory: true }
    );
    const previousScore = layout.score?.overall || 0;
    const { scoreOutput } = await validateAndPersistLayout(
      layout,
      mission,
      req.user._id,
      {},
      { createValidationRecord: false }
    );

    return sendSuccess(res, {
      layoutId: layout._id,
      previousScore,
      scoreImprovement: scoreOutput.overallScore - previousScore,
      ...scoreOutput,
    });
  } catch (err) {
    next(err);
  }
}

export async function getScoreDetails(req, res, next) {
  try {
    const layout = await findOwnedLayout(req.params.layoutId, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
    });

    const history = await Validation.find({ layoutId: layout._id })
      .sort({ createdAt: -1 })
      .limit(15)
      .select('overallScore categoryScores createdAt')
      .lean();

    return sendSuccess(res, {
      layoutId: layout._id,
      currentScore: layout.score,
      validationSummary: layout.validationSummary,
      history,
    });
  } catch (err) {
    next(err);
  }
}
