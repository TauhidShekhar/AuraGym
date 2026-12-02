import bcrypt from 'bcrypt';
import crypto from 'crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import Trainer from '../models/Trainer.js';
import ContactMessage from '../models/ContactMessage.js';
import EmailLog from '../models/EmailLog.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import env from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected, parsePagination } from '../utils/dbHelpers.js';
import { generateSecureToken, hashToken } from '../utils/cryptoHelper.js';
import {
  addCalendarMonthsIST,
  formatISTDate,
  fromISTDateParts,
  getISTDateParts,
} from '../utils/dateIST.js';
import {
  buildPlanSnapshot,
  calculateRenewalDates,
  generateMembershipId,
  syncExpiredMemberships,
} from '../services/membershipService.js';
import {
  retryEmailLogById,
  retryPendingEmails,
  sendMembershipActivationEmail,
  sendPasswordResetEmail,
  sendRefundConfirmationEmail,
  sendTestEmail,
} from '../services/emailService.js';
import { recordAuditLog } from '../services/auditService.js';
import { createAdminNotification } from '../services/notificationService.js';
import { escapeRegex, parseDateRangeFilter, toCsvDocument } from '../utils/csvHelper.js';

const BCRYPT_ROUNDS = 12;

/* ==================== MEMBERS CRM EXTENSIONS ==================== */

export const createAdminUser = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { name, email, phone, password, isEmailVerified } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role: 'member',
    isEmailVerified: Boolean(isEmailVerified),
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MEMBER_CREATED_BY_ADMIN',
    targetType: 'User',
    targetId: user._id,
    changes: { name: user.name, email: user.email },
    req,
  });

  await createAdminNotification({
    type: 'member',
    title: 'Member Account Added',
    message: `${user.name} (${user.email}) added by ${req.user.name}.`,
    severity: 'info',
    link: `/admin/members/${user._id}`,
  });

  res.status(201).json(new ApiResponse(201, 'Member account created.', { user: user.toSafeJSON() }));
});

export const exportAdminUsersCsv = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const filter = { role: 'member' };
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (q.isActive === 'true') filter.isActive = true;
  if (q.isActive === 'false') filter.isActive = false;

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(5000).lean();
  const memberships = await Membership.find({ userId: { $in: users.map((u) => u._id) } })
    .sort({ createdAt: -1 })
    .lean();

  const latestMap = new Map();
  for (const m of memberships) {
    const uid = String(m.userId);
    if (!latestMap.has(uid) || m.status === 'Active') {
      latestMap.set(uid, m);
    }
  }

  const csv = toCsvDocument(
    ['Name', 'Email', 'Phone', 'Account Status', 'Email Verified', 'Current Plan', 'Membership Status', 'Expiry (IST)', 'Registered (UTC)'],
    users.map((u) => {
      const m = latestMap.get(String(u._id));
      return [
        u.name || '',
        u.email || '',
        u.phone || '',
        u.isActive ? 'Active' : 'Suspended',
        u.isEmailVerified ? 'Yes' : 'No',
        m?.planSnapshot?.name || 'None',
        m?.status || 'None',
        m?.endDate ? formatISTDate(m.endDate) : '',
        u.createdAt ? new Date(u.createdAt).toISOString() : '',
      ];
    })
  );

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MEMBERS_CSV_EXPORTED',
    targetType: 'User',
    targetId: 'bulk-export',
    changes: { count: users.length },
    req,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-gym-members.csv"');
  res.status(200).send(csv);
});

export const adminResetUserPassword = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Member account not found.');

  const { mode, temporaryPassword } = req.body;

  if (mode === 'temporary_password') {
    if (!temporaryPassword || temporaryPassword.length < 8) {
      throw new ApiError(400, 'Provide a temporary password of at least 8 characters.');
    }
    user.passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);
    await user.save();

    await recordAuditLog({
      actorId: req.user.id,
      action: 'USER_PASSWORD_RESET_BY_ADMIN',
      targetType: 'User',
      targetId: user._id,
      changes: { mode: 'temporary_password' },
      req,
    });

    return res.status(200).json(new ApiResponse(200, 'Member password updated successfully.'));
  }

  await PasswordResetToken.deleteMany({ userId: user._id });
  const rawToken = generateSecureToken(32);
  await PasswordResetToken.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  const emailRes = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    rawToken,
  });

  await recordAuditLog({
    actorId: req.user.id,
    action: 'USER_PASSWORD_RESET_EMAIL_SENT',
    targetType: 'User',
    targetId: user._id,
    changes: { emailDelivered: emailRes.delivered },
    req,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      emailRes.delivered
        ? 'Password reset link emailed to user.'
        : `Reset link generated, but SMTP delivery is unavailable (${emailRes.reason || 'Not configured'}).`,
      { emailDelivered: emailRes.delivered }
    )
  );
});

