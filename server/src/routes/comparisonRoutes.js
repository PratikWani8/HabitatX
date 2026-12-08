import { Router } from 'express';
import {
  createComparison,
  getComparisons,
  getComparisonById,
  deleteComparison,
} from '../controllers/comparisonController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { createComparisonSchema } from '../validators/comparisonValidator.js';

const router = Router();
router.use(protect);
router.param('id', validateObjectIdParam('id'));
router.post('/', validateBody(createComparisonSchema), createComparison);
router.get('/', getComparisons);
router.get('/:id', getComparisonById);
router.delete('/:id', deleteComparison);

export default router;
