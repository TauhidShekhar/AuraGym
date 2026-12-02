import crypto from 'crypto';
import Membership from '../models/Membership.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { sendMembershipActivationEmail } from './emailService.js';
import {
  addCalendarMonthsIST,
  formatISTDate,
  getISTDateParts,
  getRemainingDaysIST,
} from '../utils/dateIST.js';

/**
 * Generates a unique, human-readable Aura Gym membership identifier.
 */
export function generateMembershipId(referenceDate = new Date()) {
  const { year, month, day } = getISTDateParts(referenceDate);
  const yyyymmdd = `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AURA-MEM-${yyyymmdd}-${suffix}`;
}

/**
 * Freezes an immutable snapshot of plan details at purchase/activation time.
 */
export function buildPlanSnapshot(plan, fallbackSnapshot = null) {
  const src = fallbackSnapshot || plan || {};
  return {
    name: src.name || plan?.name || 'Membership Plan',
    slug: src.slug || plan?.slug || 'plan',
    durationMonths: Number(src.durationMonths ?? plan?.durationMonths ?? 1),
    price: Number(src.price ?? plan?.price ?? 0),
    currency: (src.currency || plan?.currency || 'INR').toUpperCase(),
    benefits: Array.isArray(plan?.benefits)
      ? [...plan.benefits]
      : Array.isArray(src.benefits)
        ? [...src.benefits]
        : [],
  };
}

/**
 * Derives authoritative membership status using backend state and server time.
 */
export function computeEffectiveMembershipStatus(membership, now = new Date()) {
  if (!membership) return null;
  if (membership.status === 'Cancelled') return 'Cancelled';
  if (membership.status === 'Suspended') return 'Suspended';
  if (membership.status === 'Pending') return 'Pending';

  const endMs = new Date(membership.endDate).getTime();
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (Number.isNaN(endMs) || endMs < nowMs) {
    return 'Expired';
  }
  return 'Active';
}

/**
 * Persists status='Expired' for any Active memberships whose endDate is past server time.
 */
export async function syncExpiredMemberships({ userId = null, now = new Date(), session = null } = {}) {
  const filter = {
    status: 'Active',
    endDate: { $lt: now },
  };
  if (userId) {
    filter.userId = userId;
  }

  const res = await Membership.updateMany(filter, { $set: { status: 'Expired' } }, session ? { session } : {});
  return { expiredCount: res.modifiedCount || 0 };
}

/**
 * Calculates [startDate, endDate] in Asia/Kolkata calendar months.
 * If the member currently holds an Active membership (endDate >= now),
 * the new term queues cleanly right after the latest Active membership's endDate.
 */
export async function calculateRenewalDates({ userId, durationMonths, now = new Date(), session = null }) {
  const refNow = now instanceof Date ? now : new Date(now);
  await syncExpiredMemberships({ userId, now: refNow, session });

  const query = Membership.findOne({
    userId,
    status: 'Active',
    endDate: { $gte: refNow },
  }).sort({ endDate: -1 });
  if (session) query.session(session);
  const latestActive = await query.lean();

  if (latestActive) {
    const startDate = new Date(new Date(latestActive.endDate).getTime() + 1);
    const endDate = addCalendarMonthsIST(startDate, durationMonths);
    return {
      startDate,
      endDate,
      isQueued: true,
      chainedFromMembershipId: latestActive.membershipId,
    };
  }

  const startDate = new Date(refNow);
  const endDate = addCalendarMonthsIST(startDate, durationMonths);
  return {
    startDate,
    endDate,
    isQueued: false,
    chainedFromMembershipId: null,
  };
}

/**
 * Idempotently activates a new Membership document strictly from a Paid Payment record.
 * Pending, Failed, or Refunded payments are rejected and never grant access.
 */
