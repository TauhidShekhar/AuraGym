import Trainer from '../models/Trainer.js';
import TrainingProgram from '../models/TrainingProgram.js';
import TrainerAvailability, { DEFAULT_WEEKLY_SCHEDULE } from '../models/TrainerAvailability.js';
import TrainingEnrollment from '../models/TrainingEnrollment.js';
import TrainingBooking from '../models/TrainingBooking.js';
import TrainingAttendance from '../models/TrainingAttendance.js';
import WorkoutPlan from '../models/WorkoutPlan.js';
import ClientProgress from '../models/ClientProgress.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected } from '../utils/dbHelpers.js';
import { getISTTodayDateStr, validateTrainerSlot } from '../services/trainingScheduleService.js';
import { createNotification } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';
import { sendEmail } from '../services/emailService.js';

async function resolveAuthenticatedTrainer(req) {
  let trainer = null;
  if (req.user?.trainerProfileId) {
    trainer = await Trainer.findById(req.user.trainerProfileId);
  }
  if (!trainer && req.user?.id) {
    trainer = await Trainer.findOne({ assignedUserId: req.user.id });
  }
  if (!trainer) {
    throw new ApiError(404, 'Your account is not linked to a Trainer profile yet. Contact an Administrator.');
  }
  return trainer;
}

async function assertAssignedClient(trainerId, clientUserId) {
  const [hasEnr, hasBk] = await Promise.all([
    TrainingEnrollment.exists({ trainerId, userId: clientUserId }),
    TrainingBooking.exists({ trainerId, userId: clientUserId }),
  ]);
  if (!hasEnr && !hasBk) {
    throw new ApiError(403, 'Access denied: this member is not assigned to your client roster.');
  }
}

export const getTrainerOverview = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const todayStr = getISTTodayDateStr();
  const monthPrefix = todayStr.slice(0, 7);

  const [enrollments, bookings, pendingRequests, attendanceCount, workoutCount, notifications] = await Promise.all([
    TrainingEnrollment.find({ trainerId: trainer._id })
      .populate('userId', 'name email phone profileImage')
      .populate('programId', 'name')
      .lean(),
    TrainingBooking.find({ trainerId: trainer._id })
      .populate('userId', 'name email phone profileImage')
      .populate('programId', 'name sessionDurationMinutes')
      .sort({ startAt: 1 })
      .lean(),
    TrainingBooking.countDocuments({ trainerId: trainer._id, status: 'Pending' }),
    TrainingAttendance.countDocuments({ trainerId: trainer._id }),
    WorkoutPlan.countDocuments({ trainerId: trainer._id, status: 'Active' }),
    Notification.find({ targetUserId: req.user.id }).sort({ createdAt: -1 }).limit(15).lean(),
  ]);

  const distinctClientIds = new Set();
  const activeClientIds = new Set();
  enrollments.forEach((e) => {
    const cid = e.userId?._id ? String(e.userId._id) : e.guestInfo?.email || String(e._id);
    distinctClientIds.add(cid);
    if (['Confirmed', 'Assigned', 'Active'].includes(e.status)) activeClientIds.add(cid);
  });
  bookings.forEach((b) => {
    const cid = b.userId?._id ? String(b.userId._id) : b.guestInfo?.email || String(b._id);
    distinctClientIds.add(cid);
    if (['Confirmed', 'Assigned', 'Rescheduled'].includes(b.status)) activeClientIds.add(cid);
  });

  const nowMs = Date.now();
  const todaysSessions = bookings.filter((b) => b.sessionDate === todayStr && b.status !== 'Cancelled' && b.status !== 'Rejected');
  const upcomingSessions = bookings.filter(
    (b) => ['Confirmed', 'Assigned', 'Rescheduled', 'Pending'].includes(b.status) && new Date(b.startAt).getTime() >= nowMs
  );
  const completedSessions = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledSessions = bookings.filter((b) => b.status === 'Cancelled').length;
  const monthlySessionCount = bookings.filter((b) => String(b.sessionDate || '').startsWith(monthPrefix) && b.status !== 'Cancelled').length;

  res.status(200).json(
    new ApiResponse(200, 'Trainer dashboard telemetry retrieved.', {
      trainer: trainer.toObject(),
      metrics: {
        totalAssignedClients: distinctClientIds.size,
        activeClients: activeClientIds.size,
        upcomingSessions: upcomingSessions.length,
        todaysSessions: todaysSessions.length,
        completedSessions,
        cancelledSessions,
        pendingBookingRequests: pendingRequests,
        monthlySessionCount,
        attendanceCount,
        activeWorkoutPlans: workoutCount,
      },
      todaysAgenda: todaysSessions.slice(0, 10),
      upcomingAgenda: upcomingSessions.slice(0, 10),
      notifications: notifications.map((n) => ({
        ...n,
        isRead: Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === String(req.user.id)),
      })),
    })
  );
});