export const deleteAdminUser = asyncHandler(async (req, res) => {
  ensureDbConnected();
  if (String(req.params.id) === String(req.user.id)) {
    throw new ApiError(400, 'Administrators cannot delete their own active account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User account not found.');

  const hasFinancialOrMembership =
    (await Membership.exists({ userId: user._id })) || (await Payment.exists({ userId: user._id }));
  if (hasFinancialOrMembership) {
    throw new ApiError(
      409,
      'User has historical memberships or payments. Suspend/deactivate their account instead to preserve billing integrity.'
    );
  }

  await PasswordResetToken.deleteMany({ userId: user._id });
  await user.deleteOne();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'USER_DELETED',
    targetType: 'User',
    targetId: req.params.id,
    changes: { email: user.email, role: user.role },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'User account deleted cleanly.'));
});

/* ==================== MEMBERSHIP LIFECYCLE ADMIN ACTIONS ==================== */

export const createAdminMembership = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { userId, planId, amountPaid, paymentMethod, manualReference, adminNotes } = req.body;

  const [user, plan] = await Promise.all([
    User.findById(userId),
    MembershipPlan.findById(planId),
  ]);
  if (!user) throw new ApiError(404, 'Member account not found.');
  if (!plan) throw new ApiError(404, 'Membership plan not found.');

  const resolvedAmount = amountPaid !== undefined ? Number(amountPaid) : Number(plan.price);
  const { startDate, endDate, isQueued } = await calculateRenewalDates({
    userId: user._id,
    durationMonths: plan.durationMonths,
  });

  const membership = await Membership.create({
    membershipId: generateMembershipId(startDate),
    userId: user._id,
    planId: plan._id,
    planSnapshot: buildPlanSnapshot(plan),
    amountPaid: resolvedAmount,
    currency: plan.currency || 'INR',
    startDate,
    endDate,
    status: 'Active',
    isManual: true,
    grantedBy: req.user.id,
    adminNotes: adminNotes || `Manual activation (${paymentMethod})`,
  });

  if (resolvedAmount > 0) {
    const manualOrderId = `manual_ord_${crypto.randomBytes(6).toString('hex')}`;
    const manualPayment = await Payment.create({
      userId: user._id,
      membershipId: membership._id,
      planId: plan._id,
      planSnapshot: {
        name: plan.name,
        slug: plan.slug,
        durationMonths: plan.durationMonths,
        price: plan.price,
        currency: plan.currency || 'INR',
      },
      amount: resolvedAmount,
      currency: plan.currency || 'INR',
      razorpayOrderId: manualOrderId,
      razorpayPaymentId: manualReference || `manual_pay_${crypto.randomBytes(5).toString('hex')}`,
      paymentStatus: 'Paid',
      paymentMethod,
      verifiedAt: new Date(),
      isManual: true,
      recordedBy: req.user.id,
      manualReference,
      notes: adminNotes || 'Admin manual membership grant',
    });
    membership.paymentId = manualPayment._id;
    await membership.save();
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MEMBERSHIP_CREATED_MANUALLY',
    targetType: 'Membership',
    targetId: membership._id,
    changes: {
      userId: String(user._id),
      membershipId: membership.membershipId,
      plan: plan.name,
      amountPaid: resolvedAmount,
      paymentMethod,
      isQueued,
    },
    req,
  });

  await createAdminNotification({
    type: 'admin',
    title: 'Manual Membership Granted',
    message: `${plan.name} assigned to ${user.name} (${membership.membershipId})`,
    severity: 'success',
    link: '/admin/memberships',
  });

  if (user.email) {
    await sendMembershipActivationEmail({
      to: user.email,
      name: user.name,
      membershipId: membership.membershipId,
      planName: plan.name,
      startDate: formatISTDate(membership.startDate),
      endDate: formatISTDate(membership.endDate),
    }).catch(() => {});
  }

  res.status(201).json(new ApiResponse(201, 'Membership created and activated.', membership));
});

