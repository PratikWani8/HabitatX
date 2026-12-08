import { Router } from 'express';
import {
  analyzeOptimization,
  getOptimizationSuggestions,
  applyOptimization,
} from '../controllers/optimizationController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { applyOptimizationSchema } from '../validators/layoutValidator.js';

const router = Router();

router.use(protect);
router.param('layoutId', validateObjectIdParam('layoutId'));
router.post('/:layoutId/analyze', analyzeOptimization);
router.post('/:layoutId/suggestions', getOptimizationSuggestions);
router.post('/:layoutId/apply', validateBody(applyOptimizationSchema), applyOptimization);

export default router;
