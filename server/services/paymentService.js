import crypto from 'crypto';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import Membership from '../models/Membership.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import WebhookEvent from '../models/WebhookEvent.js';
import AuditLog from '../models/AuditLog.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { isValidObjectId } from '../utils/dbHelpers.js';
import { generateSecureToken, hashToken, safeTimingEqual } from '../utils/cryptoHelper.js';
import { formatISTDate } from '../utils/dateIST.js';
import { activateMembershipFromVerifiedPayment } from './membershipService.js';
import {
  activatePTEnrollmentFromVerifiedPayment,
  dispatchPostPTPaymentEmails,
} from './trainingPaymentService.js';
import TrainingEnrollment from '../models/TrainingEnrollment.js';
import TrainingBooking from '../models/TrainingBooking.js';
import {
  sendMembershipActivationEmail,
  sendPaymentConfirmationEmail,
  sendPaymentFailedEmail,
  sendRefundConfirmationEmail,
} from './emailService.js';
import { createAdminNotification } from './notificationService.js';

export function verifyRazorpayCheckoutSignature({
  orderId,
  paymentId,
  signature,
  secret = env.RAZORPAY_KEY_SECRET,
}) {
  if (!orderId || !paymentId || !signature || !secret) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeTimingEqual(expected, signature);
}

export function verifyRazorpayWebhookSignature({
  rawBody,
  signature,
  webhookSecret = env.RAZORPAY_WEBHOOK_SECRET,
}) {
  if (!rawBody || !signature || !webhookSecret) {
    return false;
  }
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');
  return safeTimingEqual(expected, signature);
}

async function runWithOptionalTransaction(workFn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } catch (err) {
    const isStandaloneNoTx =
      err?.code === 20 ||
      err?.codeName === 'IllegalOperation' ||
      String(err?.message || '').includes('Transaction numbers are only allowed');

    if (isStandaloneNoTx) {
      return workFn(null);
    }
    throw err;
  } finally {
    await session.endSession().catch(() => {});
  }
}

async function dispatchPostPaymentEmails({ payment, membership }) {
  try {
    const [user, settings] = await Promise.all([
      User.findById(payment.userId).select('name email').lean(),
      WebsiteSettings.findOne({ singletonKey: 'default' }).lean(),
    ]);

    await createAdminNotification({
      type: 'payment_success',
      title: 'Payment Verified & Membership Active',
      message: `${user?.name || 'Member'} paid ₹${payment.amount} for ${payment.planSnapshot?.name || 'Membership'}`,
      severity: 'success',
      link: '/admin/payments',
      metadata: { orderId: payment.razorpayOrderId, amount: payment.amount },
    });

    if (!user?.email || settings?.notificationSettings?.sendPaymentConfirmations === false) {
      return;
    }

    await sendPaymentConfirmationEmail({
      to: user.email,
      name: user.name || 'Member',
      planName: payment.planSnapshot?.name || 'Membership Plan',
      amount: payment.amount,
      orderId: payment.razorpayOrderId,
      paymentId: payment.razorpayPaymentId || 'Verified',
    });

    if (membership) {
      await sendMembershipActivationEmail({
        to: user.email,
        name: user.name || 'Member',
        membershipId: membership.membershipId,
        planName: membership.planSnapshot?.name || payment.planSnapshot?.name || 'Membership Plan',
        startDate: formatISTDate(membership.startDate),
        endDate: formatISTDate(membership.endDate),
      });
    }
  } catch (err) {
    console.error('Post-payment email dispatch failed:', err.message);
  }
}

async function dispatchPaymentFailedEmail({ payment, reason }) {
  try {
    if (!payment?.userId) return;
    const [user, settings] = await Promise.all([
      User.findById(payment.userId).select('name email').lean(),
      WebsiteSettings.findOne({ singletonKey: 'default' }).lean(),
    ]);

    await createAdminNotification({
      type: 'payment_failed',
      title: 'Payment Attempt Failed',
      message: `${user?.name || 'Member'} payment of ₹${payment.amount} failed (${reason || 'Declined'})`,
      severity: 'warning',
      link: '/admin/payments',
      metadata: { orderId: payment.razorpayOrderId, reason },
    });

    if (
      !user?.email ||
      settings?.notificationSettings?.sendPaymentConfirmations === false ||
      settings?.notificationSettings?.sendPaymentFailedAlerts === false
    ) {
      return;
    }
    await sendPaymentFailedEmail({
      to: user.email,
      name: user.name || 'Member',
      planName: payment.ptSnapshot?.name || payment.planSnapshot?.name || 'Membership Plan',
      amount: payment.amount,
      orderId: payment.razorpayOrderId,
      reason,
    });
  } catch (err) {
    console.error('Payment failure email dispatch failed:', err.message);
  }
}