export const getTrainerProfileSelf = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  res.status(200).json(new ApiResponse(200, 'Trainer profile retrieved.', trainer));
});

export const updateTrainerProfileSelf = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const allowed = ['shortIntro', 'bio', 'philosophy', 'coachingApproach', 'availability', 'languages', 'skills', 'introVideoUrl'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      trainer[key] = req.body[key];
    }
  }
  await trainer.save();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINER_SELF_PROFILE_UPDATED',
    targetType: 'Trainer',
    targetId: trainer._id,
    changes: Object.keys(req.body),
    req,
  });
  res.status(200).json(new ApiResponse(200, 'Trainer profile updated cleanly.', trainer));
});

export const getTrainerClients = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);

  const [enrollments, bookings, workouts, progress, attendance] = await Promise.all([
    TrainingEnrollment.find({ trainerId: trainer._id })
      .select('+optionalHealthNote')
      .populate('userId', 'name email phone profileImage')
      .populate('programId', 'name slug')
      .populate('packageId', 'name sessionCount')
      .sort({ createdAt: -1 })
      .lean(),
    TrainingBooking.find({ trainerId: trainer._id })
      .populate('userId', 'name email phone profileImage')
      .populate('programId', 'name')
      .sort({ startAt: -1 })
      .lean(),
    WorkoutPlan.find({ trainerId: trainer._id }).sort({ createdAt: -1 }).lean(),
    ClientProgress.find({ trainerId: trainer._id }).sort({ progressDate: -1 }).lean(),
    TrainingAttendance.find({ trainerId: trainer._id }).sort({ sessionDate: -1 }).lean(),
  ]);

  const clientsMap = new Map();
  const ensureClient = (userObj, guestInfo) => {
    const key = userObj?._id ? String(userObj._id) : `guest:${guestInfo?.email || 'unknown'}`;
    if (!clientsMap.has(key)) {
      clientsMap.set(key, {
        clientId: userObj?._id ? String(userObj._id) : null,
        clientKey: key,
        name: userObj?.name || guestInfo?.name || 'Client',
        email: userObj?.email || guestInfo?.email || '',
        phone: userObj?.phone || guestInfo?.phone || '',
        profileImage: userObj?.profileImage || '',
        enrollments: [],
        bookings: [],
        workoutPlans: [],
        progressRecords: [],
        attendanceRecords: [],
      });
    }
    return clientsMap.get(key);
  };

  enrollments.forEach((e) => {
    const entry = ensureClient(e.userId, e.guestInfo);
    entry.enrollments.push({
      ...e,
      optionalHealthNote: e.healthConsentAccepted ? e.optionalHealthNote : '',
    });
  });
  bookings.forEach((b) => ensureClient(b.userId, b.guestInfo).bookings.push(b));
  workouts.forEach((w) => {
    const c = clientsMap.get(String(w.userId));
    if (c) c.workoutPlans.push(w);
  });
  progress.forEach((p) => {
    const c = clientsMap.get(String(p.userId));
    if (c) c.progressRecords.push(p);
  });
  attendance.forEach((a) => {
    const c = clientsMap.get(String(a.userId));
    if (c) c.attendanceRecords.push(a);
  });

  res.status(200).json(new ApiResponse(200, 'Assigned clients retrieved.', Array.from(clientsMap.values())));
});

export const getTrainerAssignedPrograms = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const programs = await TrainingProgram.find({
    isArchived: { $ne: true },
    $or: [{ assignedTrainers: trainer._id }, { name: { $in: trainer.programs || [] } }],
  })
    .sort({ displayOrder: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Assigned programs retrieved.', programs));
});

export const getTrainerAvailabilitySelf = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const avail = await TrainerAvailability.findOne({ trainerId: trainer._id }).lean();
  res.status(200).json(
    new ApiResponse(200, 'Trainer availability retrieved.', avail || {
      trainerId: trainer._id,
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
      slotDurationMinutes: 60,
      unavailableDates: [],
      isAcceptingBookings: true,
      timezone: 'Asia/Kolkata',
    })
  );
});

export const updateTrainerAvailabilitySelf = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const avail = await TrainerAvailability.findOneAndUpdate(
    { trainerId: trainer._id },
    { $set: { ...req.body, trainerId: trainer._id } },
    { new: true, upsert: true, runValidators: true }
  );
  res.status(200).json(new ApiResponse(200, 'Trainer schedule updated cleanly.', avail));
});

