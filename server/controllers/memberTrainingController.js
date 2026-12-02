import env from '../config/env.js';
import Trainer from '../models/Trainer.js';
import TrainingProgram from '../models/TrainingProgram.js';
import TrainingPackage from '../models/TrainingPackage.js';
import TrainingEnrollment from '../models/TrainingEnrollment.js';
import TrainingBooking from '../models/TrainingBooking.js';
import TrainingAttendance from '../models/TrainingAttendance.js';
import WorkoutPlan from '../models/WorkoutPlan.js';
import ClientProgress from '../models/ClientProgress.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected } from '../utils/dbHelpers.js';
import { validateTrainerSlot } from '../services/trainingScheduleService.js';
import { createPTPaymentOrderForUser } from '../services/trainingPaymentService.js';
import { createNotification } from '../services/notificationService.js';
import { sendEmail } from '../services/emailService.js';

function getTestInjectedClient(req) {
  if (env.NODE_ENV === 'test' && req.app?.locals?.razorpayClient) {
    return {
      client: req.app.locals.razorpayClient,
      keyId: req.app.locals.razorpayKeyId || env.RAZORPAY_KEY_ID,
    };
  }
  return { client: null, keyId: env.RAZORPAY_KEY_ID };
}

export const getMemberPersonalTrainingOverview = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const userId = req.user.id;
  const userEmail = String(req.user.email || '').toLowerCase();

  // Auto-link any prior guest submissions made with the member's verified account email
  if (userEmail) {
    await Promise.all([
      TrainingEnrollment.updateMany({ userId: null, 'guestInfo.email': userEmail }, { $set: { userId } }),
      TrainingBooking.updateMany({ userId: null, 'guestInfo.email': userEmail }, { $set: { userId } }),
    ]).catch(() => {});
  }

  const [enrollments, bookings, workoutPlans, attendance, progress, payments, notifications, settings] = await Promise.all([
    TrainingEnrollment.find({ userId })
      .populate('programId', 'name slug category sessionDurationMinutes availableModes image')
      .populate('packageId', 'name sessionCount validityDays price discountPrice trainingType')
      .populate('trainerId', 'name slug designation image specialization')
      .sort({ createdAt: -1 })
      .lean(),
    TrainingBooking.find({ userId })
      .populate('trainerId', 'name slug designation image specialization')
      .populate('programId', 'name slug')
      .sort({ startAt: 1 })
      .lean(),
    WorkoutPlan.find({ userId })
      .populate('trainerId', 'name designation image')
      .populate('programId', 'name')
      .sort({ status: 1, createdAt: -1 })
      .lean(),
    TrainingAttendance.find({ userId })
      .populate('trainerId', 'name')
      .populate('bookingId', 'bookingCode sessionDate startTime endTime')
      .sort({ sessionDate: -1 })
      .lean(),
    ClientProgress.find({ userId })
      .populate('trainerId', 'name designation')
      .sort({ progressDate: -1 })
      .lean(),
    Payment.find({ userId, paymentPurpose: 'pt_package' })
      .populate('ptPackageId', 'name sessionCount validityDays')
      .populate('ptEnrollmentId', 'enrollmentCode status')
      .sort({ createdAt: -1 })
      .lean(),
    Notification.find({ targetUserId: userId }).sort({ createdAt: -1 }).limit(25).lean(),
    WebsiteSettings.findOne({ singletonKey: 'default' }).select('trainingSettings').lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Member personal training overview retrieved.', {
      enrollments,
      bookings,
      workoutPlans,
      attendance,
      progress,
      payments,
      notifications: notifications.map((n) => ({
        ...n,
        isRead: Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === String(userId)),
      })),
      policy: settings?.trainingSettings || {},
    })
  );
});

