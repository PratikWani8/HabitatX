import { Router } from 'express';
import {
  calculateResources,
  getResourcesForMission,
} from '../controllers/resourceAndEvacController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { calculateResourcesSchema } from '../validators/simulationValidator.js';

const router = Router();
router.use(protect);
router.param('missionId', validateObjectIdParam('missionId'));
router.post('/calculate', validateBody(calculateResourcesSchema), calculateResources);
router.get('/mission/:missionId', getResourcesForMission);

export default router;
