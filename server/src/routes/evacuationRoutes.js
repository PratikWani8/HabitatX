import { Router } from 'express';
import { simulateEvacuationScenario } from '../controllers/resourceAndEvacController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { evacuationSimSchema } from '../validators/simulationValidator.js';

const router = Router();
router.use(protect);
router.param('layoutId', validateObjectIdParam('layoutId'));
router.post('/:layoutId/simulate', validateBody(evacuationSimSchema), simulateEvacuationScenario);
router.get('/:layoutId', simulateEvacuationScenario);

export default router;
