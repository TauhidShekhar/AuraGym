import Trainer from '../models/Trainer.js';
import TrainerCategory from '../models/TrainerCategory.js';
import TrainingProgram from '../models/TrainingProgram.js';
import TrainingPackage from '../models/TrainingPackage.js';
import TrainerAvailability, { DEFAULT_WEEKLY_SCHEDULE } from '../models/TrainerAvailability.js';
import TrainingEnrollment from '../models/TrainingEnrollment.js';
import TrainingBooking from '../models/TrainingBooking.js';
import TrainingAttendance from '../models/TrainingAttendance.js';
import ClientProgress from '../models/ClientProgress.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected } from '../utils/dbHelpers.js';
import { recordAuditLog } from '../services/auditService.js';
import { bumpWebsiteSettingsVersion, escapeRegex, toCsvDocument } from '../utils/csvHelper.js';
import { validateTrainerSlot } from '../services/trainingScheduleService.js';
import { createNotification } from '../services/notificationService.js';
import { sendEmail } from '../services/emailService.js';

function toSlug(val = '') {
  return String(val)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ==================== CATEGORIES CRUD ==================== */

export const getAdminCategories = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const list = await TrainerCategory.find({}).sort({ displayOrder: 1, name: 1 }).lean();
  res.status(200).json(new ApiResponse(200, 'Trainer categories retrieved.', list));
});

export const createAdminCategory = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const slug = req.body.slug || toSlug(req.body.name);
  const exists = await TrainerCategory.findOne({ slug }).lean();
  if (exists) throw new ApiError(409, 'Category slug already exists.');

  const doc = await TrainerCategory.create({ ...req.body, slug });
  await bumpWebsiteSettingsVersion();
  res.status(201).json(new ApiResponse(201, 'Category created cleanly.', doc));
});

export const updateAdminCategory = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const doc = await TrainerCategory.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Category not found.');
  await bumpWebsiteSettingsVersion();
  res.status(200).json(new ApiResponse(200, 'Category updated cleanly.', doc));
});

export const deleteAdminCategory = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const doc = await TrainerCategory.findByIdAndDelete(req.params.id);
  if (!doc) throw new ApiError(404, 'Category not found.');
  await bumpWebsiteSettingsVersion();
  res.status(200).json(new ApiResponse(200, 'Category deleted.'));
});

/* ==================== TRAINING PROGRAMS CRUD ==================== */

export const getAdminPrograms = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const programs = await TrainingProgram.find({})
    .populate('assignedTrainers', 'name slug designation isActive')
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Training programs retrieved.', programs));
});

export const createAdminProgram = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const slug = req.body.slug || toSlug(req.body.name);
  const exists = await TrainingProgram.findOne({ slug }).lean();
  if (exists) throw new ApiError(409, 'Program slug already exists.');

  const doc = await TrainingProgram.create({ ...req.body, slug });
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINING_PROGRAM_CREATED',
    targetType: 'TrainingProgram',
    targetId: doc._id,
    changes: { name: doc.name, slug: doc.slug },
    req,
  });
  res.status(201).json(new ApiResponse(201, 'Training program created.', doc));
});

export const updateAdminProgram = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const doc = await TrainingProgram.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Training program not found.');
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINING_PROGRAM_UPDATED',
    targetType: 'TrainingProgram',
    targetId: doc._id,
    changes: req.body,
    req,
  });
  res.status(200).json(new ApiResponse(200, 'Training program updated.', doc));
});

export const deleteAdminProgram = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const [hasEnr, hasBk] = await Promise.all([
    TrainingEnrollment.exists({ programId: req.params.id }),
    TrainingBooking.exists({ programId: req.params.id }),
  ]);
  if (hasEnr || hasBk) {
    const archived = await TrainingProgram.findByIdAndUpdate(
      req.params.id,
      { $set: { isArchived: true, isActive: false } },
      { new: true }
    );
    if (!archived) throw new ApiError(404, 'Training program not found.');
    await bumpWebsiteSettingsVersion();
    return res.status(200).json(new ApiResponse(200, 'Program archived cleanly to preserve enrollment history.', archived));
  }
  const deleted = await TrainingProgram.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Training program not found.');
  await bumpWebsiteSettingsVersion();
  res.status(200).json(new ApiResponse(200, 'Training program deleted.'));
});

