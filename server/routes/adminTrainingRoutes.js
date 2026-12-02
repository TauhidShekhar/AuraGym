import { Router } from 'express';
import {
  createAdminCategory,
  createAdminPackage,
  createAdminProgram,
  deleteAdminCategory,
  deleteAdminPackage,
  deleteAdminProgram,
  exportAdminBookingsCsv,
  getAdminAttendanceList,
  getAdminBookings,
  getAdminCategories,
  getAdminClientProgressList,
  getAdminEnrollments,
  getAdminPackages,
  getAdminPrograms,
  getAdminTrainerAvailability,
  getAdminTrainingReports,
  updateAdminBooking,
  updateAdminCategory,
  updateAdminEnrollment,
  updateAdminPackage,
  updateAdminProgram,
  updateAdminTrainerAvailability,
} from '../controllers/adminTrainingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdminPanelAccess, requirePermission } from '../middleware/roleMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdParamSchema } from '../validators/apiValidators.js';
import {
  ptBookingUpdateSchema,
  ptEnrollmentUpdateSchema,
  trainerAvailabilityUpdateSchema,
  trainerCategoryBodySchema,
  trainerCategoryUpdateSchema,
  trainingPackageBodySchema,
  trainingPackageUpdateSchema,
  trainingProgramBodySchema,
  trainingProgramUpdateSchema,
} from '../validators/trainingValidators.js';

const router = Router();

router.use(requireAuth, requireAdminPanelAccess, requirePermission('trainers:manage', 'training:manage', 'reports:view'));

// Categories
router.get('/categories', getAdminCategories);
router.post('/categories', requirePermission('trainers:manage', 'training:manage'), validateBody(trainerCategoryBodySchema), createAdminCategory);
router.put('/categories/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), validateBody(trainerCategoryUpdateSchema), updateAdminCategory);
router.delete('/categories/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), deleteAdminCategory);

// Programs
router.get('/programs', getAdminPrograms);
router.post('/programs', requirePermission('trainers:manage', 'training:manage'), validateBody(trainingProgramBodySchema), createAdminProgram);
router.put('/programs/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), validateBody(trainingProgramUpdateSchema), updateAdminProgram);
router.delete('/programs/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), deleteAdminProgram);

// Packages
router.get('/packages', getAdminPackages);
router.post('/packages', requirePermission('trainers:manage', 'training:manage'), validateBody(trainingPackageBodySchema), createAdminPackage);
router.put('/packages/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), validateBody(trainingPackageUpdateSchema), updateAdminPackage);
router.delete('/packages/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), deleteAdminPackage);

// Availability
router.get('/trainers/:id/availability', validateParams(objectIdParamSchema), getAdminTrainerAvailability);
router.put('/trainers/:id/availability', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), validateBody(trainerAvailabilityUpdateSchema), updateAdminTrainerAvailability);

// Enrollments & Bookings
router.get('/enrollments', getAdminEnrollments);
router.patch('/enrollments/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), validateBody(ptEnrollmentUpdateSchema), updateAdminEnrollment);
router.get('/bookings', getAdminBookings);
router.get('/bookings/export', exportAdminBookingsCsv);
router.patch('/bookings/:id', requirePermission('trainers:manage', 'training:manage'), validateParams(objectIdParamSchema), validateBody(ptBookingUpdateSchema), updateAdminBooking);

// Attendance, Progress & Reports
router.get('/attendance', getAdminAttendanceList);
router.get('/progress', getAdminClientProgressList);
router.get('/reports', getAdminTrainingReports);

export default router;
