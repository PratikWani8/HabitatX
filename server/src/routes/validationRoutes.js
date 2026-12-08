import { Router } from 'express';
import {
  runValidationForLayout,
  getLatestValidation,
  getValidationHistory,
} from '../controllers/validationController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { runValidationSchema } from '../validators/simulationValidator.js';

const router = Router();

router.use(protect);
router.param('layoutId', validateObjectIdParam('layoutId'));
router.post('/:layoutId/run', validateBody(runValidationSchema), runValidationForLayout);
router.get('/:layoutId', getLatestValidation);
router.get('/:layoutId/latest', getLatestValidation);
router.get('/:layoutId/history', getValidationHistory);

export default router;
