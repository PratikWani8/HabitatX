import { Router } from 'express';
import {
  runCrewMovementSimulation,
  runEvacuationSimulation,
  runEnvironmentSimulation,
} from '../controllers/simulationController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { environmentSimSchema, evacuationSimSchema } from '../validators/simulationValidator.js';

const router = Router();
router.use(protect);
router.param('layoutId', validateObjectIdParam('layoutId'));
router.post('/:layoutId/crew-movement', runCrewMovementSimulation);
router.post('/:layoutId/evacuation', validateBody(evacuationSimSchema), runEvacuationSimulation);
router.post('/:layoutId/environment', validateBody(environmentSimSchema), runEnvironmentSimulation);

export default router;
