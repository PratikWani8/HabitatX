import { Router } from 'express';
import {
  createMission,
  getMissions,
  getMissionById,
  updateMission,
  deleteMission,
} from '../controllers/missionController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { createMissionSchema, updateMissionSchema } from '../validators/missionValidator.js';

const router = Router();

router.use(protect);
router.param('id', validateObjectIdParam('id'));
router.post('/', validateBody(createMissionSchema), createMission);
router.get('/', getMissions);
router.get('/:id', getMissionById);
router.put('/:id', validateBody(updateMissionSchema), updateMission);
router.delete('/:id', deleteMission);

export default router;