export const extendAdminMembership = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const membership = await Membership.findById(req.params.id);
  if (!membership) throw new ApiError(404, 'Membership not found.');

  const { extendDays, extendMonths, customEndDate, reason } = req.body;
  const prevEnd = membership.endDate;
  const baseDate = new Date(Math.max(Date.now(), new Date(membership.endDate).getTime()));

  let nextEnd;
  if (customEndDate) {
    const parsed = new Date(customEndDate);
    if (Number.isNaN(parsed.getTime())) throw new ApiError(400, 'Invalid custom end date.');
    const parts = getISTDateParts(parsed);
    nextEnd = fromISTDateParts({ ...parts, hours: 23, minutes: 59, seconds: 59, ms: 999 });
  } else if (extendMonths) {
    nextEnd = addCalendarMonthsIST(baseDate, Number(extendMonths));
  } else {
    const msToAdd = Number(extendDays) * 24 * 60 * 60 * 1000;
    const parts = getISTDateParts(new Date(baseDate.getTime() + msToAdd));
    nextEnd = fromISTDateParts({ ...parts, hours: 23, minutes: 59, seconds: 59, ms: 999 });
  }

  membership.endDate = nextEnd;
  if (membership.status === 'Expired' && nextEnd.getTime() >= Date.now()) {
    membership.status = 'Active';
  }
  if (reason) {
    membership.adminNotes = [membership.adminNotes, `Extended: ${reason}`].filter(Boolean).join(' | ').slice(0, 500);
  }
  await membership.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MEMBERSHIP_EXTENDED',
    targetType: 'Membership',
    targetId: membership._id,
    changes: { from: prevEnd, to: nextEnd, extendDays, extendMonths, reason },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Membership validity extended.', membership));
});

export const updateAdminMembershipLifecycle = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const membership = await Membership.findById(req.params.id);
  if (!membership) throw new ApiError(404, 'Membership not found.');

  const action = req.params.action; // suspend | resume | cancel | expire
  const reason = req.body?.reason || '';
  const prevStatus = membership.status;

  if (action === 'suspend') {
    membership.status = 'Suspended';
    membership.suspendedAt = new Date();
    membership.suspensionReason = reason;
  } else if (action === 'resume') {
    membership.status = new Date(membership.endDate).getTime() >= Date.now() ? 'Active' : 'Expired';
    membership.suspendedAt = null;
    membership.suspensionReason = '';
  } else if (action === 'cancel') {
    membership.status = 'Cancelled';
  } else if (action === 'expire') {
    membership.status = 'Expired';
  } else {
    throw new ApiError(400, 'Unsupported lifecycle action.');
  }

  if (reason) {
    membership.adminNotes = [membership.adminNotes, `${action.toUpperCase()}: ${reason}`]
      .filter(Boolean)
      .join(' | ')
      .slice(0, 500);
  }

  await membership.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: `MEMBERSHIP_${action.toUpperCase()}`,
    targetType: 'Membership',
    targetId: membership._id,
    changes: { status: { from: prevStatus, to: membership.status }, reason },
    req,
  });

  res.status(200).json(new ApiResponse(200, `Membership ${action} applied.`, membership));
});

export const changeAdminMembershipPlan = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const [membership, newPlan] = await Promise.all([
    Membership.findById(req.params.id),
    MembershipPlan.findById(req.body.planId),
  ]);
  if (!membership) throw new ApiError(404, 'Membership not found.');
  if (!newPlan) throw new ApiError(404, 'Target plan not found.');

  const prevName = membership.planSnapshot?.name;
  membership.planId = newPlan._id;
  membership.planSnapshot = buildPlanSnapshot(newPlan);
  membership.endDate = addCalendarMonthsIST(membership.startDate, newPlan.durationMonths);
  if (req.body.adminNotes) {
    membership.adminNotes = req.body.adminNotes;
  }
  await membership.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MEMBERSHIP_PLAN_CHANGED',
    targetType: 'Membership',
    targetId: membership._id,
    changes: { fromPlan: prevName, toPlan: newPlan.name },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Membership plan updated.', membership));
});