/* ==================== TRAINING PACKAGES CRUD ==================== */

export const getAdminPackages = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const list = await TrainingPackage.find({})
    .populate('programId', 'name slug')
    .populate('eligibleTrainers', 'name')
    .sort({ displayOrder: 1, price: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Training packages retrieved.', list));
});

export const createAdminPackage = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const slug = req.body.slug || toSlug(req.body.name);
  const exists = await TrainingPackage.findOne({ slug }).lean();
  if (exists) throw new ApiError(409, 'Package slug already exists.');

  const doc = await TrainingPackage.create({ ...req.body, slug });
  await bumpWebsiteSettingsVersion();
  res.status(201).json(new ApiResponse(201, 'Training package created.', doc));
});

export const updateAdminPackage = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const doc = await TrainingPackage.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Training package not found.');
  await bumpWebsiteSettingsVersion();
  res.status(200).json(new ApiResponse(200, 'Training package updated.', doc));
});

export const deleteAdminPackage = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const hasPay = await Payment.exists({ ptPackageId: req.params.id });
  if (hasPay) {
    const disabled = await TrainingPackage.findByIdAndUpdate(req.params.id, { $set: { isActive: false } }, { new: true });
    if (!disabled) throw new ApiError(404, 'Training package not found.');
    return res.status(200).json(new ApiResponse(200, 'Package disabled safely to protect payment ledger history.', disabled));
  }
  const deleted = await TrainingPackage.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Training package not found.');
  res.status(200).json(new ApiResponse(200, 'Training package deleted.'));
});

/* ==================== TRAINER AVAILABILITY ==================== */

export const getAdminTrainerAvailability = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const avail = await TrainerAvailability.findOne({ trainerId: req.params.id }).lean();
  res.status(200).json(
    new ApiResponse(200, 'Trainer availability retrieved.', avail || {
      trainerId: req.params.id,
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
      slotDurationMinutes: 60,
      unavailableDates: [],
      isAcceptingBookings: true,
      timezone: 'Asia/Kolkata',
    })
  );
});

export const updateAdminTrainerAvailability = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await Trainer.findById(req.params.id).lean();
  if (!trainer) throw new ApiError(404, 'Trainer not found.');

  const avail = await TrainerAvailability.findOneAndUpdate(
    { trainerId: trainer._id },
    { $set: { ...req.body, trainerId: trainer._id } },
    { new: true, upsert: true, runValidators: true }
  );
  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINER_AVAILABILITY_UPDATED',
    targetType: 'TrainerAvailability',
    targetId: avail._id,
    changes: { trainerId: trainer._id },
    req,
  });
  res.status(200).json(new ApiResponse(200, 'Trainer schedule saved.', avail));
});

/* ==================== ENROLLMENTS & BOOKINGS ==================== */

export const getAdminEnrollments = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.trainerId) filter.trainerId = String(req.query.trainerId);
  if (req.query.programId) filter.programId = String(req.query.programId);

  const list = await TrainingEnrollment.find(filter)
    .select('+optionalHealthNote')
    .populate('userId', 'name email phone')
    .populate('programId', 'name slug')
    .populate('packageId', 'name sessionCount price')
    .populate('trainerId', 'name designation')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Training enrollments retrieved.', list));
});

