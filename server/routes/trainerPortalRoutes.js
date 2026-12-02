import { Router } from 'express';
import {
  createTrainerClientProgress,
  getTrainerAssignedPrograms,
  getTrainerAttendanceList,
  getTrainerAvailabilitySelf,
  getTrainerBookings,
  getTrainerClientProgressList,
  getTrainerClients,
  getTrainerNotifications,
  getTrainerOverview,
  getTrainerProfileSelf,
  getTrainerWorkoutPlans,
  markTrainerAttendance,
  markTrainerNotificationRead,
  updateTrainerAvailabilitySelf,
  updateTrainerBooking,
  updateTrainerProfileSelf,
  updateTrainerWorkoutPlan,
  createTrainerWorkoutPlan,
} from '../controllers/trainerPortalController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireTrainerPortalAccess } from '../middleware/roleMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdParamSchema } from '../validators/apiValidators.js';
import {
  clientProgressBodySchema,
  ptAttendanceMarkSchema,
  ptBookingUpdateSchema,
  trainerAvailabilityUpdateSchema,
  trainerProfileSelfUpdateSchema,
  workoutPlanBodySchema,
  workoutPlanUpdateSchema,
} from '../validators/trainingValidators.js';

const router = Router();

router.use(requireAuth, requireTrainerPortalAccess);

router.get('/overview', getTrainerOverview);
router.get('/profile', getTrainerProfileSelf);
router.patch('/profile', validateBody(trainerProfileSelfUpdateSchema), updateTrainerProfileSelf);
router.get('/clients', getTrainerClients);
router.get('/programs', getTrainerAssignedPrograms);
router.get('/availability', getTrainerAvailabilitySelf);
router.put('/availability', validateBody(trainerAvailabilityUpdateSchema), updateTrainerAvailabilitySelf);
router.get('/bookings', getTrainerBookings);
router.patch('/bookings/:id', validateParams(objectIdParamSchema), validateBody(ptBookingUpdateSchema), updateTrainerBooking);
router.get('/attendance', getTrainerAttendanceList);
router.post('/attendance', validateBody(ptAttendanceMarkSchema), markTrainerAttendance);
router.get('/workouts', getTrainerWorkoutPlans);
router.post('/workouts', validateBody(workoutPlanBodySchema), createTrainerWorkoutPlan);
router.patch('/workouts/:id', validateParams(objectIdParamSchema), validateBody(workoutPlanUpdateSchema), updateTrainerWorkoutPlan);
router.get('/progress', getTrainerClientProgressList);
router.post('/progress', validateBody(clientProgressBodySchema), createTrainerClientProgress);
router.get('/notifications', getTrainerNotifications);
router.patch('/notifications/:id/read', validateParams(objectIdParamSchema), markTrainerNotificationRead);

export default router;
