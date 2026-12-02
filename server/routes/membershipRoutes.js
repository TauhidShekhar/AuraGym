import { Router } from 'express';
import { getMyMembership, getMyMembershipHistory } from '../controllers/membershipController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/my', getMyMembership);
router.get('/history', getMyMembershipHistory);

export default router;