export const updateAdminEnrollment = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const doc = await TrainingEnrollment.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Enrollment not found.');

  const prevStatus = doc.status;
  if (req.body.status) {
    doc.status = req.body.status;
    if (['Confirmed', 'Assigned', 'Active'].includes(req.body.status) && !doc.approvedBy) {
      doc.approvedBy = req.user.id;
    }
  }
  if (req.body.trainerId !== undefined) doc.trainerId = req.body.trainerId || null;
  if (req.body.adminNotes !== undefined) doc.adminNotes = req.body.adminNotes;
  if (req.body.totalSessions !== undefined) doc.totalSessions = req.body.totalSessions;
  if (req.body.remainingSessions !== undefined) doc.remainingSessions = req.body.remainingSessions;

  await doc.save();

  // If Admin approves/assigns trainer, propagate to linked Pending bookings without a trainer or in Pending state
  if (doc.trainerId || ['Confirmed', 'Assigned', 'Rejected', 'Cancelled'].includes(doc.status)) {
    const bkUpdate = {};
    if (doc.trainerId) bkUpdate.trainerId = doc.trainerId;
    if (doc.status === 'Confirmed' || doc.status === 'Assigned') bkUpdate.status = 'Confirmed';
    if (doc.status === 'Rejected' || doc.status === 'Cancelled') bkUpdate.status = doc.status;
    if (Object.keys(bkUpdate).length > 0) {
      await TrainingBooking.updateMany({ enrollmentId: doc._id, status: 'Pending' }, { $set: bkUpdate });
    }
  }

  if (doc.userId) {
    await createNotification({
      type: 'pt_enrollment',
      title: `Enrollment ${doc.status} (${doc.enrollmentCode})`,
      message: `Your personal training enrollment is now ${doc.status}.`,
      severity: doc.status === 'Rejected' ? 'warning' : 'success',
      link: '/dashboard/personal-training',
      targetUserId: doc.userId,
    });
  }

  const trainer = doc.trainerId ? await Trainer.findById(doc.trainerId).select('name assignedUserId').lean() : null;
  if (trainer?.assignedUserId) {
    await createNotification({
      type: 'pt_enrollment',
      title: `New Client Assigned (${doc.enrollmentCode})`,
      message: `Admin assigned client enrollment ${doc.enrollmentCode} to you.`,
      severity: 'info',
      link: '/trainer/dashboard',
      targetUserId: trainer.assignedUserId,
    });
  }

  const targetEmail = doc.guestInfo?.email || '';
  if (targetEmail && doc.status !== prevStatus) {
    await sendEmail({
      to: targetEmail,
      subject: `Aura Gym Personal Training Update — ${doc.enrollmentCode}`,
      text: `Your training enrollment (${doc.enrollmentCode}) status is now ${doc.status}${trainer ? ` with trainer ${trainer.name}` : ''}.`,
      html: `<p>Your personal training enrollment (<strong>${doc.enrollmentCode}</strong>) is now <strong>${doc.status}</strong>${trainer ? ` with trainer <strong>${trainer.name}</strong>` : ''}.</p>`,
      templateKey: 'pt_enrollment_status',
      relatedModel: 'TrainingEnrollment',
      relatedId: doc._id,
    }).catch(() => {});
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINING_ENROLLMENT_UPDATED',
    targetType: 'TrainingEnrollment',
    targetId: doc._id,
    changes: req.body,
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Enrollment updated cleanly.', doc));
});

export const getAdminBookings = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.trainerId) filter.trainerId = String(req.query.trainerId);
  if (req.query.date) filter.sessionDate = String(req.query.date);

  const bookings = await TrainingBooking.find(filter)
    .populate('userId', 'name email phone')
    .populate('trainerId', 'name designation')
    .populate('programId', 'name sessionDurationMinutes')
    .sort({ startAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Training bookings retrieved.', bookings));
});

export const updateAdminBooking = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const booking = await TrainingBooking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');

  const targetTrainerId = req.body.trainerId || booking.trainerId;
  if (req.body.sessionDate && req.body.startTime) {
    const program = await TrainingProgram.findById(booking.programId).lean();
    const validated = await validateTrainerSlot({
      trainerId: targetTrainerId,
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
  }

  if (req.body.trainerId) booking.trainerId = req.body.trainerId;
  if (req.body.status) booking.status = req.body.status;
  if (req.body.adminNotes !== undefined) booking.adminNotes = req.body.adminNotes;
  if (req.body.cancellationReason !== undefined) booking.cancellationReason = req.body.cancellationReason;

  await booking.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'ADMIN_BOOKING_UPDATED',
    targetType: 'TrainingBooking',
    targetId: booking._id,
    changes: req.body,
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Booking updated cleanly.', booking));
});

