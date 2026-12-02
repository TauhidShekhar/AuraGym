import { isValidObjectId } from 'mongoose';
import env from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import Payment from '../models/Payment.js';
import TrainingPackage from '../models/TrainingPackage.js';
import TrainingEnrollment from '../models/TrainingEnrollment.js';
import TrainingBooking from '../models/TrainingBooking.js';
import TrainingProgram from '../models/TrainingProgram.js';
import Trainer from '../models/Trainer.js';
import User from '../models/User.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { formatISTDate } from '../utils/dateIST.js';
import { sendEmail } from './emailService.js';
import { createNotification } from './notificationService.js';

export async function createPTPaymentOrderForUser({
  userId,
  packageId,
  enrollmentId = null,
  trainerId = null,
  razorpayClient = null,
  keyIdOverride = '',
}) {
  const client = razorpayClient || getRazorpayClient();
  const keyId = keyIdOverride || env.RAZORPAY_KEY_ID;

  if (!client || !keyId) {
    throw new ApiError(503, 'Razorpay payment gateway credentials are not configured on this server.');
  }
  if (env.NODE_ENV !== 'production' && String(keyId).startsWith('rzp_live_')) {
    throw new ApiError(400, 'Live Razorpay credentials cannot be used in non-production testing.');
  }

  const lookup = isValidObjectId(packageId)
    ? { _id: packageId, isActive: true }
    : { slug: String(packageId || '').trim().toLowerCase(), isActive: true };

  const pkg = await TrainingPackage.findOne(lookup).populate('programId', 'name').lean();
  if (!pkg) {
    throw new ApiError(404, 'Selected training package is not available or inactive.');
  }

  let enrollment = null;
  if (enrollmentId) {
    enrollment = await TrainingEnrollment.findOne({ _id: enrollmentId, userId });
    if (!enrollment) {
      throw new ApiError(404, 'Training enrollment record not found.');
    }
  } else {
    if (!pkg.programId?._id) {
      throw new ApiError(400, 'Training package must be linked to an enrollment or program.');
    }
    enrollment = await TrainingEnrollment.create({
      userId,
      programId: pkg.programId._id,
      packageId: pkg._id,
      trainerId: trainerId || null,
      trainingType: pkg.trainingType || 'One-to-One',
      status: 'Awaiting Payment',
      totalSessions: pkg.sessionCount,
      remainingSessions: 0,
      priceQuoted: pkg.discountPrice && pkg.discountPrice < pkg.price ? pkg.discountPrice : pkg.price,
    });
  }

  let trainerDoc = null;
  const resolvedTrainerId = trainerId || enrollment.trainerId;
  if (resolvedTrainerId) {
    trainerDoc = await Trainer.findById(resolvedTrainerId).select('name').lean();
  }

  const effectivePrice =
    typeof pkg.discountPrice === 'number' && pkg.discountPrice > 0 && pkg.discountPrice < pkg.price
      ? pkg.discountPrice
      : Number(pkg.price);

  if (!Number.isFinite(effectivePrice) || effectivePrice <= 0) {
    throw new ApiError(400, 'Invalid training package price.');
  }

  const currency = (pkg.currency || 'INR').toUpperCase();
  const amountPaise = Math.round(effectivePrice * 100);
  const receipt = `aurapt_${String(userId).slice(-6)}_${Date.now()}`;

  let rzpOrder;
  try {
    rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency,
      receipt,
      notes: {
        paymentPurpose: 'pt_package',
        userId: String(userId),
        packageId: String(pkg._id),
        enrollmentId: String(enrollment._id),
      },
    });
  } catch (err) {
    throw new ApiError(502, `Payment gateway order error: ${err?.error?.description || err?.message}`);
  }

  if (!rzpOrder?.id) {
    throw new ApiError(502, 'Payment gateway returned an invalid order response.');
  }

  const payment = await Payment.create({
    paymentPurpose: 'pt_package',
    userId,
    ptPackageId: pkg._id,
    ptEnrollmentId: enrollment._id,
    ptSnapshot: {
      name: pkg.name,
      slug: pkg.slug,
      trainingType: pkg.trainingType,
      sessionCount: pkg.sessionCount,
      validityDays: pkg.validityDays,
      price: effectivePrice,
      currency,
      programName: pkg.programId?.name || '',
      trainerName: trainerDoc?.name || '',
    },
    amount: effectivePrice,
    currency,
    razorpayOrderId: rzpOrder.id,
    paymentStatus: 'Created',
  });

  if (!enrollment.paymentId) {
    enrollment.paymentId = payment._id;
    enrollment.packageId = pkg._id;
    enrollment.priceQuoted = effectivePrice;
    if (enrollment.status === 'Pending') {
      enrollment.status = 'Awaiting Payment';
    }
    await enrollment.save();
  }

  return {
    paymentRecordId: payment._id,
    orderId: rzpOrder.id,
    amount: effectivePrice,
    amountPaise,
    currency,
    keyId,
    enrollmentId: enrollment._id,
    enrollmentCode: enrollment.enrollmentCode,
    package: {
      id: pkg._id,
      name: pkg.name,
      slug: pkg.slug,
      trainingType: pkg.trainingType,
      sessionCount: pkg.sessionCount,
      validityDays: pkg.validityDays,
      price: effectivePrice,
    },
  };
}

