import { Router } from 'express';
import {
  createMemberPTPaymentOrder,
  createMemberPTSessionBooking,
  getMemberPersonalTrainingOverview,
  markMemberPTNotificationRead,
  updateMemberPTBooking,
} from '../controllers/memberTrainingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdParamSchema } from '../validators/apiValidators.js';
import {
  ptBookingCreateSchema,
  ptBookingUpdateSchema,
  ptCreateOrderSchema,
} from '../validators/trainingValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/overview', getMemberPersonalTrainingOverview);
router.post('/bookings', validateBody(ptBookingCreateSchema), createMemberPTSessionBooking);
router.patch('/bookings/:id', validateParams(objectIdParamSchema), validateBody(ptBookingUpdateSchema), updateMemberPTBooking);
router.post('/payments/create-order', validateBody(ptCreateOrderSchema), createMemberPTPaymentOrder);
router.patch('/notifications/:id/read', validateParams(objectIdParamSchema), markMemberPTNotificationRead);

export default router;