export const getTrainerBookings = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const filter = { trainerId: trainer._id };
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.date) filter.sessionDate = String(req.query.date);

  const bookings = await TrainingBooking.find(filter)
    .populate('userId', 'name email phone profileImage')
    .populate('programId', 'name sessionDurationMinutes')
    .populate('enrollmentId', 'enrollmentCode remainingSessions totalSessions')
    .sort({ startAt: 1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Trainer bookings retrieved.', bookings));
});

export const updateTrainerBooking = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const booking = await TrainingBooking.findOne({ _id: req.params.id, trainerId: trainer._id });
  if (!booking) {
    throw new ApiError(404, 'Booking not found in your assigned schedule.');
  }

  const prevStatus = booking.status;

  if (req.body.sessionDate && req.body.startTime) {
    const program = await TrainingProgram.findById(booking.programId).lean();
    const validated = await validateTrainerSlot({
      trainerId: trainer._id,
      sessionDate: req.body.sessionDate,
      startTime: req.body.startTime,
      durationMinutes: booking.durationMinutes || program?.sessionDurationMinutes || 60,
      trainingType: booking.trainingType,
      maxCapacity: program?.maxCapacity || 1,
      excludeBookingId: booking._id,
    });
    booking.rescheduledFrom = {
      sessionDate: booking.sessionDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
    };
    booking.sessionDate = validated.sessionDate;
    booking.startTime = validated.startTime;
    booking.endTime = validated.endTime;
    booking.startAt = validated.startAt;
    booking.endAt = validated.endAt;
    booking.status = req.body.status || 'Rescheduled';
  } else if (req.body.status) {
    booking.status = req.body.status;
    if (req.body.status === 'Confirmed' && !booking.startedAt && req.body.trainerNotes === '__START__') {
      booking.startedAt = new Date();
    }
    if (req.body.status === 'Completed') {
      booking.startedAt = booking.startedAt || new Date();
      booking.completedAt = new Date();
    }
    if (req.body.status === 'Cancelled') {
      booking.cancelledBy = req.user.id;
      booking.cancellationReason = req.body.cancellationReason || 'Cancelled by trainer';
    }
  }

  if (req.body.trainerNotes && req.body.trainerNotes !== '__START__') {
    booking.trainerNotes = req.body.trainerNotes;
  }

  await booking.save();

  if (booking.status === 'Completed' && prevStatus !== 'Completed' && booking.enrollmentId) {
    await TrainingEnrollment.updateOne(
      { _id: booking.enrollmentId },
      { $inc: { completedSessions: 1 } }
    );
  }
  if (booking.status === 'Cancelled' && prevStatus !== 'Cancelled' && booking.enrollmentId) {
    await TrainingEnrollment.updateOne(
      { _id: booking.enrollmentId, totalSessions: { $gt: 0 } },
      { $inc: { remainingSessions: 1 } }
    );
  }

  if (booking.userId) {
    await createNotification({
      type: 'pt_session',
      title: `Session ${booking.status} (${booking.bookingCode})`,
      message: `Trainer ${trainer.name} updated your session on ${booking.sessionDate} (${booking.startTime} IST) to ${booking.status}.`,
      severity: booking.status === 'Cancelled' ? 'warning' : 'success',
      link: '/dashboard/personal-training',
      targetUserId: booking.userId,
    });
  }

  const clientEmail = booking.guestInfo?.email || '';
  if (clientEmail && ['Confirmed', 'Rescheduled', 'Cancelled', 'Completed'].includes(booking.status)) {
    await sendEmail({
      to: clientEmail,
      subject: `Aura Gym Session ${booking.status} — ${booking.bookingCode}`,
      text: `Your training session with ${trainer.name} on ${booking.sessionDate} (${booking.startTime} IST) is now ${booking.status}.`,
      html: `<p>Your training session with <strong>${trainer.name}</strong> on <strong>${booking.sessionDate} (${booking.startTime} IST)</strong> is now <strong>${booking.status}</strong>.</p>`,
      templateKey: 'pt_session_update',
      relatedModel: 'TrainingBooking',
      relatedId: booking._id,
    }).catch(() => {});
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: `TRAINER_BOOKING_${booking.status.toUpperCase()}`,
    targetType: 'TrainingBooking',
    targetId: booking._id,
    changes: { prevStatus, nextStatus: booking.status, sessionDate: booking.sessionDate },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Booking updated cleanly.', booking));
});