async function dispatchRefundEmail({ payment, refundAmountINR, refundId, isFullRefund }) {
  try {
    if (!payment?.userId) return;
    const [user, settings] = await Promise.all([
      User.findById(payment.userId).select('name email').lean(),
      WebsiteSettings.findOne({ singletonKey: 'default' }).lean(),
    ]);

    await createAdminNotification({
      type: 'refund',
      title: isFullRefund ? 'Full Refund Processed' : 'Partial Refund Processed',
      message: `₹${refundAmountINR} refunded for ${user?.name || 'Member'} (${payment.razorpayOrderId})`,
      severity: 'warning',
      link: '/admin/payments',
      metadata: { orderId: payment.razorpayOrderId, refundId, refundAmountINR, isFullRefund },
    });

    if (
      !user?.email ||
      settings?.notificationSettings?.sendPaymentConfirmations === false ||
      settings?.notificationSettings?.sendRefundAlerts === false
    ) {
      return;
    }
    await sendRefundConfirmationEmail({
      to: user.email,
      name: user.name || 'Member',
      planName: payment.ptSnapshot?.name || payment.planSnapshot?.name || 'Membership Plan',
      refundAmount: refundAmountINR,
      totalAmount: payment.amount,
      refundId,
      orderId: payment.razorpayOrderId,
      isFullRefund,
    });
  } catch (err) {
    console.error('Refund confirmation email dispatch failed:', err.message);
  }
}

function buildPlanSnapshotForPayment(plan) {
  return {
    name: plan.name,
    slug: plan.slug,
    durationMonths: plan.durationMonths,
    price: plan.price,
    currency: (plan.currency || 'INR').toUpperCase(),
  };
}

/**
 * Fetches trusted plan price from MongoDB, initializes a Razorpay Order on the server,
 * and stores a Payment record with status 'Created'.
 */
export async function createRazorpayOrderForUser({
  userId,
  planId,
  planSlug,
  razorpayClient = null,
  keyIdOverride = '',
}) {
  const client = razorpayClient || getRazorpayClient();
  const keyId = keyIdOverride || env.RAZORPAY_KEY_ID;

  if (!client || !keyId) {
    throw new ApiError(
      503,
      'Razorpay payment gateway credentials are not configured on this server yet.'
    );
  }

  if (env.NODE_ENV !== 'production' && String(keyId).startsWith('rzp_live_')) {
    throw new ApiError(
      400,
      'Live Razorpay credentials cannot be used in non-production testing. Configure rzp_test_ credentials.'
    );
  }

  const lookup = isValidObjectId(planId)
    ? { _id: planId, isActive: true }
    : { slug: String(planSlug || planId || '').trim().toLowerCase(), isActive: true };

  const plan = await MembershipPlan.findOne(lookup).lean();
  if (!plan) {
    throw new ApiError(404, 'Selected membership plan is not available or has been disabled.');
  }

  const amountINR = Number(plan.price);
  if (!Number.isFinite(amountINR) || amountINR <= 0) {
    throw new ApiError(400, 'Selected membership plan has an invalid price configuration.');
  }

  const currency = (plan.currency || 'INR').toUpperCase();
  const amountPaise = Math.round(amountINR * 100);
  const receipt = `aura_${String(userId).slice(-6)}_${Date.now()}`;

  let rzpOrder;
  try {
    rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency,
      receipt,
      notes: {
        userId: String(userId),
        planId: String(plan._id),
        planSlug: plan.slug,
      },
    });
  } catch (err) {
    const gatewayMsg = err?.error?.description || err?.message || 'Unable to initialize Razorpay order.';
    throw new ApiError(502, `Payment gateway order error: ${gatewayMsg}`);
  }

  if (!rzpOrder?.id) {
    throw new ApiError(502, 'Payment gateway returned an invalid order response.');
  }

  const payment = await Payment.create({
    userId,
    planId: plan._id,
    planSnapshot: buildPlanSnapshotForPayment(plan),
    amount: amountINR,
    currency,
    razorpayOrderId: rzpOrder.id,
    paymentStatus: 'Created',
  });

  return {
    paymentRecordId: payment._id,
    orderId: rzpOrder.id,
    amount: amountINR,
    amountPaise,
    currency,
    keyId,
    plan: {
      id: plan._id,
      name: plan.name,
      slug: plan.slug,
      durationMonths: plan.durationMonths,
      price: plan.price,
      currency,
      benefits: plan.benefits || [],
    },
  };
}