export const exportAdminMembershipsCsv = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await syncExpiredMemberships();
  const q = req.validatedQuery || req.query;
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.plan) filter['planSnapshot.slug'] = q.plan;

  const list = await Membership.find(filter)
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const csv = toCsvDocument(
    ['Membership ID', 'Member Name', 'Member Email', 'Plan', 'Duration (Mo)', 'Amount (INR)', 'Status', 'Start (IST)', 'Expiry (IST)', 'Manual'],
    list.map((m) => [
      m.membershipId || '',
      m.userId?.name || '',
      m.userId?.email || '',
      m.planSnapshot?.name || '',
      m.planSnapshot?.durationMonths || '',
      m.amountPaid ?? 0,
      m.status || '',
      formatISTDate(m.startDate),
      formatISTDate(m.endDate),
      m.isManual ? 'Yes' : 'No',
    ])
  );

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MEMBERSHIPS_CSV_EXPORTED',
    targetType: 'Membership',
    targetId: 'bulk-export',
    changes: { count: list.length },
    req,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-gym-memberships.csv"');
  res.status(200).send(csv);
});

/* ==================== PAYMENT ADMIN ACTIONS ==================== */

export const recordAdminManualPayment = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { userId, planId, amount, paymentMethod, manualReference, notes, activateMembership } = req.body;

  const [user, plan] = await Promise.all([
    User.findById(userId),
    MembershipPlan.findById(planId),
  ]);
  if (!user) throw new ApiError(404, 'Member not found.');
  if (!plan) throw new ApiError(404, 'Plan not found.');

  const manualOrderId = `manual_ord_${crypto.randomBytes(6).toString('hex')}`;
  const payment = await Payment.create({
    userId: user._id,
    planId: plan._id,
    planSnapshot: {
      name: plan.name,
      slug: plan.slug,
      durationMonths: plan.durationMonths,
      price: plan.price,
      currency: plan.currency || 'INR',
    },
    amount: Number(amount),
    currency: plan.currency || 'INR',
    razorpayOrderId: manualOrderId,
    razorpayPaymentId: manualReference || `manual_pay_${crypto.randomBytes(5).toString('hex')}`,
    paymentStatus: 'Paid',
    paymentMethod,
    verifiedAt: new Date(),
    isManual: true,
    recordedBy: req.user.id,
    manualReference,
    notes,
  });

  let membership = null;
  if (activateMembership) {
    const { startDate, endDate } = await calculateRenewalDates({
      userId: user._id,
      durationMonths: plan.durationMonths,
    });
    membership = await Membership.create({
      membershipId: generateMembershipId(startDate),
      userId: user._id,
      planId: plan._id,
      planSnapshot: buildPlanSnapshot(plan),
      amountPaid: Number(amount),
      currency: plan.currency || 'INR',
      startDate,
      endDate,
      status: 'Active',
      paymentId: payment._id,
      isManual: true,
      grantedBy: req.user.id,
      adminNotes: notes || 'Created via manual payment record',
    });
    payment.membershipId = membership._id;
    await payment.save();
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MANUAL_PAYMENT_RECORDED',
    targetType: 'Payment',
    targetId: payment._id,
    changes: { amount, paymentMethod, manualReference, activatedMembership: Boolean(membership) },
    req,
  });

  res.status(201).json(new ApiResponse(201, 'Manual payment recorded.', { payment, membership }));
});