export const markTrainerAttendance = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const { bookingId, status, notes } = req.body;

  const booking = await TrainingBooking.findOne({ _id: bookingId, trainerId: trainer._id }).lean();
  if (!booking) {
    throw new ApiError(404, 'Booking not found under your trainer profile.');
  }

  const duplicate = await TrainingAttendance.findOne({ bookingId }).lean();
  if (duplicate) {
    throw new ApiError(409, 'Attendance has already been recorded for this session.');
  }

  const record = await TrainingAttendance.create({
    bookingId: booking._id,
    enrollmentId: booking.enrollmentId || null,
    userId: booking.userId || null,
    trainerId: trainer._id,
    sessionDate: booking.sessionDate,
    status,
    notes: notes || '',
    markedBy: req.user.id,
    markedAt: new Date(),
  });

  if (status === 'Present' && booking.status !== 'Completed') {
    await TrainingBooking.updateOne(
      { _id: booking._id },
      { $set: { status: 'Completed', completedAt: new Date() } }
    );
    if (booking.enrollmentId) {
      await TrainingEnrollment.updateOne(
        { _id: booking.enrollmentId },
        { $inc: { completedSessions: 1 } }
      );
    }
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINER_ATTENDANCE_MARKED',
    targetType: 'TrainingAttendance',
    targetId: record._id,
    changes: { bookingId, status, sessionDate: booking.sessionDate },
    req,
  });

  res.status(201).json(new ApiResponse(201, 'Session attendance recorded cleanly.', record));
});

export const getTrainerAttendanceList = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const filter = { trainerId: trainer._id };
  if (req.query.date) filter.sessionDate = String(req.query.date);
  if (req.query.userId) filter.userId = String(req.query.userId);

  const list = await TrainingAttendance.find(filter)
    .populate('userId', 'name email')
    .populate('bookingId', 'bookingCode sessionDate startTime endTime trainingType')
    .sort({ sessionDate: -1, markedAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Trainer attendance records retrieved.', list));
});

export const getTrainerWorkoutPlans = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const filter = { trainerId: trainer._id };
  if (req.query.userId) filter.userId = String(req.query.userId);

  const plans = await WorkoutPlan.find(filter)
    .populate('userId', 'name email')
    .populate('programId', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Workout plans retrieved.', plans));
});

export const createTrainerWorkoutPlan = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  await assertAssignedClient(trainer._id, req.body.userId);

  const plan = await WorkoutPlan.create({
    ...req.body,
    trainerId: trainer._id,
  });

  await createNotification({
    type: 'pt_session',
    title: 'New Workout Plan Assigned',
    message: `${trainer.name} created a workout plan: "${plan.title}".`,
    severity: 'success',
    link: '/dashboard/personal-training',
    targetUserId: req.body.userId,
  });

  res.status(201).json(new ApiResponse(201, 'Workout plan assigned to client.', plan));
});

export const updateTrainerWorkoutPlan = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const plan = await WorkoutPlan.findOne({ _id: req.params.id, trainerId: trainer._id });
  if (!plan) {
    throw new ApiError(404, 'Workout plan not found.');
  }

  Object.assign(plan, req.body);
  await plan.save();
  res.status(200).json(new ApiResponse(200, 'Workout plan updated cleanly.', plan));
});

export const getTrainerClientProgressList = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  const filter = { trainerId: trainer._id };
  if (req.query.userId) filter.userId = String(req.query.userId);

  const records = await ClientProgress.find(filter)
    .populate('userId', 'name email')
    .sort({ progressDate: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Client progress records retrieved.', records));
});

export const createTrainerClientProgress = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await resolveAuthenticatedTrainer(req);
  await assertAssignedClient(trainer._id, req.body.userId);

  const metricsPayload =
    req.body.optionalMetrics?.consented === true
      ? req.body.optionalMetrics
      : { consented: false, weightKg: null, bodyFatPercent: null };

  const progress = await ClientProgress.create({
    ...req.body,
    optionalMetrics: metricsPayload,
    trainerId: trainer._id,
  });

  await createNotification({
    type: 'pt_session',
    title: 'New Progress Milestone Logged',
    message: `${trainer.name} added a progress update (${progress.goalProgressPercent ?? 0}% goal completion).`,
    severity: 'info',
    link: '/dashboard/personal-training',
    targetUserId: req.body.userId,
  });

  res.status(201).json(new ApiResponse(201, 'Client progress recorded cleanly.', progress));
});

export const getTrainerNotifications = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const list = await Notification.find({ targetUserId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const unreadCount = list.filter((n) => !(Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === String(req.user.id)))).length;
  res.status(200).json(
    new ApiResponse(200, 'Trainer notifications retrieved.', {
      notifications: list.map((n) => ({
        ...n,
        isRead: Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === String(req.user.id)),
      })),
      unreadCount,
    })
  );
});

export const markTrainerNotificationRead = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await Notification.findOneAndUpdate(
    { _id: req.params.id, targetUserId: req.user.id },
    { $addToSet: { readBy: req.user.id } }
  );
  res.status(200).json(new ApiResponse(200, 'Notification marked as read.'));
});
