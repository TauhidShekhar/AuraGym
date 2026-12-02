import { Router } from 'express';
import {
  getPublicSettings,
  getPublicSettingsVersion,
} from '../controllers/publicContentController.js';

const router = Router();
router.get('/public', getPublicSettings);
router.get('/version', getPublicSettingsVersion);
export default router;