export async function activatePTEnrollmentFromVerifiedPayment({
  paymentId,
  now = new Date(),
  session = null,
}) {
  const payQuery = Payment.findById(paymentId);
  if (session) payQuery.session(session);
  const payment = await payQuery;
  if (!payment || payment.paymentStatus !== 'Paid') {
    throw new ApiError(400, 'Verified Paid PT payment is required.');
  }

  let enrollment = null;
  if (payment.ptEnrollmentId) {
    const enrQ = TrainingEnrollment.findById(payment.ptEnrollmentId);
    if (session) enrQ.session(session);
    enrollment = await enrQ;
  }

  const pkgQ = TrainingPackage.findById(payment.ptPackageId).lean();
  if (session) pkgQ.session(session);
  const pkg = await pkgQ;

  const sessionCount = pkg?.sessionCount || payment.ptSnapshot?.sessionCount || 1;
  const validityDays = pkg?.validityDays || payment.ptSnapshot?.validityDays || 30;
  const startDate = now;
  const endDate = new Date(startDate.getTime() + validityDays * 24 * 60 * 60 * 1000);

  if (enrollment && ['Active', 'Confirmed', 'Assigned'].includes(enrollment.status) && String(enrollment.paymentId) === String(payment._id) && enrollment.totalSessions > 0) {
    return { created: false, enrollment, membership: null, isQueued: false };
  }

  if (enrollment) {
    enrollment.status = enrollment.trainerId ? 'Assigned' : 'Active';
    enrollment.totalSessions = sessionCount;
    enrollment.remainingSessions = Math.max(0, sessionCount - (enrollment.completedSessions || 0));
    enrollment.startDate = enrollment.startDate || startDate;
    enrollment.endDate = enrollment.endDate || endDate;
    enrollment.paymentId = payment._id;
    enrollment.priceQuoted = payment.amount;
    await enrollment.save(session ? { session } : undefined);
  } else {
    const fallbackProg = pkg?.programId || (await TrainingProgram.findOne({ isActive: true }).select('_id').lean())?._id;
    const docs = await TrainingEnrollment.create(
      [
        {
          userId: payment.userId,
          programId: fallbackProg,
          packageId: payment.ptPackageId,
          trainingType: pkg?.trainingType || 'One-to-One',
          status: 'Active',
          totalSessions: sessionCount,
          remainingSessions: sessionCount,
          startDate,
          endDate,
          priceQuoted: payment.amount,
          paymentId: payment._id,
        },
      ],
      session ? { session } : undefined
    );
    enrollment = Array.isArray(docs) ? docs[0] : docs;
    payment.ptEnrollmentId = enrollment._id;
    await payment.save(session ? { session } : undefined);
  }

  // Confirm any linked bookings awaiting payment for this enrollment
  await TrainingBooking.updateMany(
    { enrollmentId: enrollment._id, status: 'Awaiting Payment' },
    { $set: { status: 'Confirmed' } },
    session ? { session } : undefined
  );

  return { created: true, enrollment, membership: null, isQueued: false };
}

export async function dispatchPostPTPaymentEmails({ payment, enrollment }) {
  try {
    const [user, settings] = await Promise.all([
      User.findById(payment.userId).select('name email').lean(),
      WebsiteSettings.findOne({ singletonKey: 'default' }).lean(),
    ]);
    const pkgName = payment.ptSnapshot?.name || 'Personal Training Package';

    await createNotification({
      type: 'pt_payment',
      title: 'Personal Training Payment Verified',
      message: `${user?.name || 'Member'} purchased ${pkgName} (₹${payment.amount})`,
      severity: 'success',
      link: '/admin/trainers',
      metadata: { orderId: payment.razorpayOrderId, enrollmentCode: enrollment?.enrollmentCode },
    });

    if (user?._id) {
      await createNotification({
        type: 'pt_payment',
        title: 'Training Package Activated',
        message: `Your ${pkgName} (${enrollment?.totalSessions || 0} sessions) is active until ${formatISTDate(enrollment?.endDate)}.`,
        severity: 'success',
        link: '/dashboard/personal-training',
        targetUserId: user._id,
      });
    }

    if (user?.email && settings?.notificationSettings?.sendPaymentConfirmations !== false) {
      await sendEmail({
        to: user.email,
        subject: `Aura Gym Personal Training Receipt — ${pkgName}`,
        text: `Hi ${user.name || 'Member'},\n\nYour payment of INR ${payment.amount} for ${pkgName} is confirmed.\nEnrollment: ${enrollment?.enrollmentCode || 'Active'}\nSessions: ${enrollment?.totalSessions || 0}\nOrder ID: ${payment.razorpayOrderId}`,
        html: `<p>Hi ${user.name || 'Member'},</p><p>Your payment of <strong>₹${payment.amount}</strong> for <strong>${pkgName}</strong> is confirmed.</p><p>Enrollment: ${enrollment?.enrollmentCode || 'Active'}<br/>Sessions: ${enrollment?.totalSessions || 0}<br/>Valid Until: ${formatISTDate(enrollment?.endDate)}</p>`,
        templateKey: 'pt_payment_receipt',
        relatedModel: 'Payment',
        relatedId: payment._id,
      });
    }
  } catch (err) {
    console.warn('PT post-payment notification failed:', err?.message || err);
  }
}