export const exportAdminBookingsCsv = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const list = await TrainingBooking.find({})
    .populate('userId', 'name email phone')
    .populate('trainerId', 'name')
    .populate('programId', 'name')
    .sort({ startAt: -1 })
    .limit(5000)
    .lean();

  const csv = toCsvDocument(
    ['Booking Code', 'Date (IST)', 'Start', 'End', 'Client Name', 'Client Email', 'Trainer', 'Program', 'Mode', 'Status'],
    list.map((b) => [
      b.bookingCode,
      b.sessionDate,
      b.startTime,
      b.endTime,
      b.userId?.name || b.guestInfo?.name || '',
      b.userId?.email || b.guestInfo?.email || '',
      b.trainerId?.name || '',
      b.programId?.name || '',
      b.trainingType,
      b.status,
    ])
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-gym-training-bookings.csv"');
  res.status(200).send(csv);
});

/* ==================== ATTENDANCE, PROGRESS & REPORTS ==================== */

export const getAdminAttendanceList = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const filter = {};
  if (req.query.trainerId) filter.trainerId = String(req.query.trainerId);
  if (req.query.userId) filter.userId = String(req.query.userId);
  if (req.query.date) filter.sessionDate = String(req.query.date);

  const list = await TrainingAttendance.find(filter)
    .populate('userId', 'name email')
    .populate('trainerId', 'name')
    .populate('bookingId', 'bookingCode sessionDate startTime')
    .sort({ sessionDate: -1, markedAt: -1 })
    .limit(200)
    .lean();

  res.status(200).json(new ApiResponse(200, 'Training attendance retrieved.', list));
});

export const getAdminClientProgressList = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const filter = {};
  if (req.query.trainerId) filter.trainerId = String(req.query.trainerId);
  if (req.query.userId) filter.userId = String(req.query.userId);

  const list = await ClientProgress.find(filter)
    .populate('userId', 'name email')
    .populate('trainerId', 'name')
    .sort({ progressDate: -1 })
    .limit(200)
    .lean();

  res.status(200).json(new ApiResponse(200, 'Client progress retrieved.', list));
});

export const getAdminTrainingReports = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const now = new Date();
  const [
    totalTrainers,
    activeTrainers,
    totalPrograms,
    totalEnrollments,
    completedSessions,
    upcomingSessions,
    cancelledSessions,
    ptPaymentsAgg,
    enrollmentByProgram,
    sessionsByTrainer,
    ptPayments,
  ] = await Promise.all([
    Trainer.countDocuments({}),
    Trainer.countDocuments({ isActive: true }),
    TrainingProgram.countDocuments({ isArchived: { $ne: true } }),
    TrainingEnrollment.countDocuments({}),
    TrainingBooking.countDocuments({ status: 'Completed' }),
    TrainingBooking.countDocuments({ status: { $in: ['Confirmed', 'Assigned', 'Rescheduled'] }, startAt: { $gte: now } }),
    TrainingBooking.countDocuments({ status: 'Cancelled' }),
    Payment.aggregate([
      { $match: { paymentPurpose: 'pt_package', paymentStatus: 'Paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    TrainingEnrollment.aggregate([
      { $group: { _id: '$programId', count: { $sum: 1 } } },
    ]),
    TrainingBooking.aggregate([
      { $match: { status: { $in: ['Completed', 'Confirmed', 'Assigned', 'Rescheduled'] } } },
      { $group: { _id: '$trainerId', sessions: { $sum: 1 } } },
    ]),
    Payment.find({ paymentPurpose: 'pt_package' })
      .populate('userId', 'name email')
      .populate('ptEnrollmentId', 'enrollmentCode status')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Training operations report retrieved.', {
      totalTrainers,
      activeTrainers,
      totalPrograms,
      totalEnrollments,
      completedSessions,
      upcomingSessions,
      cancelledSessions,
      ptRevenue: ptPaymentsAgg[0]?.totalRevenue || 0,
      ptPaidCount: ptPaymentsAgg[0]?.count || 0,
      enrollmentByProgram,
      sessionsByTrainer,
      ptPayments,
    })
  );
});
