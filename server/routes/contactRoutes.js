import { Router } from 'express';
import { submitContact } from '../controllers/publicContentController.js';
import { contactRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { contactCreateSchema } from '../validators/apiValidators.js';

const router = Router();
router.post('/', contactRateLimiter, validateBody(contactCreateSchema), submitContact);
export default router;
