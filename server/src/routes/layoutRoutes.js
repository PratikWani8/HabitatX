import { Router } from 'express';
import {
  createLayout,
  getLayouts,
  getLayoutById,
  updateLayout,
  deleteLayout,
  duplicateLayout,
  createLayoutVersion,
} from '../controllers/layoutController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import {
  createLayoutSchema,
  createVersionSchema,
  updateLayoutSchema,
} from '../validators/layoutValidator.js';

const router = Router();

router.use(protect);
router.param('id', validateObjectIdParam('id'));
router.post('/', validateBody(createLayoutSchema), createLayout);
router.get('/', getLayouts);
router.get('/:id', getLayoutById);
router.put('/:id', validateBody(updateLayoutSchema), updateLayout);
router.delete('/:id', deleteLayout);
router.post('/:id/duplicate', duplicateLayout);
router.post('/:id/versions', validateBody(createVersionSchema), createLayoutVersion);

export default router;