export const createMemberPTSessionBooking = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const userId = req.user.id;
  const { enrollmentId, programId, trainerId, trainingType, sessionDate, startTime, memberNotes } = req.body;

  const program = await TrainingProgram.findOne({ _id: programId, isActive: true, isArchived: { $ne: true } }).lean();
  if (!program) {
    throw new ApiError(404, 'Selected training program is unavailable.');
  }

  let enrollment = null;
  if (enrollmentId) {
    enrollment = await TrainingEnrollment.findOne({ _id: enrollmentId, userId });
    if (!enrollment) throw new ApiError(404, 'Training enrollment not found.');
    if (['Cancelled', 'Rejected', 'Completed'].includes(enrollment.status)) {
      throw new ApiError(400, `Cannot book sessions on a ${enrollment.status} enrollment.`);
    }
    if (enrollment.totalSessions > 0 && enrollment.remainingSessions <= 0) {
      throw new ApiError(400, 'No remaining session credits on this training package.');
    }
    if (enrollment.endDate && new Date(enrollment.endDate).getTime() < Date.now()) {
      throw new ApiError(400, 'Your training package validity has expired.');
    }
  }

  // Prevent duplicate self-booking for same member at overlapping time
  const validated = await validateTrainerSlot({
    trainerId,
    sessionDate,
    startTime,
    durationMinutes: program.sessionDurationMinutes || 60,
    trainingType: trainingType || enrollment?.trainingType || 'One-to-One',
    maxCapacity: program.maxCapacity || 1,
  });

  const memberConflict = await TrainingBooking.findOne({
    userId,
    status: { $in: ['Pending', 'Confirmed', 'Assigned', 'Rescheduled'] },
    startAt: { $lt: validated.endAt },
    endAt: { $gt: validated.startAt },
  }).lean();
  if (memberConflict) {
    throw new ApiError(409, 'You already have another session booked during this time slot.');
  }

  const booking = await TrainingBooking.create({
    enrollmentId: enrollment?._id || null,
    userId,
    trainerId,
    programId: program._id,
    trainingType: trainingType || enrollment?.trainingType || 'One-to-One',
    sessionDate: validated.sessionDate,
    startTime: validated.startTime,
    endTime: validated.endTime,
    durationMinutes: validated.durationMinutes,
    startAt: validated.startAt,
    endAt: validated.endAt,
    status: enrollment?.status === 'Awaiting Payment' ? 'Awaiting Payment' : 'Confirmed',
    memberNotes: memberNotes || '',
  });

  if (enrollment && enrollment.totalSessions > 0 && enrollment.remainingSessions > 0 && booking.status === 'Confirmed') {
    enrollment.remainingSessions = Math.max(0, enrollment.remainingSessions - 1);
    if (!enrollment.trainerId) enrollment.trainerId = trainerId;
    await enrollment.save();
  }

  if (validated.trainer?.assignedUserId) {
    await createNotification({
      type: 'pt_booking',
      title: `New Session Booked (${booking.bookingCode})`,
      message: `${req.user.name || 'Member'} booked ${program.name} on ${booking.sessionDate} at ${booking.startTime} IST.`,
      severity: 'info',
      link: '/trainer/dashboard',
      targetUserId: validated.trainer.assignedUserId,
    });
  }

  await createNotification({
    type: 'pt_booking',
    title: `PT Session Booked (${booking.bookingCode})`,
    message: `${req.user.name || 'Member'} scheduled a session with ${validated.trainer.name} (${booking.sessionDate} ${booking.startTime} IST).`,
    severity: 'info',
    link: '/admin/trainers',
  });

  if (req.user.email) {
    await sendEmail({
      to: req.user.email,
      subject: `Aura Gym Session Confirmed — ${booking.bookingCode}`,
      text: `Hi ${req.user.name},\n\nYour ${program.name} session with ${validated.trainer.name} is confirmed for ${booking.sessionDate} (${booking.startTime}–${booking.endTime} IST).`,
      html: `<p>Hi ${req.user.name},</p><p>Your <strong>${program.name}</strong> session with <strong>${validated.trainer.name}</strong> is confirmed for <strong>${booking.sessionDate} (${booking.startTime}–${booking.endTime} IST)</strong>.</p>`,
      templateKey: 'pt_booking_confirmed',
      relatedModel: 'TrainingBooking',
      relatedId: booking._id,
    }).catch(() => {});
  }

  res.status(201).json(new ApiResponse(201, 'Training session booked cleanly.', booking));
});

