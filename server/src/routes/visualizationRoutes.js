import { Router } from 'express';
import {
  get3DVisualization,
  get3DStructure,
  get3DLayers,
  get3DMeasurements,
} from '../controllers/visualizationController.js';
import { protect } from '../middleware/auth.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';

const router = Router();
router.use(protect);
router.param('layoutId', validateObjectIdParam('layoutId'));
router.get('/:layoutId', get3DVisualization);
router.get('/:layoutId/structure', get3DStructure);
router.get('/:layoutId/layers', get3DLayers);
router.get('/:layoutId/measurements', get3DMeasurements);

export default router;