export const refundAdminPayment = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment record not found.');

  if (!['Paid', 'Partially Refunded'].includes(payment.paymentStatus)) {
    throw new ApiError(400, `Cannot refund a payment with status "${payment.paymentStatus}".`);
  }

  const alreadyRefunded = Number(payment.refundDetails?.amount || 0);
  const remainingRefundable = Math.max(0, Number(payment.amount) - alreadyRefunded);
  if (remainingRefundable <= 0) {
    throw new ApiError(400, 'This payment has already been fully refunded.');
  }

  const requestedAmount = req.body.amount ? Math.min(Number(req.body.amount), remainingRefundable) : remainingRefundable;
  const reason = req.body.reason || 'Admin initiated refund';
  let refundId = `rfnd_manual_${crypto.randomBytes(5).toString('hex')}`;

  // If online Razorpay payment and Razorpay SDK is configured, trigger real Razorpay refund
  if (!payment.isManual && payment.razorpayPaymentId?.startsWith('pay_')) {
    const rzp =
      env.NODE_ENV === 'test' && req.app?.locals?.razorpayClient
        ? req.app.locals.razorpayClient
        : getRazorpayClient();
    if (rzp) {
      const rzpRefund = await rzp.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(requestedAmount * 100),
        notes: { reason, adminId: String(req.user.id) },
      });
      if (rzpRefund?.id) refundId = rzpRefund.id;
    }
  }

  const totalRefunded = alreadyRefunded + requestedAmount;
  const isFullRefund = totalRefunded >= Number(payment.amount);

  payment.paymentStatus = isFullRefund ? 'Refunded' : 'Partially Refunded';
  payment.refundDetails = {
    refundId,
    amount: totalRefunded,
    status: payment.paymentStatus,
    reason,
    refundedAt: new Date(),
  };
  await payment.save();

  if (isFullRefund && payment.membershipId) {
    await Membership.updateOne(
      { _id: payment.membershipId, status: { $in: ['Active', 'Pending', 'Suspended'] } },
      { $set: { status: 'Cancelled' } }
    );
  }
  if (isFullRefund && payment.ptEnrollmentId) {
    const { default: TrainingEnrollment } = await import('../models/TrainingEnrollment.js');
    const { default: TrainingBooking } = await import('../models/TrainingBooking.js');
    await TrainingEnrollment.updateOne(
      { _id: payment.ptEnrollmentId, status: { $nin: ['Completed', 'Cancelled'] } },
      { $set: { status: 'Cancelled' } }
    );
    await TrainingBooking.updateMany(
      { enrollmentId: payment.ptEnrollmentId, status: { $in: ['Pending', 'Awaiting Payment', 'Confirmed', 'Assigned', 'Rescheduled'] } },
      { $set: { status: 'Cancelled', cancellationReason: reason } }
    );
  }

  const user = await User.findById(payment.userId).select('name email').lean();
  if (user?.email) {
    await sendRefundConfirmationEmail({
      to: user.email,
      name: user.name || 'Member',
      planName: payment.planSnapshot?.name || payment.ptSnapshot?.packageName || 'Membership Plan',
      refundAmount: requestedAmount,
      totalAmount: payment.amount,
      refundId,
      orderId: payment.razorpayOrderId,
      isFullRefund,
    }).catch(() => {});
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: isFullRefund ? 'PAYMENT_REFUNDED_MEMBERSHIP_CANCELLED' : 'PAYMENT_PARTIALLY_REFUNDED',
    targetType: 'Payment',
    targetId: payment._id,
    changes: { refundId, requestedAmount, totalRefunded, reason },
    req,
  });

  await createAdminNotification({
    type: 'refund',
    title: isFullRefund ? 'Full Refund Issued' : 'Partial Refund Issued',
    message: `Refunded ₹${requestedAmount} on order ${payment.razorpayOrderId}`,
    severity: 'warning',
    link: '/admin/payments',
  });

  res.status(200).json(new ApiResponse(200, 'Refund recorded successfully.', payment));
});

export const syncAdminPaymentStatus = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment record not found.');

  const rzp = getRazorpayClient();
  if (!rzp) {
    throw new ApiError(503, 'Razorpay credentials are not configured on this server.');
  }

  const orderPayments = await rzp.orders.fetchPayments(payment.razorpayOrderId);
  const items = Array.isArray(orderPayments?.items) ? orderPayments.items : [];
  const captured = items.find((p) => p.status === 'captured');
  const failed = items.find((p) => p.status === 'failed');

  payment.reconciledAt = new Date();
  if (captured && payment.paymentStatus !== 'Paid') {
    payment.razorpayPaymentId = captured.id;
    payment.paymentMethod = captured.method || payment.paymentMethod;
    payment.paymentStatus = 'Paid';
    payment.verifiedAt = payment.verifiedAt || new Date();
    await payment.save();
  } else if (failed && payment.paymentStatus === 'Created') {
    payment.paymentStatus = 'Failed';
    payment.failureReason = failed.error_description || 'Gateway reported payment failed';
    await payment.save();
  } else {
    await payment.save();
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'PAYMENT_RECONCILED_FROM_GATEWAY',
    targetType: 'Payment',
    targetId: payment._id,
    changes: { paymentStatus: payment.paymentStatus, foundCount: items.length },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Payment reconciled with Razorpay.', { payment, gatewayPaymentsCount: items.length }));
});

