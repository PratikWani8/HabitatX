import { Router } from 'express';
import {
  calculateScoreForLayout,
  getScoreDetails,
} from '../controllers/scoringController.js';
import { protect } from '../middleware/auth.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';

const router = Router();

router.use(protect);
router.param('layoutId', validateObjectIdParam('layoutId'));
router.post('/:layoutId/calculate', calculateScoreForLayout);
router.get('/:layoutId', getScoreDetails);

export default router;