export async function activateMembershipFromVerifiedPayment({
  paymentId,
  now = new Date(),
  sendEmail = true,
  session = null,
}) {
  const paymentQuery = Payment.findById(paymentId);
  if (session) paymentQuery.session(session);
  const payment = await paymentQuery;
  if (!payment) {
    throw new ApiError(404, 'Payment record not found.');
  }

  if (payment.paymentStatus !== 'Paid') {
    throw new ApiError(400, 'Membership can only be activated after payment is verified as Paid.');
  }

  const existingQuery = Membership.findOne({ paymentId: payment._id });
  if (session) existingQuery.session(session);
  const existing = await existingQuery;
  if (existing) {
    if (!payment.membershipId || String(payment.membershipId) !== String(existing._id)) {
      payment.membershipId = existing._id;
      await payment.save(session ? { session } : {});
    }
    return {
      created: false,
      membership: existing,
      isQueued: new Date(existing.startDate).getTime() > new Date(now).getTime(),
      chainedFromMembershipId: null,
    };
  }

  const planQuery = MembershipPlan.findById(payment.planId);
  if (session) planQuery.session(session);
  const plan = await planQuery.lean();
  const planSnapshot = buildPlanSnapshot(plan, payment.planSnapshot);

  const { startDate, endDate, isQueued, chainedFromMembershipId } = await calculateRenewalDates({
    userId: payment.userId,
    durationMonths: planSnapshot.durationMonths,
    now,
    session,
  });

  let membership;
  try {
    const docPayload = {
      membershipId: generateMembershipId(now),
      userId: payment.userId,
      planId: payment.planId,
      planSnapshot,
      amountPaid: payment.amount,
      currency: payment.currency || planSnapshot.currency,
      startDate,
      endDate,
      status: 'Active',
      paymentId: payment._id,
    };
    if (session) {
      const [createdDoc] = await Membership.create([docPayload], { session });
      membership = createdDoc;
    } else {
      membership = await Membership.create(docPayload);
    }
  } catch (err) {
    // Handle rare concurrent verification race cleanly via partial unique paymentId index
    if (err?.code === 11000) {
      const winnerQuery = Membership.findOne({ paymentId: payment._id });
      if (session) winnerQuery.session(session);
      const winner = await winnerQuery;
      if (winner) {
        if (!payment.membershipId || String(payment.membershipId) !== String(winner._id)) {
          payment.membershipId = winner._id;
          await payment.save(session ? { session } : {});
        }
        return {
          created: false,
          membership: winner,
          isQueued: new Date(winner.startDate).getTime() > new Date(now).getTime(),
          chainedFromMembershipId: null,
        };
      }
    }
    throw err;
  }

  payment.membershipId = membership._id;
  await payment.save(session ? { session } : {});

  if (sendEmail && !session) {
    try {
      const [user, settings] = await Promise.all([
        User.findById(payment.userId).select('name email').lean(),
        WebsiteSettings.findOne({ singletonKey: 'default' }).lean(),
      ]);
      if (user?.email && settings?.notificationSettings?.sendPaymentConfirmations !== false) {
        await sendMembershipActivationEmail({
          to: user.email,
          name: user.name || 'Member',
          membershipId: membership.membershipId,
          planName: planSnapshot.name,
          startDate: formatISTDate(membership.startDate),
          endDate: formatISTDate(membership.endDate),
        });
      }
    } catch (err) {
      console.error('Membership activation email failed:', err.message);
    }
  }

  return {
    created: true,
    membership,
    isQueued,
    chainedFromMembershipId,
  };
}

/**
 * Fetches current running membership, server-computed remaining days, and queued renewals.
 */
export async function getMemberCurrentAndQueuedSummary(userId, now = new Date()) {
  await syncExpiredMemberships({ userId, now });

  const [running, queuedList, latestFallback] = await Promise.all([
    Membership.findOne({
      userId,
      status: 'Active',
      startDate: { $lte: now },
      endDate: { $gte: now },
    })
      .sort({ endDate: 1 })
      .lean(),
    Membership.find({
      userId,
      status: 'Active',
      startDate: { $gt: now },
    })
      .sort({ startDate: 1 })
      .lean(),
    Membership.findOne({
      userId,
      status: { $in: ['Active', 'Expired'] },
    })
      .sort({ endDate: -1 })
      .lean(),
  ]);

  const primary = running || queuedList[0] || latestFallback || null;
  if (!primary) return null;

  const remainingDays =
    primary.status === 'Active' ? getRemainingDaysIST(primary.endDate, now) : 0;

  return {
    ...primary,
    status: computeEffectiveMembershipStatus(primary, now),
    remainingDays,
    queuedRenewals: queuedList,
  };
}
