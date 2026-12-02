import { Router } from 'express';
import { getPublicTrainers } from '../controllers/publicContentController.js';

const router = Router();
router.get('/', getPublicTrainers);
export default router;