/* ==================== EMAIL LOGS & TEST SMTP ==================== */

export const sendAdminTestEmail = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const result = await sendTestEmail({ to: req.body.to, triggeredBy: req.user.id });

  await recordAuditLog({
    actorId: req.user.id,
    action: 'SMTP_TEST_EMAIL_ATTEMPTED',
    targetType: 'WebsiteSettings',
    targetId: 'smtp-test',
    changes: { to: req.body.to, delivered: result.delivered, source: result.source },
    req,
  });

  if (!result.delivered) {
    throw new ApiError(result.configured ? 502 : 400, result.reason || 'Test email delivery failed.');
  }

  res.status(200).json(new ApiResponse(200, `Test email sent cleanly via ${result.source} SMTP.`, result));
});

export const getAdminEmailLogs = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const { page, limit, skip } = parsePagination(q, 20);
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.templateKey) filter.templateKey = q.templateKey;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ to: rx }, { subject: rx }, { templateKey: rx }];
  }

  const [logs, total, failedCount, sentCount] = await Promise.all([
    EmailLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    EmailLog.countDocuments(filter),
    EmailLog.countDocuments({ status: 'failed' }),
    EmailLog.countDocuments({ status: 'sent' }),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Email delivery logs retrieved.', {
      logs,
      stats: { total, sentCount, failedCount },
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});

export const retryAdminEmailLog = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const result = await retryEmailLogById(req.params.id);
  if (!result) throw new ApiError(404, 'Email log record not found.');

  await recordAuditLog({
    actorId: req.user.id,
    action: 'EMAIL_LOG_RETRIED',
    targetType: 'EmailLog',
    targetId: req.params.id,
    changes: { delivered: result.delivered },
    req,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      result.delivered ? 'Email resent cleanly.' : `Retry failed: ${result.reason || 'Unknown error'}`,
      result
    )
  );
});

export const retryAllFailedEmailLogs = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const summary = await retryPendingEmails(25);
  await recordAuditLog({
    actorId: req.user.id,
    action: 'EMAIL_QUEUE_RETRIED',
    targetType: 'EmailLog',
    targetId: 'batch-retry',
    changes: summary,
    req,
  });
  res.status(200).json(new ApiResponse(200, `Processed ${summary.processed} failed emails (${summary.sent} delivered).`, summary));
});

/* ==================== RBAC STAFF & ADMIN MANAGEMENT ==================== */

export const getAdminStaffList = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const staff = await User.find({ role: { $in: ['super_admin', 'admin', 'staff', 'trainer'] } })
    .select('name email phone role permissions isActive trainerProfileId lastLoginAt createdAt')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Staff and admin accounts retrieved.', staff));
});

export const createAdminStaff = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { name, email, phone, password, role, permissions, trainerProfileId } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const staffUser = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role,
    permissions: Array.isArray(permissions) ? permissions : [],
    trainerProfileId: trainerProfileId || null,
    isEmailVerified: true,
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.user.id,
    action: 'STAFF_ACCOUNT_CREATED',
    targetType: 'User',
    targetId: staffUser._id,
    changes: { email: staffUser.email, role: staffUser.role, permissions: staffUser.permissions },
    req,
  });

  res.status(201).json(new ApiResponse(201, 'Staff account created.', { user: staffUser.toSafeJSON() }));
});

export const updateAdminStaffRole = asyncHandler(async (req, res) => {
  ensureDbConnected();
  if (String(req.params.id) === String(req.user.id) && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'Account not found.');

  const before = { role: target.role, permissions: target.permissions, isActive: target.isActive };
  if (req.body.role) target.role = req.body.role;
  if (req.body.permissions !== undefined) target.permissions = req.body.permissions;
  if (req.body.isActive !== undefined) target.isActive = req.body.isActive;
  if (req.body.trainerProfileId !== undefined) target.trainerProfileId = req.body.trainerProfileId || null;

  await target.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'STAFF_ROLE_UPDATED',
    targetType: 'User',
    targetId: target._id,
    changes: { before, after: { role: target.role, permissions: target.permissions, isActive: target.isActive } },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Staff role and permissions updated.', { user: target.toSafeJSON() }));
});

/* ==================== REPORTS & EXPORTS ==================== */

