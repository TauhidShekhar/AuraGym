import { Router } from 'express';
import { getPublicGallery } from '../controllers/publicContentController.js';

const router = Router();
router.get('/', getPublicGallery);
export default router;
