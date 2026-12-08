import {
  applyValidatedActions,
  generateAssistantReply,
  getAIProviderStatus,
} from '../services/ai/aiAssistantService.js';
import { runHabitatValidation } from '../services/validation/validationService.js';
import { calculateHabitatScore } from '../services/scoring/scoringService.js';
import { findOwnedLayoutAndMission } from '../utils/resourceAccess.js';
import {
  appendLayoutVersionSnapshot,
  applyZonesToLayout,
  validateAndPersistLayout,
} from '../services/layouts/layoutMutationService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export async function getAssistantStatus(_req, res) {
  return sendSuccess(res, getAIProviderStatus(), 'AI assistant status');
}

export async function chatWithAssistant(req, res, next) {
  try {
    const { layoutId, message, language } = req.body;
    const { layout, mission } = await findOwnedLayoutAndMission(layoutId, req.user._id, {
      lean: true,
      excludeVersionHistory: true,
    });

    const result = await generateAssistantReply({
      prompt: message,
      layout,
      mission,
      language: language || req.user.preferences?.aiLanguage || 'en',
    });

    let preview = null;
    if (result.proposedActions.length > 0) {
      const sim = applyValidatedActions(result.proposedActions, layout, mission);
      const simVal = runHabitatValidation({ ...layout, zones: sim.zones }, mission);
      const simScore = calculateHabitatScore(simVal);
      preview = {
        appliedCount: sim.applied.length,
        rejectedCount: sim.rejected.length,
        beforeScore: result.score.overallScore,
        afterScore: simScore.overallScore,
        scoreDelta: simScore.overallScore - result.score.overallScore,
      };
    }

    return sendSuccess(res, {
      reply: result.reply,
      provider: result.provider,
      model: result.model,
      proposedActions: result.proposedActions,
      requiresConfirmation: result.proposedActions.length > 0,
      preview,
    });
  } catch (err) {
    next(err);
  }
}

export async function executeAssistantActions(req, res, next) {
  try {
    const { layoutId, actions } = req.body;
    const { layout, mission } = await findOwnedLayoutAndMission(layoutId, req.user._id, {
      excludeVersionHistory: false,
    });

    const { zones, applied, rejected } = applyValidatedActions(
      actions,
      layout.toObject(),
      mission.toObject()
    );

    if (applied.length === 0) {
      return next(new AppError('No valid actions could be applied.', 400, rejected));
    }

    appendLayoutVersionSnapshot(layout, 'Pre-AI action snapshot');
    applyZonesToLayout(layout, zones, mission);

    const { validationOutput, scoreOutput } = await validateAndPersistLayout(
      layout,
      mission,
      req.user._id
    );

    return sendSuccess(
      res,
      {
        layout,
        applied,
        rejected,
        score: scoreOutput,
        validation: validationOutput,
      },
      'Validated AI actions applied'
    );
  } catch (err) {
    next(err);
  }
}