export const getAdminReportsSummary = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await syncExpiredMemberships();
  const q = req.validatedQuery || req.query;

  let dateMatch = {};
  const customRange = parseDateRangeFilter(q.startDate, q.endDate);
  if (customRange) {
    dateMatch = { createdAt: customRange };
  } else if (q.range && q.range !== 'all') {
    const now = new Date();
    const days = q.range === '7d' ? 7 : q.range === '30d' ? 30 : 0;
    const start =
      q.range === 'month'
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : q.range === 'ytd'
        ? new Date(now.getFullYear(), 0, 1)
        : new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    dateMatch = { createdAt: { $gte: start } };
  }

  const [
    memberRegistrations,
    membershipStatusAgg,
    revenueByPlanAgg,
    paymentStatusAgg,
    inquiriesAgg,
    trainerCount,
    activeTrainerCount,
    plans,
  ] = await Promise.all([
    User.countDocuments({ role: 'member', ...dateMatch }),
    Membership.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$status', count: { $sum: 1 }, amountTotal: { $sum: '$amountPaid' } } },
    ]),
    Payment.aggregate([
      { $match: { paymentStatus: 'Paid', ...dateMatch } },
      { $group: { _id: '$planSnapshot.name', revenue: { $sum: '$amount' }, transactions: { $sum: 1 } } },
      { $sort: { revenue: -1 } },
    ]),
    Payment.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
    ContactMessage.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Trainer.countDocuments({}),
    Trainer.countDocuments({ isActive: true }),
    MembershipPlan.find({}).sort({ displayOrder: 1, durationMonths: 1 }).lean(),
  ]);

  const paidRow = paymentStatusAgg.find((r) => r._id === 'Paid');

  res.status(200).json(
    new ApiResponse(200, 'Admin reports summary retrieved.', {
      memberRegistrations,
      totalPaidRevenue: paidRow?.amount || 0,
      paidTransactionCount: paidRow?.count || 0,
      membershipByStatus: membershipStatusAgg.map((r) => ({ status: r._id, count: r.count, amount: r.amountTotal })),
      revenueByPlan: revenueByPlanAgg.map((r) => ({ plan: r._id || 'Plan', revenue: r.revenue, transactions: r.transactions })),
      paymentsByStatus: paymentStatusAgg.map((r) => ({ status: r._id, count: r.count, amount: r.amount })),
      inquiriesByStatus: inquiriesAgg.map((r) => ({ status: r._id, count: r.count })),
      trainers: { total: trainerCount, active: activeTrainerCount },
      plans,
    })
  );
});

export const exportAdminAuditLogsCsv = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const filter = {};
  if (q.action) filter.action = q.action;
  if (q.targetType) filter.targetType = q.targetType;

  const logs = await AuditLog.find(filter)
    .populate('actorId', 'name email role')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const csv = toCsvDocument(
    ['Timestamp (UTC)', 'Actor', 'Email', 'Role', 'Action', 'Target Type', 'Target ID', 'IP Address', 'Details'],
    logs.map((l) => [
      l.createdAt ? new Date(l.createdAt).toISOString() : '',
      l.actorId?.name || 'System',
      l.actorId?.email || '',
      l.actorId?.role || '',
      l.action || '',
      l.targetType || '',
      l.targetId || '',
      l.ipAddress || '',
      l.changes ? JSON.stringify(l.changes) : '',
    ])
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-gym-audit-logs.csv"');
  res.status(200).send(csv);
});

/* ==================== NOTIFICATION CENTER ==================== */

export const getAdminNotifications = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const filter = { targetRoles: req.user.role, targetUserId: null };

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ ...filter, readBy: { $ne: userId } }),
  ]);

  const enriched = notifications.map((n) => ({
    ...n,
    isRead: Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === String(req.user.id)),
  }));

  res.status(200).json(new ApiResponse(200, 'Notifications retrieved.', { notifications: enriched, unreadCount }));
});

export const markAdminNotificationRead = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const doc = await Notification.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { readBy: req.user.id } },
    { new: true }
  );
  if (!doc) throw new ApiError(404, 'Notification not found.');
  res.status(200).json(new ApiResponse(200, 'Notification marked as read.'));
});

export const markAllAdminNotificationsRead = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await Notification.updateMany(
    { targetRoles: req.user.role },
    { $addToSet: { readBy: req.user.id } }
  );
  res.status(200).json(new ApiResponse(200, 'All notifications marked as read.'));
});
