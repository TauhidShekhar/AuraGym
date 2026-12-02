import { Router } from 'express';
import {
  createPaymentOrder,
  getMyPaymentHistory,
  getPaymentOrderStatus,
  markPaymentFailed,
  verifyPayment,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import {
  createOrderSchema,
  markPaymentFailedSchema,
  orderIdParamSchema,
  verifyPaymentSchema,
} from '../validators/apiValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/my-history', getMyPaymentHistory);
router.get('/status/:orderId', validateParams(orderIdParamSchema), getPaymentOrderStatus);
router.post('/create-order', validateBody(createOrderSchema), createPaymentOrder);
router.post('/verify', validateBody(verifyPaymentSchema), verifyPayment);
router.post('/mark-failed', validateBody(markPaymentFailedSchema), markPaymentFailed);

export default router;
