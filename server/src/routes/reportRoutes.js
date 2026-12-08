import { Router } from 'express';
import {
  generateReport,
  getReports,
  getReportById,
  downloadReport,
} from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectIdParam } from '../middleware/sanitize.js';
import { generateReportSchema } from '../validators/reportValidator.js';

const router = Router();
router.use(protect);
router.param('id', validateObjectIdParam('id'));
router.post('/generate', validateBody(generateReportSchema), generateReport);
router.get('/', getReports);
router.get('/:id', getReportById);
router.get('/:id/download', downloadReport);

export default router;