export const updateMemberPTBooking = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const userId = req.user.id;
  const booking = await TrainingBooking.findOne({ _id: req.params.id, userId });
  if (!booking) {
    throw new ApiError(404, 'Booking record not found.');
  }
  if (['Completed', 'Cancelled', 'Rejected'].includes(booking.status)) {
    throw new ApiError(400, `Cannot modify a booking that is already ${booking.status}.`);
  }

  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' }).select('trainingSettings').lean();
  const cfg = settings?.trainingSettings || {};
  const noticeHours = Number(cfg.cancellationNoticeHours ?? 12);
  const hoursRemaining = (new Date(booking.startAt).getTime() - Date.now()) / (1000 * 60 * 60);

  if (req.body.status === 'Cancelled') {
    if (noticeHours > 0 && hoursRemaining < noticeHours) {
      throw new ApiError(
        400,
        `Cancellations must be submitted at least ${noticeHours} hour(s) before session start time.`
      );
    }
    const prevStatus = booking.status;
    booking.status = 'Cancelled';
    booking.cancelledBy = userId;
    booking.cancellationReason = req.body.cancellationReason || 'Cancelled by member';
    await booking.save();

    if (['Confirmed', 'Assigned', 'Rescheduled'].includes(prevStatus) && booking.enrollmentId) {
      await TrainingEnrollment.updateOne(
        { _id: booking.enrollmentId, totalSessions: { $gt: 0 } },
        { $inc: { remainingSessions: 1 } }
      );
    }

    const trainer = await Trainer.findById(booking.trainerId).select('assignedUserId name').lean();
    if (trainer?.assignedUserId) {
      await createNotification({
        type: 'pt_booking',
        title: `Session Cancelled (${booking.bookingCode})`,
        message: `${req.user.name || 'Member'} cancelled the session on ${booking.sessionDate} at ${booking.startTime} IST.`,
        severity: 'warning',
        link: '/trainer/dashboard',
        targetUserId: trainer.assignedUserId,
      });
    }

    return res.status(200).json(new ApiResponse(200, 'Booking cancelled cleanly.', booking));
  }

  if (req.body.sessionDate && req.body.startTime) {
    if (cfg.allowMemberReschedule === false) {
      throw new ApiError(403, 'Member self-rescheduling is disabled by administrator policy.');
    }
    const program = await TrainingProgram.findById(booking.programId).lean();
    const validated = await validateTrainerSlot({
      trainerId: booking.trainerId,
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
    booking.status = 'Rescheduled';
    await booking.save();

    return res.status(200).json(new ApiResponse(200, 'Session rescheduled cleanly.', booking));
  }

  throw new ApiError(400, 'Unsupported booking update request.');
});

export const createMemberPTPaymentOrder = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { client, keyId } = getTestInjectedClient(req);
  const orderData = await createPTPaymentOrderForUser({
    userId: req.user.id,
    packageId: req.body.packageId,
    enrollmentId: req.body.enrollmentId || null,
    trainerId: req.body.trainerId || null,
    razorpayClient: client,
    keyIdOverride: keyId,
  });
  res.status(201).json(new ApiResponse(201, 'Personal training payment order created.', orderData));
});

export const markMemberPTNotificationRead = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await Notification.findOneAndUpdate(
    { _id: req.params.id, targetUserId: req.user.id },
    { $addToSet: { readBy: req.user.id } }
  );
  res.status(200).json(new ApiResponse(200, 'Notification marked as read.'));
});