/**
 * Verifies Razorpay signature, checks order ownership & gateway amounts,
 * transitions Payment -> Paid idempotently, and activates Membership cleanly.
 */
export async function verifyAndSettleRazorpayPayment({
  userId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  razorpayClient = null,
  keySecret = env.RAZORPAY_KEY_SECRET,
  now = new Date(),
  sendEmail = true,
}) {
  if (!keySecret) {
    throw new ApiError(503, 'Razorpay verification secret is not configured on this server.');
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) {
    throw new ApiError(404, 'Payment order was not found.');
  }

  if (String(payment.userId) !== String(userId)) {
    throw new ApiError(403, 'You are not authorized to verify this payment order.');
  }

  if (payment.paymentStatus === 'Refunded' || payment.paymentStatus === 'Partially Refunded') {
    throw new ApiError(400, 'Cannot activate membership for a refunded payment.');
  }

  const sigValid = verifyRazorpayCheckoutSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    secret: keySecret,
  });

  if (!sigValid) {
    if (payment.paymentStatus === 'Created' || payment.paymentStatus === 'Pending') {
      await Payment.updateOne(
        { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending'] } },
        { $set: { paymentStatus: 'Failed', failureReason: 'Invalid Razorpay signature' } }
      );
    }
    throw new ApiError(400, 'Payment signature verification failed. Payment was rejected.');
  }

  // Idempotent return if webhook or earlier request already settled this payment as Paid
  if (payment.paymentStatus === 'Paid') {
    if (payment.razorpayPaymentId && payment.razorpayPaymentId !== razorpay_payment_id) {
      throw new ApiError(409, 'Order was already verified under a different payment ID.');
    }
    if (payment.paymentPurpose === 'pt_package') {
      const ensuredPt = await activatePTEnrollmentFromVerifiedPayment({ paymentId: payment._id, now });
      return {
        alreadyProcessed: true,
        pendingConfirmation: false,
        payment: await Payment.findById(payment._id).lean(),
        membership: null,
        ptEnrollment: ensuredPt.enrollment?.toObject ? ensuredPt.enrollment.toObject() : ensuredPt.enrollment,
        isQueued: false,
      };
    }
    const ensured = await activateMembershipFromVerifiedPayment({
      paymentId: payment._id,
      now,
      sendEmail: false,
    });
    return {
      alreadyProcessed: true,
      pendingConfirmation: false,
      payment: await Payment.findById(payment._id).lean(),
      membership: ensured.membership.toObject ? ensured.membership.toObject() : ensured.membership,
      isQueued: ensured.isQueued,
    };
  }

  // Server-side gateway check for order, amount, currency, and captured status
  const client = razorpayClient || getRazorpayClient();
  let paymentMethod = payment.paymentMethod || '';

  if (client?.payments?.fetch) {
    let gwPayment;
    try {
      gwPayment = await client.payments.fetch(razorpay_payment_id);
    } catch (err) {
      throw new ApiError(502, `Unable to verify transaction with Razorpay: ${err.message}`);
    }

    if (!gwPayment || gwPayment.order_id !== payment.razorpayOrderId) {
      await Payment.updateOne(
        { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending'] } },
        { $set: { paymentStatus: 'Failed', failureReason: 'Order ID mismatch with payment gateway' } }
      );
      throw new ApiError(400, 'Payment does not belong to the expected Razorpay order.');
    }

    const expectedPaise = Math.round(payment.amount * 100);
    if (
      Number(gwPayment.amount) !== expectedPaise ||
      String(gwPayment.currency || '').toUpperCase() !== payment.currency
    ) {
      await Payment.updateOne(
        { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending'] } },
        { $set: { paymentStatus: 'Failed', failureReason: 'Payment amount or currency mismatch' } }
      );
      throw new ApiError(400, 'Payment amount or currency mismatch detected.');
    }

    paymentMethod = gwPayment.method || paymentMethod;

    if (gwPayment.status === 'authorized' || gwPayment.status === 'created') {
      await Payment.updateOne(
        { _id: payment._id, paymentStatus: 'Created' },
        {
          $set: {
            paymentStatus: 'Pending',
            razorpayPaymentId: razorpay_payment_id,
            paymentMethod,
          },
        }
      );
      return {
        alreadyProcessed: false,
        pendingConfirmation: true,
        payment: await Payment.findById(payment._id).lean(),
        membership: null,
        isQueued: false,
      };
    }

    if (gwPayment.status !== 'captured') {
      await Payment.updateOne(
        { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending'] } },
        {
          $set: {
            paymentStatus: 'Failed',
            razorpayPaymentId: razorpay_payment_id,
            paymentMethod,
            failureReason: gwPayment.error_description || `Gateway status: ${gwPayment.status}`,
          },
        }
      );
      throw new ApiError(400, 'Payment has not been captured by Razorpay.');
    }
  }

  // Atomic transaction (or atomic conditional fallback on standalone MongoDB)
  const settled = await runWithOptionalTransaction(async (session) => {
    const queryOpts = session ? { new: true, session } : { new: true };
    const updatedPayment = await Payment.findOneAndUpdate(
      {
        _id: payment._id,
        paymentStatus: { $in: ['Created', 'Pending', 'Failed'] },
      },
      {
        $set: {
          paymentStatus: 'Paid',
          razorpayPaymentId: razorpay_payment_id,
          paymentMethod,
          failureReason: '',
          verifiedAt: now,
        },
      },
      queryOpts
    );

    if (!updatedPayment) {
      // Another concurrent /verify or /webhook settled first
      const currentPaymentQuery = Payment.findById(payment._id);
      if (session) currentPaymentQuery.session(session);
      const currentPayment = await currentPaymentQuery;
      if (!currentPayment || currentPayment.paymentStatus !== 'Paid') {
        throw new ApiError(409, 'Payment could not be transitioned to Paid state.');
      }
      if (currentPayment.paymentPurpose === 'pt_package') {
        const ensuredPt = await activatePTEnrollmentFromVerifiedPayment({
          paymentId: currentPayment._id,
          now,
          session,
        });
        return {
          newlyActivated: false,
          payment: currentPayment,
          membership: null,
          ptEnrollment: ensuredPt.enrollment,
          isQueued: false,
        };
      }
      const ensured = await activateMembershipFromVerifiedPayment({
        paymentId: currentPayment._id,
        now,
        sendEmail: false,
        session,
      });
      return {
        newlyActivated: false,
        payment: currentPayment,
        membership: ensured.membership,
        ptEnrollment: null,
        isQueued: ensured.isQueued,
      };
    }

    if (updatedPayment.paymentPurpose === 'pt_package') {
      const ptAct = await activatePTEnrollmentFromVerifiedPayment({
        paymentId: updatedPayment._id,
        now,
        session,
      });
      return {
        newlyActivated: ptAct.created,
        payment: updatedPayment,
        membership: null,
        ptEnrollment: ptAct.enrollment,
        isQueued: false,
      };
    }

    const activation = await activateMembershipFromVerifiedPayment({
      paymentId: updatedPayment._id,
      now,
      sendEmail: false,
      session,
    });

    return {
      newlyActivated: activation.created,
      payment: updatedPayment,
      membership: activation.membership,
      ptEnrollment: null,
      isQueued: activation.isQueued,
    };
  });

  if (sendEmail && settled.newlyActivated) {
    if (settled.payment.paymentPurpose === 'pt_package') {
      await dispatchPostPTPaymentEmails({
        payment: settled.payment,
        enrollment: settled.ptEnrollment,
      });
    } else {
      await dispatchPostPaymentEmails({
        payment: settled.payment,
        membership: settled.membership,
      });
    }
  }

  return {
    alreadyProcessed: !settled.newlyActivated,
    pendingConfirmation: false,
    payment: settled.payment.toObject ? settled.payment.toObject() : settled.payment,
    membership: settled.membership?.toObject ? settled.membership.toObject() : settled.membership,
    ptEnrollment: settled.ptEnrollment?.toObject ? settled.ptEnrollment.toObject() : settled.ptEnrollment || null,
    isQueued: Boolean(settled.isQueued),
  };
}

/**
 * Safely marks an unpaid user-owned order as Failed when Razorpay Checkout reports failure.
 * Never mutates Paid or Refunded orders.
 */
export async function markUserPaymentFailed({ userId, razorpay_order_id, razorpay_payment_id, reason }) {
  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) {
    throw new ApiError(404, 'Payment order not found.');
  }
  if (String(payment.userId) !== String(userId)) {
    throw new ApiError(403, 'You are not authorized to update this payment.');
  }

  if (
    payment.paymentStatus === 'Paid' ||
    payment.paymentStatus === 'Refunded' ||
    payment.paymentStatus === 'Partially Refunded'
  ) {
    return payment.toObject();
  }

  const updateFields = {
    paymentStatus: 'Failed',
    failureReason: reason || 'Payment failed or cancelled during checkout.',
  };
  if (razorpay_payment_id && !payment.razorpayPaymentId) {
    updateFields.razorpayPaymentId = razorpay_payment_id;
  }

  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending', 'Failed'] } },
    { $set: updateFields },
    { new: true }
  ).lean();

  if (updated && payment.paymentStatus !== 'Failed') {
    await dispatchPaymentFailedEmail({
      payment: updated,
      reason: updateFields.failureReason,
    });
  }

  return updated || payment.toObject();
}

/**
 * Fetches verified payment + membership details scoped to req.user.id.
 */
export async function getUserOrderStatus({ userId, orderId }) {
  const payment = await Payment.findOne({ razorpayOrderId: orderId }).lean();
  if (!payment) {
    throw new ApiError(404, 'Payment order not found.');
  }
  if (String(payment.userId) !== String(userId)) {
    throw new ApiError(403, 'You are not authorized to access this payment.');
  }

  if (payment.paymentPurpose === 'pt_package') {
    const ptEnrollment = payment.ptEnrollmentId
      ? await TrainingEnrollment.findOne({ _id: payment.ptEnrollmentId, userId })
          .populate('programId', 'name slug')
          .populate('trainerId', 'name designation')
          .lean()
      : null;
    return {
      payment,
      membership: null,
      ptEnrollment: ptEnrollment || null,
    };
  }

  const membership = payment.membershipId
    ? await Membership.findOne({ _id: payment.membershipId, userId }).lean()
    : await Membership.findOne({ paymentId: payment._id, userId }).lean();

  return {
    payment,
    membership: membership || null,
  };
}

/**
 * Atomically claims an exclusive processing lease with a fencing token (`claimToken`).
 * Reclaims Failed events and stale Processing leases whose processingStartedAt exceeded timeoutMs.
 */
export async function claimWebhookLease({
  eventId,
  eventType,
  payloadHash,
  now = new Date(),
  processingTimeoutMs = env.WEBHOOK_PROCESSING_TIMEOUT_MS,
}) {
  const refNow = now instanceof Date ? now : new Date(now);
  const claimToken = generateSecureToken(16);
  const staleCutoff = new Date(refNow.getTime() - processingTimeoutMs);

  try {
    const created = await WebhookEvent.create({
      eventId,
      eventType,
      payloadHash,
      status: 'Processing',
      processingStartedAt: refNow,
      processingToken: claimToken,
      attemptCount: 1,
      processedAt: null,
    });
    return { acquired: true, reclaimed: false, claimToken, doc: created };
  } catch (err) {
    if (err?.code !== 11000) {
      throw err;
    }
  }

  const reclaimedDoc = await WebhookEvent.findOneAndUpdate(
    {
      eventId,
      $or: [
        { status: 'Failed' },
        { status: 'Processing', processingStartedAt: { $lte: staleCutoff } },
        { status: 'Processing', processingStartedAt: null },
      ],
    },
    {
      $set: {
        status: 'Processing',
        eventType,
        payloadHash,
        processingStartedAt: refNow,
        processingToken: claimToken,
        processedAt: null,
      },
      $inc: { attemptCount: 1 },
    },
    { new: true }
  );

  if (reclaimedDoc) {
    return { acquired: true, reclaimed: true, claimToken, doc: reclaimedDoc };
  }

  const currentDoc = await WebhookEvent.findOne({ eventId }).lean();
  return {
    acquired: false,
    reclaimed: false,
    claimToken: null,
    doc: currentDoc,
  };
}

/**
 * Finalizes a webhook lease ONLY if this worker still holds the matching fencing token.
 * Prevents an old/stalled worker from overwriting a newer worker's state or result.
 */
export async function finalizeWebhookLease({
  eventId,
  claimToken,
  status,
  finishedAt = new Date(),
}) {
  if (!eventId || !claimToken) return null;
  return WebhookEvent.findOneAndUpdate(
    {
      eventId,
      status: 'Processing',
      processingToken: claimToken,
    },
    {
      $set: {
        status,
        processedAt: status === 'Failed' ? null : finishedAt,
        processingToken: '',
      },
    },
    { new: true }
  );
}

/**
 * Processes raw-body Razorpay webhook events idempotently via fenced WebhookEvent leases.
 */
export async function processRazorpayWebhook({
  rawBody,
  signature,
  eventIdHeader = '',
  webhookSecret = env.RAZORPAY_WEBHOOK_SECRET,
  processingTimeoutMs = env.WEBHOOK_PROCESSING_TIMEOUT_MS,
  now = new Date(),
  sendEmail = true,
}) {
  if (!webhookSecret) {
    throw new ApiError(503, 'Razorpay webhook secret is not configured.');
  }

  if (!verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret })) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature.');
  }

  const rawString = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  let payload;
  try {
    payload = JSON.parse(rawString);
  } catch {
    throw new ApiError(400, 'Malformed webhook JSON payload.');
  }

  const eventType = String(payload?.event || '').trim();
  if (!eventType) {
    throw new ApiError(400, 'Webhook payload missing event type.');
  }

  const paymentEntity = payload?.payload?.payment?.entity || null;
  const orderEntity = payload?.payload?.order?.entity || null;
  const refundEntity = payload?.payload?.refund?.entity || null;

  const derivedEntityId =
    paymentEntity?.id || refundEntity?.id || orderEntity?.id || payload?.created_at || 'unknown';
  const eventId = String(eventIdHeader || payload?.id || `${eventType}:${derivedEntityId}`).trim();
  const payloadHash = hashToken(rawString);

  const lease = await claimWebhookLease({
    eventId,
    eventType,
    payloadHash,
    now,
    processingTimeoutMs,
  });

  if (!lease.acquired) {
    const existingStatus = lease.doc?.status || 'Processed';
    return {
      duplicate: true,
      eventId,
      eventType,
      status: existingStatus,
      inProgress: existingStatus === 'Processing',
      message:
        existingStatus === 'Processing'
          ? 'Webhook event is currently being processed by another worker.'
          : 'Duplicate webhook event ignored.',
    };
  }

  const { claimToken } = lease;

  try {
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const rzpOrderId = paymentEntity?.order_id || orderEntity?.id;
      const rzpPaymentId = paymentEntity?.id || '';
      if (!rzpOrderId) {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
        };
      }

      const payment = await Payment.findOne({ razorpayOrderId: rzpOrderId });
      if (!payment) {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
        };
      }

      if (paymentEntity) {
        const expectedPaise = Math.round(payment.amount * 100);
        const gwAmount = Number(paymentEntity.amount);
        const gwCurrency = String(paymentEntity.currency || '').toUpperCase();
        if (gwAmount !== expectedPaise || gwCurrency !== payment.currency) {
          await Payment.updateOne(
            { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending'] } },
            { $set: { paymentStatus: 'Failed', failureReason: 'Webhook amount/currency mismatch' } }
          );
          const finalized = await finalizeWebhookLease({
            eventId,
            claimToken,
            status: 'Failed',
            finishedAt: new Date(),
          });
          return {
            duplicate: false,
            leaseLost: !finalized,
            eventId,
            eventType,
            status: finalized ? 'Failed' : 'Superseded',
          };
        }
      }

      // Check lease still held right before settlement mutation
      const stillOwner = await WebhookEvent.exists({
        eventId,
        status: 'Processing',
        processingToken: claimToken,
      });
      if (!stillOwner) {
        return { duplicate: false, leaseLost: true, eventId, eventType, status: 'Superseded' };
      }

      const settled = await runWithOptionalTransaction(async (session) => {
        const opts = session ? { new: true, session } : { new: true };
        const updatedPayment = await Payment.findOneAndUpdate(
          { _id: payment._id, paymentStatus: { $in: ['Created', 'Pending', 'Failed'] } },
          {
            $set: {
              paymentStatus: 'Paid',
              ...(rzpPaymentId ? { razorpayPaymentId: rzpPaymentId } : {}),
              paymentMethod: paymentEntity?.method || payment.paymentMethod || '',
              failureReason: '',
              verifiedAt: now,
            },
          },
          opts
        );

        const activePayment =
          updatedPayment ||
          (await (session ? Payment.findById(payment._id).session(session) : Payment.findById(payment._id)));

        if (!activePayment || activePayment.paymentStatus !== 'Paid') {
          return { newlyActivated: false, payment: activePayment, membership: null };
        }

        if (activePayment.paymentPurpose === 'pt_package') {
          const ptAct = await activatePTEnrollmentFromVerifiedPayment({
            paymentId: activePayment._id,
            now,
            session,
          });
          return {
            newlyActivated: ptAct.created,
            payment: activePayment,
            membership: null,
            ptEnrollment: ptAct.enrollment,
          };
        }

        const act = await activateMembershipFromVerifiedPayment({
          paymentId: activePayment._id,
          now,
          sendEmail: false,
          session,
        });

        return {
          newlyActivated: act.created,
          payment: activePayment,
          membership: act.membership,
          ptEnrollment: null,
        };
      });

      if (sendEmail && settled.newlyActivated) {
        if (settled.payment.paymentPurpose === 'pt_package') {
          await dispatchPostPTPaymentEmails({
            payment: settled.payment,
            enrollment: settled.ptEnrollment,
          });
        } else {
          await dispatchPostPaymentEmails({
            payment: settled.payment,
            membership: settled.membership,
          });
        }
      }

      const finalized = await finalizeWebhookLease({
        eventId,
        claimToken,
        status: 'Processed',
        finishedAt: new Date(),
      });

      return {
        duplicate: false,
        reclaimed: lease.reclaimed,
        leaseLost: !finalized,
        eventId,
        eventType,
        status: finalized ? 'Processed' : 'Superseded',
        membershipActivated: Boolean(settled.newlyActivated),
      };
    }

    if (eventType === 'payment.failed') {
      const rzpOrderId = paymentEntity?.order_id;
      if (!rzpOrderId) {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
        };
      }

      const stillOwner = await WebhookEvent.exists({
        eventId,
        status: 'Processing',
        processingToken: claimToken,
      });
      if (!stillOwner) {
        return { duplicate: false, leaseLost: true, eventId, eventType, status: 'Superseded' };
      }

      const failedDoc = await Payment.findOneAndUpdate(
        {
          razorpayOrderId: rzpOrderId,
          paymentStatus: { $in: ['Created', 'Pending'] },
        },
        {
          $set: {
            paymentStatus: 'Failed',
            ...(paymentEntity?.id ? { razorpayPaymentId: paymentEntity.id } : {}),
            paymentMethod: paymentEntity?.method || '',
            failureReason: paymentEntity?.error_description || 'Payment failed at gateway.',
          },
        },
        { new: true }
      ).lean();

      if (sendEmail && failedDoc) {
        await dispatchPaymentFailedEmail({
          payment: failedDoc,
          reason: failedDoc.failureReason,
        });
      }

      const finalized = await finalizeWebhookLease({
        eventId,
        claimToken,
        status: 'Processed',
        finishedAt: new Date(),
      });

      return {
        duplicate: false,
        reclaimed: lease.reclaimed,
        leaseLost: !finalized,
        eventId,
        eventType,
        status: finalized ? 'Processed' : 'Superseded',
      };
    }

    if (eventType === 'refund.created' || eventType === 'refund.processed') {
      const rzpPaymentId = refundEntity?.payment_id;
      if (!rzpPaymentId) {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
        };
      }

      const payment = await Payment.findOne({ razorpayPaymentId: rzpPaymentId });
      if (!payment) {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
        };
      }

      const incomingRefundId = refundEntity?.id || '';
      const incomingRefundStatus = refundEntity?.status || eventType;

      // Prevent duplicate refund processing across repeated webhook/lifecycle events
      if (payment.paymentStatus === 'Refunded') {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          alreadyRefunded: true,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
          paymentStatus: 'Refunded',
        };
      }

      if (
        incomingRefundId &&
        payment.refundDetails?.refundId === incomingRefundId &&
        payment.refundDetails?.status === 'processed'
      ) {
        const finalized = await finalizeWebhookLease({
          eventId,
          claimToken,
          status: 'Ignored',
          finishedAt: new Date(),
        });
        return {
          duplicate: false,
          alreadyRefunded: true,
          leaseLost: !finalized,
          eventId,
          eventType,
          status: finalized ? 'Ignored' : 'Superseded',
          paymentStatus: payment.paymentStatus,
        };
      }

      const stillOwner = await WebhookEvent.exists({
        eventId,
        status: 'Processing',
        processingToken: claimToken,
      });
      if (!stillOwner) {
        return { duplicate: false, leaseLost: true, eventId, eventType, status: 'Superseded' };
      }

      const expectedPaise = Math.round(payment.amount * 100);
      const refundPaise = Number(refundEntity.amount ?? expectedPaise);
      const prevRefundedINR =
        incomingRefundId && payment.refundDetails?.refundId === incomingRefundId
          ? 0
          : Number(payment.refundDetails?.amount || 0);
      const cumulativeRefundPaise = Math.round(prevRefundedINR * 100) + refundPaise;
      const isFullRefund = cumulativeRefundPaise >= expectedPaise;
      const nextStatus = isFullRefund ? 'Refunded' : 'Partially Refunded';
      const totalRefundedINR = Math.min(payment.amount, Math.round(cumulativeRefundPaise / 100));

      const refundedPayment = await runWithOptionalTransaction(async (session) => {
        const opts = session ? { new: true, session } : { new: true };
        const updatedDoc = await Payment.findByIdAndUpdate(
          payment._id,
          {
            $set: {
              paymentStatus: nextStatus,
              refundDetails: {
                refundId: incomingRefundId,
                amount: totalRefundedINR,
                status: incomingRefundStatus,
                reason: refundEntity.notes?.reason || payment.refundDetails?.reason || '',
                refundedAt: now,
              },
            },
          },
          opts
        );

        // Partial refunds NEVER cancel an active membership/enrollment; only verified full refunds cancel it per PRD
        let cancelledMembershipId = null;
        if (isFullRefund && payment.paymentPurpose !== 'pt_package') {
          const linkedFilter = payment.membershipId
            ? { _id: payment.membershipId }
            : { paymentId: payment._id };
          const updatedMem = await Membership.findOneAndUpdate(
            linkedFilter,
            { $set: { status: 'Cancelled' } },
            opts
          );
          cancelledMembershipId = updatedMem?._id ? String(updatedMem._id) : null;
        } else if (isFullRefund && payment.paymentPurpose === 'pt_package' && payment.ptEnrollmentId) {
          await TrainingEnrollment.updateOne(
            { _id: payment.ptEnrollmentId, status: { $nin: ['Completed', 'Cancelled'] } },
            { $set: { status: 'Cancelled' } },
            session ? { session } : undefined
          );
          await TrainingBooking.updateMany(
            {
              enrollmentId: payment.ptEnrollmentId,
              status: { $in: ['Pending', 'Awaiting Payment', 'Confirmed', 'Assigned', 'Rescheduled'] },
            },
            { $set: { status: 'Cancelled', cancellationReason: 'Full refund processed via webhook' } },
            session ? { session } : undefined
          );
        }

        const isStatusUpgradeForSameRefund =
          Boolean(incomingRefundId) && payment.refundDetails?.refundId === incomingRefundId;

        if (!isStatusUpgradeForSameRefund) {
          const auditDoc = {
            actorId: payment.userId,
            action: isFullRefund
              ? 'PAYMENT_REFUNDED_MEMBERSHIP_CANCELLED'
              : 'PAYMENT_PARTIALLY_REFUNDED',
            targetType: 'Payment',
            targetId: String(payment._id),
            changes: {
              refundId: incomingRefundId,
              refundAmountINR: Math.round(refundPaise / 100),
              totalRefundedINR,
              membershipId: cancelledMembershipId || (payment.membershipId ? String(payment.membershipId) : null),
              webhookEventId: eventId,
            },
            ipAddress: 'razorpay-webhook',
          };
          if (session) {
            await AuditLog.create([auditDoc], { session });
          } else {
            await AuditLog.create(auditDoc);
          }
        }

        return { updatedDoc, isStatusUpgradeForSameRefund };
      });

      if (sendEmail && refundedPayment?.updatedDoc && !refundedPayment.isStatusUpgradeForSameRefund) {
        await dispatchRefundEmail({
          payment: refundedPayment.updatedDoc,
          refundAmountINR: Math.round(refundPaise / 100),
          refundId: incomingRefundId,
          isFullRefund,
        });
      }

      const finalized = await finalizeWebhookLease({
        eventId,
        claimToken,
        status: 'Processed',
        finishedAt: new Date(),
      });

      return {
        duplicate: false,
        reclaimed: lease.reclaimed,
        leaseLost: !finalized,
        eventId,
        eventType,
        status: finalized ? 'Processed' : 'Superseded',
        paymentStatus: nextStatus,
      };
    }

    const finalized = await finalizeWebhookLease({
      eventId,
      claimToken,
      status: 'Ignored',
      finishedAt: new Date(),
    });
    return {
      duplicate: false,
      leaseLost: !finalized,
      eventId,
      eventType,
      status: finalized ? 'Ignored' : 'Superseded',
    };
  } catch (err) {
    // Only mark Failed if this worker still holds the active processing lease
    await finalizeWebhookLease({
      eventId,
      claimToken,
      status: 'Failed',
      finishedAt: new Date(),
    }).catch(() => {});
    throw err;
  }
}
