import { Router } from 'express';
import {
  getPublicTrainerBySlug,
  getPublicTrainerCategories,
  getPublicTrainingPackages,
  getPublicTrainingProgramBySlug,
  getPublicTrainingPrograms,
  getTrainerAvailableSlots,
  submitPublicEnrollmentRequest,
} from '../controllers/publicTrainingController.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdParamSchema } from '../validators/apiValidators.js';
import { publicEnrollmentCreateSchema, slugOrIdParamSchema } from '../validators/trainingValidators.js';

const router = Router();

router.get('/categories', getPublicTrainerCategories);
router.get('/trainers/:slugOrId', validateParams(slugOrIdParamSchema), getPublicTrainerBySlug);
router.get('/trainers/:id/slots', validateParams(objectIdParamSchema), getTrainerAvailableSlots);
router.get('/programs', getPublicTrainingPrograms);
router.get('/programs/:slugOrId', validateParams(slugOrIdParamSchema), getPublicTrainingProgramBySlug);
router.get('/packages', getPublicTrainingPackages);
router.post('/enrollments', validateBody(publicEnrollmentCreateSchema), submitPublicEnrollmentRequest);

export default router;
