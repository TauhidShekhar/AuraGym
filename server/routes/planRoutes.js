import { Router } from 'express';
import { getPublicPlanById, getPublicPlans } from '../controllers/planController.js';

const router = Router();

router.get('/', getPublicPlans);
router.get('/:id', getPublicPlanById);

export default router;
