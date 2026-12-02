import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
import TrainerCategory from '../models/TrainerCategory.js';
import TrainingProgram from '../models/TrainingProgram.js';
import TrainingPackage from '../models/TrainingPackage.js';
import TrainerAvailability, { DEFAULT_WEEKLY_SCHEDULE } from '../models/TrainerAvailability.js';
import TrainingEnrollment from '../models/TrainingEnrollment.js';
import TrainingBooking from '../models/TrainingBooking.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected, isValidObjectId } from '../utils/dbHelpers.js';
import { autoSelectTrainerForProgram, getAvailableSlotsForTrainer, validateTrainerSlot } from '../services/trainingScheduleService.js';
import { createNotification } from '../services/notificationService.js';
import { sendEmail } from '../services/emailService.js';

async function resolveOptionalUser(req) {
  try {
    const token = req.cookies?.aura_access_token;
    if (!token || !env.JWT_SECRET) return null;
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub).select('name email phone role isActive').lean();
    if (!user || !user.isActive) return null;
    return user;
  } catch {
    return null;
  }
}

export const getPublicTrainerCategories = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const categories = await TrainerCategory.find({ isActive: true })
    .sort({ displayOrder: 1, name: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Trainer categories retrieved.', categories));
});

export const getPublicTrainerBySlug = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { slugOrId } = req.params;
  const query = isValidObjectId(slugOrId)
    ? { _id: slugOrId, isActive: true }
    : { slug: String(slugOrId).trim().toLowerCase(), isActive: true };

  const trainer = await Trainer.findOne(query).lean();
  if (!trainer) {
    throw new ApiError(404, 'Trainer profile not found.');
  }

  const [programs, availability, packages] = await Promise.all([
    TrainingProgram.find({
      isActive: true,
      isArchived: { $ne: true },
      $or: [{ assignedTrainers: trainer._id }, { name: { $in: trainer.programs || [] } }],
    })
      .sort({ featured: -1, displayOrder: 1 })
      .lean(),
    TrainerAvailability.findOne({ trainerId: trainer._id }).lean(),
    TrainingPackage.find({
      isActive: true,
      $or: [{ eligibleTrainers: trainer._id }, { eligibleTrainers: { $size: 0 } }],
    })
      .sort({ displayOrder: 1 })
      .lean(),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Trainer profile retrieved.', {
      trainer,
      programs,
      packages,
      availability: availability || {
        trainerId: trainer._id,
        weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
        slotDurationMinutes: 60,
        unavailableDates: [],
        isAcceptingBookings: true,
        timezone: 'Asia/Kolkata',
      },
    })
  );
});

export const getPublicTrainingPrograms = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const filter = { isActive: true, isArchived: { $ne: true } };
  if (req.query.category) filter.category = String(req.query.category).trim();
  if (req.query.level) filter.fitnessLevel = String(req.query.level).trim();
  if (req.query.mode) filter.availableModes = String(req.query.mode).trim();
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { shortDescription: rx }, { category: rx }];
  }

  const programs = await TrainingProgram.find(filter)
    .populate('assignedTrainers', 'name slug designation image specialization experienceYears isActive')
    .sort({ featured: -1, displayOrder: 1, createdAt: 1 })
    .lean();

  const cleaned = programs.map((p) => ({
    ...p,
    assignedTrainers: Array.isArray(p.assignedTrainers)
      ? p.assignedTrainers.filter((t) => t && t.isActive !== false)
      : [],
  }));

  res.status(200).json(new ApiResponse(200, 'Training programs retrieved.', cleaned));
});

export const getPublicTrainingProgramBySlug = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { slugOrId } = req.params;
  const query = isValidObjectId(slugOrId)
    ? { _id: slugOrId, isActive: true, isArchived: { $ne: true } }
    : { slug: String(slugOrId).trim().toLowerCase(), isActive: true, isArchived: { $ne: true } };

  const program = await TrainingProgram.findOne(query)
    .populate('assignedTrainers', 'name slug designation image specialization experienceYears certifications availability isActive')
    .lean();

  if (!program) {
    throw new ApiError(404, 'Training program not found.');
  }

  const packages = await TrainingPackage.find({
    isActive: true,
    $or: [{ programId: program._id }, { programId: null }],
  })
    .sort({ displayOrder: 1 })
    .lean();

  res.status(200).json(
    new ApiResponse(200, 'Training program details retrieved.', {
      program: {
        ...program,
        assignedTrainers: (program.assignedTrainers || []).filter((t) => t && t.isActive !== false),
      },
      packages,
    })
  );
});

