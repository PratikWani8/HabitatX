import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getAssistantStatus,
  chatWithAssistant,
  executeAssistantActions,
} from '../controllers/assistantController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { assistantChatSchema, assistantExecuteSchema } from '../validators/assistantValidator.js';
import { env } from '../config/env.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many AI assistant requests. Please wait shortly.' },
});

router.use(protect);
router.get('/status', getAssistantStatus);
router.post('/chat', aiLimiter, validateBody(assistantChatSchema), chatWithAssistant);
router.post('/execute', aiLimiter, validateBody(assistantExecuteSchema), executeAssistantActions);

export default router;