export const getPublicTrainingPackages = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const filter = { isActive: true };
  if (req.query.programId && isValidObjectId(req.query.programId)) {
    filter.$or = [{ programId: req.query.programId }, { programId: null }];
  }
  const packages = await TrainingPackage.find(filter)
    .populate('programId', 'name slug category')
    .sort({ displayOrder: 1, price: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Training packages retrieved.', packages));
});

export const getTrainerAvailableSlots = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const dateStr = String(req.query.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new ApiError(400, 'Query param date=YYYY-MM-DD is required.');
  }
  const durationMinutes = req.query.durationMinutes ? Number(req.query.durationMinutes) : null;
  const slotsInfo = await getAvailableSlotsForTrainer({
    trainerId: req.params.id,
    dateStr,
    durationMinutes,
  });
  res.status(200).json(new ApiResponse(200, 'Available slots retrieved.', slotsInfo));
});

export const submitPublicEnrollmentRequest = asyncHandler(async (req, res) => {
  ensureDbConnected();
  if (req.body.website && req.body.website.trim().length > 0) {
    throw new ApiError(400, 'Submission rejected by spam protection.');
  }

  const [authUser, settings, program] = await Promise.all([
    resolveOptionalUser(req),
    WebsiteSettings.findOne({ singletonKey: 'default' }).lean(),
    TrainingProgram.findOne({ _id: req.body.programId, isActive: true, isArchived: { $ne: true } }).lean(),
  ]);

  if (!program) {
    throw new ApiError(404, 'Selected training program is unavailable.');
  }

  const trainingCfg = settings?.trainingSettings || {};
  if (!authUser && trainingCfg.allowGuestEnrollment === false) {
    throw new ApiError(401, 'Please sign in to submit a personal training enrollment.');
  }

  const clientName = (authUser?.name || req.body.name || '').trim();
  const clientEmail = (authUser?.email || req.body.email || '').trim().toLowerCase();
  const clientPhone = (authUser?.phone || req.body.phone || '').trim();
  if (!clientName || !clientEmail) {
    throw new ApiError(400, 'Full name and email address are required.');
  }

  let pkg = null;
  if (req.body.packageId) {
    pkg = await TrainingPackage.findOne({ _id: req.body.packageId, isActive: true }).lean();
    if (!pkg) throw new ApiError(404, 'Selected training package is unavailable.');
  }

  const trainingType = req.body.trainingType || 'One-to-One';
  if (Array.isArray(program.availableModes) && program.availableModes.length > 0 && !program.availableModes.includes(trainingType)) {
    throw new ApiError(400, `${trainingType} mode is not enabled for ${program.name}.`);
  }

  let chosenTrainer = null;
  if (req.body.trainerId) {
    chosenTrainer = await Trainer.findOne({ _id: req.body.trainerId, isActive: true }).lean();
    if (!chosenTrainer) throw new ApiError(404, 'Selected trainer is unavailable.');
  } else if (req.body.autoAssignTrainer && trainingCfg.autoAssignTrainerEnabled !== false) {
    chosenTrainer = await autoSelectTrainerForProgram(
      program,
      req.body.sessionDate || null,
      req.body.startTime || null,
      program.sessionDurationMinutes || 60
    );
  }

  // Validate requested initial booking slot if sessionDate + startTime + trainer present
  let validatedSlot = null;
  if (req.body.sessionDate && req.body.startTime && chosenTrainer) {
    validatedSlot = await validateTrainerSlot({
      trainerId: chosenTrainer._id,
      sessionDate: req.body.sessionDate,
      startTime: req.body.startTime,
      durationMinutes: program.sessionDurationMinutes || 60,
      trainingType,
      maxCapacity: program.maxCapacity || 1,
    });
  }

  const requiresApproval = trainingCfg.requireEnrollmentApproval !== false;
  const priceQuoted = pkg
    ? pkg.discountPrice && pkg.discountPrice < pkg.price
      ? pkg.discountPrice
      : pkg.price
    : program.discountPrice && program.discountPrice < program.price
      ? program.discountPrice
      : program.price;

  const initialStatus =
    pkg && Number(priceQuoted) > 0
      ? 'Awaiting Payment'
      : requiresApproval
      ? 'Pending'
      : chosenTrainer
      ? 'Assigned'
      : 'Confirmed';

  const enrollment = await TrainingEnrollment.create({
    userId: authUser?._id || null,
    guestInfo: { name: clientName, email: clientEmail, phone: clientPhone },
    programId: program._id,
    packageId: pkg?._id || null,
    trainerId: chosenTrainer?._id || null,
    trainingType,
    preferredDays: req.body.preferredDays || [],
    preferredTime: req.body.preferredTime || req.body.startTime || '',
    preferredStartDate: req.body.preferredStartDate ? new Date(req.body.preferredStartDate) : null,
    fitnessGoal: req.body.fitnessGoal || '',
    previousExperience: req.body.previousExperience || '',
    notes: req.body.notes || '',
    healthConsentAccepted: Boolean(req.body.healthConsentAccepted),
    optionalHealthNote: req.body.healthConsentAccepted ? req.body.optionalHealthNote || '' : '',
    status: initialStatus,
    requiresApproval,
    totalSessions: pkg?.sessionCount || 0,
    remainingSessions: pkg ? 0 : 0, // Credited after payment or approval
    priceQuoted: Number(priceQuoted || 0),
  });

  let initialBooking = null;
  if (validatedSlot && chosenTrainer) {
    initialBooking = await TrainingBooking.create({
      enrollmentId: enrollment._id,
      userId: authUser?._id || null,
      guestInfo: { name: clientName, email: clientEmail, phone: clientPhone },
      trainerId: chosenTrainer._id,
      programId: program._id,
      trainingType,
      sessionDate: validatedSlot.sessionDate,
      startTime: validatedSlot.startTime,
      endTime: validatedSlot.endTime,
      durationMinutes: validatedSlot.durationMinutes,
      startAt: validatedSlot.startAt,
      endAt: validatedSlot.endAt,
      status: initialStatus === 'Awaiting Payment' ? 'Awaiting Payment' : requiresApproval ? 'Pending' : 'Confirmed',
      memberNotes: req.body.notes || '',
    });
  }

  // Notifications (Admin + Trainer + Member if logged in)
  await createNotification({
    type: 'pt_enrollment',
    title: `New Training Enrollment (${enrollment.enrollmentCode})`,
    message: `${clientName} requested ${program.name}${chosenTrainer ? ` with ${chosenTrainer.name}` : ''}.`,
    severity: 'info',
    link: '/admin/trainers',
    metadata: { enrollmentId: String(enrollment._id), programName: program.name },
  });

  if (chosenTrainer?.assignedUserId) {
    await createNotification({
      type: 'pt_booking',
      title: 'New Client Training Request',
      message: `${clientName} requested ${program.name}${initialBooking ? ` on ${initialBooking.sessionDate} at ${initialBooking.startTime} IST` : ''}.`,
      severity: 'info',
      link: '/trainer/dashboard',
      targetUserId: chosenTrainer.assignedUserId,
    });
  }

  // Fail-safe email notification to client and admin
  await sendEmail({
    to: clientEmail,
    subject: `Aura Gym Personal Training Request — ${enrollment.enrollmentCode}`,
    text: `Hi ${clientName},\n\nWe received your training request for ${program.name}.\nReference: ${enrollment.enrollmentCode}\nStatus: ${enrollment.status}${chosenTrainer ? `\nTrainer: ${chosenTrainer.name}` : ''}`,
    html: `<p>Hi ${clientName},</p><p>Your personal training request for <strong>${program.name}</strong> has been saved cleanly.</p><p>Reference: <strong>${enrollment.enrollmentCode}</strong><br/>Status: ${enrollment.status}${chosenTrainer ? `<br/>Trainer: ${chosenTrainer.name}` : ''}</p>`,
    templateKey: 'pt_enrollment_received',
    relatedModel: 'TrainingEnrollment',
    relatedId: enrollment._id,
  }).catch(() => {});

  const adminRecipient = settings?.notificationSettings?.contactRecipientEmail || settings?.email;
  if (adminRecipient && settings?.notificationSettings?.sendContactAlerts !== false) {
    await sendEmail({
      to: adminRecipient,
      subject: `[Aura Gym PT Enrollment] ${enrollment.enrollmentCode} — ${program.name}`,
      text: `Client: ${clientName} (${clientEmail}, ${clientPhone})\nProgram: ${program.name}\nMode: ${trainingType}\nStatus: ${enrollment.status}`,
      html: `<p><strong>New PT Enrollment Request (${enrollment.enrollmentCode})</strong></p><p>Client: ${clientName} (${clientEmail})<br/>Program: ${program.name}<br/>Status: ${enrollment.status}</p>`,
      templateKey: 'pt_enrollment_admin_alert',
      relatedModel: 'TrainingEnrollment',
      relatedId: enrollment._id,
    }).catch(() => {});
  }

  res.status(201).json(
    new ApiResponse(201, 'Training enrollment request submitted cleanly.', {
      enrollment: {
        _id: enrollment._id,
        enrollmentCode: enrollment.enrollmentCode,
        status: enrollment.status,
        priceQuoted: enrollment.priceQuoted,
        programName: program.name,
        trainerName: chosenTrainer?.name || '',
        requiresPayment: initialStatus === 'Awaiting Payment',
        packageId: pkg?._id || null,
      },
      booking: initialBooking,
    })
  );
});
