import User from '../models/User.js';
import MembershipPlan from '../models/MembershipPlan.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import Trainer from '../models/Trainer.js';
import Gallery from '../models/Gallery.js';
import TrainingProgram from '../models/TrainingProgram.js';
import ContactMessage from '../models/ContactMessage.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected, parsePagination } from '../utils/dbHelpers.js';
import {
  destroyCloudinaryAsset,
  generateCloudinaryUploadSignature,
} from '../config/cloudinary.js';
import { recordAuditLog } from '../services/auditService.js';
import { syncExpiredMemberships } from '../services/membershipService.js';
import { getSmtpPublicStatus, sendDirectReplyEmail } from '../services/emailService.js';
import { encryptSecret } from '../utils/cryptoHelper.js';
import {
  bumpWebsiteSettingsVersion,
  escapeCsvCell,
  escapeRegex,
  parseDateRangeFilter,
  toCsvDocument,
} from '../utils/csvHelper.js';

function getDateFilterStart(range) {
  const now = new Date();
  if (range === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (range === 'ytd') {
    return new Date(now.getFullYear(), 0, 1);
  }
  if (range === '30d') {
    return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  }
  return null;
}

/* ==================== DASHBOARD & REVENUE ==================== */

export const getAdminDashboard = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await syncExpiredMemberships();
  const rangeStart = getDateFilterStart(req.query.range);
  const paymentDateMatch = rangeStart ? { createdAt: { $gte: rangeStart } } : {};

  const [
    totalUsers,
    totalMembers,
    activeMemberships,
    expiredMemberships,
    pendingMemberships,
    suspendedMemberships,
    cancelledMemberships,
    successfulPayments,
    failedPayments,
    pendingPayments,
    totalTrainers,
    activeTrainers,
    totalGallery,
    totalInquiries,
    newInquiries,
    revenueAgg,
    monthlyRevAgg,
    planDistAgg,
    recentMembers,
    recentMemberships,
    recentPayments,
    recentActivities,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'member' }),
    Membership.countDocuments({ status: 'Active' }),
    Membership.countDocuments({ status: 'Expired' }),
    Membership.countDocuments({ status: 'Pending' }),
    Membership.countDocuments({ status: 'Suspended' }),
    Membership.countDocuments({ status: 'Cancelled' }),
    Payment.countDocuments({ ...paymentDateMatch, paymentStatus: 'Paid' }),
    Payment.countDocuments({ ...paymentDateMatch, paymentStatus: 'Failed' }),
    Payment.countDocuments({ ...paymentDateMatch, paymentStatus: { $in: ['Created', 'Pending'] } }),
    Trainer.countDocuments({}),
    Trainer.countDocuments({ isActive: true }),
    Gallery.countDocuments({}),
    ContactMessage.countDocuments({}),
    ContactMessage.countDocuments({ status: 'New' }),
    Payment.aggregate([
      { $match: { ...paymentDateMatch, paymentStatus: 'Paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { ...paymentDateMatch, paymentStatus: 'Paid' } },
      {
        $group: {
          _id: {
            year: { $year: { date: '$createdAt', timezone: 'Asia/Kolkata' } },
            month: { $month: { date: '$createdAt', timezone: 'Asia/Kolkata' } },
          },
          revenue: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Membership.aggregate([
      { $match: { status: { $in: ['Active', 'Expired', 'Pending', 'Suspended'] } } },
      { $group: { _id: '$planSnapshot.name', count: { $sum: 1 } } },
    ]),
    User.find({ role: 'member' })
      .select('name email phone isActive isEmailVerified createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Membership.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Payment.find(paymentDateMatch)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    AuditLog.find({})
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyRevenue = monthlyRevAgg.map((m) => ({
    label: `${monthNames[(m._id.month || 1) - 1]} ${String(m._id.year).slice(-2)}`,
    revenue: m.revenue,
    count: m.count,
  }));

  res.status(200).json(
    new ApiResponse(200, 'Admin dashboard analytics retrieved.', {
      totalUsers,
      totalMembers,
      activeMemberships,
      expiredMemberships,
      pendingMemberships,
      suspendedMemberships,
      successfulPayments,
      failedPayments,
      pendingPayments,
      totalTrainers,
      activeTrainers,
      totalGallery,
      totalInquiries,
      newInquiries,
      totalRevenue: revenueAgg[0]?.total || 0,
      statusCounts: {
        Active: activeMemberships,
        Pending: pendingMemberships,
        Suspended: suspendedMemberships,
        Expired: expiredMemberships,
        Cancelled: cancelledMemberships,
      },
      monthlyRevenue,
      planDistribution: planDistAgg.map((p) => ({ plan: p._id || 'Unknown', count: p.count })),
      recentMembers,
      recentMemberships,
      recentPayments,
      recentActivities,
    })
  );
});

export const getAdminRevenue = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const rangeStart = getDateFilterStart(req.query.range);
  const match = { paymentStatus: 'Paid', ...(rangeStart ? { createdAt: { $gte: rangeStart } } : {}) };

  const [totals, byPlan] = await Promise.all([
    Payment.aggregate([
      { $match: match },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$planSnapshot.name',
          revenue: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Revenue analytics retrieved.', {
      totalRevenue: totals[0]?.totalRevenue || 0,
      paidTransactions: totals[0]?.count || 0,
      byPlan: byPlan.map((p) => ({ plan: p._id || 'Unknown', revenue: p.revenue, count: p.count })),
    })
  );
});

/* ==================== MEMBERS MANAGEMENT ==================== */

export const getAdminUsers = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await syncExpiredMemberships();
  const q = req.validatedQuery || req.query;
  const { page, limit, skip } = parsePagination(q);

  const filter = { role: 'member' };
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (q.isActive === 'true') filter.isActive = true;
  if (q.isActive === 'false') filter.isActive = false;

  if (q.startDate || q.endDate) {
    filter.createdAt = {};
    if (q.startDate) filter.createdAt.$gte = new Date(q.startDate);
    if (q.endDate) filter.createdAt.$lte = new Date(q.endDate);
  }

  let sort = { createdAt: -1 };
  if (q.sort === 'oldest') sort = { createdAt: 1 };
  else if (q.sort === 'name_asc') sort = { name: 1 };
  else if (q.sort === 'name_desc') sort = { name: -1 };

  let users;
  let total;

  if (q.membershipStatus || q.plan) {
    const mQuery = {};
    if (q.membershipStatus) mQuery.status = q.membershipStatus;
    if (q.plan) mQuery['planSnapshot.slug'] = q.plan;
    const matchingUserIds = await Membership.distinct('userId', mQuery);
    filter._id = { $in: matchingUserIds };
  }

  [users, total] = await Promise.all([
    User.find(filter)
      .select('name email phone role profileImage isEmailVerified isActive createdAt updatedAt')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const latestMemberships = await Membership.find({ userId: { $in: userIds } })
    .sort({ createdAt: -1 })
    .lean();

  const statusMap = new Map();
  for (const m of latestMemberships) {
    const uid = String(m.userId);
    if (!statusMap.has(uid) || m.status === 'Active') {
      statusMap.set(uid, m.status);
    }
  }

  const enriched = users.map((u) => ({
    ...u,
    membershipStatus: statusMap.get(String(u._id)) || null,
  }));

  res.status(200).json(
    new ApiResponse(200, 'Members retrieved.', {
      users: enriched,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});

export const getAdminUserById = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await syncExpiredMemberships({ userId: req.params.id });
  const user = await User.findById(req.params.id)
    .select('name email phone role profileImage isEmailVerified isActive createdAt updatedAt')
    .lean();

  if (!user) {
    throw new ApiError(404, 'Member account not found.');
  }

  const [memberships, payments] = await Promise.all([
    Membership.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    Payment.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const currentMembership = memberships.find((m) => m.status === 'Active') || memberships[0] || null;

  res.status(200).json(
    new ApiResponse(200, 'Member dossier retrieved.', {
      user,
      currentMembership,
      memberships,
      payments,
    })
  );
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'Member account not found.');
  }

  const { name, phone, isEmailVerified } = req.body;
  const changes = {};
  if (name !== undefined) {
    changes.name = { from: user.name, to: name };
    user.name = name;
  }
  if (phone !== undefined) {
    changes.phone = { from: user.phone, to: phone };
    user.phone = phone;
  }
  if (isEmailVerified !== undefined) {
    changes.isEmailVerified = { from: user.isEmailVerified, to: isEmailVerified };
    user.isEmailVerified = isEmailVerified;
  }

  await user.save();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'USER_UPDATED',
    targetType: 'User',
    targetId: user._id,
    changes,
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Member details updated.', { user: user.toSafeJSON() }));
});

export const updateAdminUserStatus = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { isActive, suspensionReason = '' } = req.body;

  if (String(req.params.id) === String(req.user.id) && !isActive) {
    throw new ApiError(400, 'Administrators cannot deactivate their own active account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const prev = user.isActive;
  user.isActive = isActive;
  user.suspendedAt = isActive ? null : new Date();
  user.suspensionReason = isActive ? '' : suspensionReason;
  await user.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    targetType: 'User',
    targetId: user._id,
    changes: { isActive: { from: prev, to: isActive } },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Account status updated.', { user: user.toSafeJSON() }));
});

/* ==================== MEMBERSHIPS MANAGEMENT ==================== */

export const getAdminMemberships = asyncHandler(async (req, res) => {
  ensureDbConnected();
  await syncExpiredMemberships();
  const q = req.validatedQuery || req.query;
  const { page, limit, skip } = parsePagination(q);

  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.plan) filter['planSnapshot.slug'] = q.plan;

  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    const matchingUsers = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.$or = [{ membershipId: rx }, { userId: { $in: matchingUsers } }];
  }

  const [memberships, total] = await Promise.all([
    Membership.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Membership.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Memberships retrieved.', {
      memberships,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});

export const getAdminMembershipById = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const membership = await Membership.findById(req.params.id)
    .populate('userId', 'name email phone')
    .populate('paymentId')
    .lean();

  if (!membership) {
    throw new ApiError(404, 'Membership record not found.');
  }

  res.status(200).json(new ApiResponse(200, 'Membership record retrieved.', membership));
});

/* ==================== MEMBERSHIP PLANS MANAGEMENT ==================== */

export const getAdminPlans = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const plans = await MembershipPlan.find({}).sort({ displayOrder: 1, durationMonths: 1, price: 1 }).lean();
  res.status(200).json(new ApiResponse(200, 'All membership plans retrieved.', plans));
});

export const createAdminPlan = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const existing = await MembershipPlan.findOne({ slug: req.body.slug });
  if (existing) {
    throw new ApiError(409, 'A membership plan with this slug already exists.');
  }

  const plan = await MembershipPlan.create(req.body);
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'PLAN_CREATED',
    targetType: 'MembershipPlan',
    targetId: plan._id,
    changes: req.body,
    req,
  });

  res.status(201).json(new ApiResponse(201, 'Membership plan created.', plan));
});

export const updateAdminPlan = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const plan = await MembershipPlan.findById(req.params.id);
  if (!plan) {
    throw new ApiError(404, 'Membership plan not found.');
  }

  if (req.body.slug && req.body.slug !== plan.slug) {
    const dup = await MembershipPlan.findOne({ slug: req.body.slug, _id: { $ne: plan._id } });
    if (dup) throw new ApiError(409, 'Another plan already uses this slug.');
  }

  const prev = plan.toObject();
  Object.assign(plan, req.body);
  await plan.save();
  await bumpWebsiteSettingsVersion();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'PLAN_UPDATED',
    targetType: 'MembershipPlan',
    targetId: plan._id,
    changes: { before: { price: prev.price, isActive: prev.isActive }, after: req.body },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Membership plan updated.', plan));
});

export const updateAdminPlanStatus = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const plan = await MembershipPlan.findById(req.params.id);
  if (!plan) {
    throw new ApiError(404, 'Membership plan not found.');
  }

  const prev = plan.isActive;
  plan.isActive = req.body.isActive;
  await plan.save();
  await bumpWebsiteSettingsVersion();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'PLAN_STATUS_UPDATED',
    targetType: 'MembershipPlan',
    targetId: plan._id,
    changes: { isActive: { from: prev, to: plan.isActive } },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Plan status updated.', plan));
});

export const deleteAdminPlan = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const plan = await MembershipPlan.findById(req.params.id);
  if (!plan) {
    throw new ApiError(404, 'Membership plan not found.');
  }

  const hasReferences =
    (await Membership.exists({ planId: plan._id })) || (await Payment.exists({ planId: plan._id }));
  if (hasReferences) {
    throw new ApiError(409, 'Plan has existing membership or payment records. Deactivate it instead of deleting.');
  }

  await plan.deleteOne();
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'PLAN_DELETED',
    targetType: 'MembershipPlan',
    targetId: req.params.id,
    changes: { name: plan.name, slug: plan.slug },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Membership plan deleted.'));
});

/* ==================== PAYMENTS MANAGEMENT ==================== */

function buildAdminPaymentsFilter(q = {}, matchingUserIds = null) {
  const filter = {};
  if (q.status) filter.paymentStatus = q.status;
  if (q.method) filter.paymentMethod = new RegExp(`^${escapeRegex(q.method)}$`, 'i');

  if (q.startDate || q.endDate) {
    filter.createdAt = {};
    if (q.startDate) filter.createdAt.$gte = new Date(q.startDate);
    if (q.endDate) {
      const end = new Date(q.endDate);
      if (String(q.endDate).length <= 10) {
        end.setUTCHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = end;
    }
  }

  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [
      { razorpayOrderId: rx },
      { razorpayPaymentId: rx },
      ...(Array.isArray(matchingUserIds) ? [{ userId: { $in: matchingUserIds } }] : []),
    ];
  }

  return filter;
}

export const getAdminPayments = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const { page, limit, skip } = parsePagination(q);

  let matchingUsers = null;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    matchingUsers = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
  }
  const filter = buildAdminPaymentsFilter(q, matchingUsers);

  const [payments, total, paidAgg, paidCount, failedCount, refundedCount] = await Promise.all([
    Payment.find(filter)
      .populate('userId', 'name email phone')
      .populate('membershipId', 'membershipId status startDate endDate')
      .populate('ptEnrollmentId', 'enrollmentCode status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: { paymentStatus: 'Paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]),
    Payment.countDocuments({ paymentStatus: 'Paid' }),
    Payment.countDocuments({ paymentStatus: 'Failed' }),
    Payment.countDocuments({ paymentStatus: { $in: ['Refunded', 'Partially Refunded'] } }),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Payments retrieved.', {
      payments,
      stats: {
        totalRevenue: paidAgg[0]?.totalRevenue || 0,
        paidCount,
        failedCount,
        refundedCount,
      },
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});

export const exportAdminPaymentsCsv = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;

  let matchingUsers = null;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    matchingUsers = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
  }
  const filter = buildAdminPaymentsFilter(q, matchingUsers);

  const payments = await Payment.find(filter)
    .populate('userId', 'name email phone')
    .populate('membershipId', 'membershipId status')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const headers = [
    'Razorpay Payment ID',
    'Razorpay Order ID',
    'Member Name',
    'Member Email',
    'Membership ID',
    'Membership Status',
    'Plan',
    'Amount (INR)',
    'Status',
    'Method',
    'Refund ID',
    'Refund Amount (INR)',
    'Date (UTC)',
  ];

  const rows = [
    headers.join(','),
    ...payments.map((r) =>
      [
        escapeCsvCell(r.razorpayPaymentId || r._id || ''),
        escapeCsvCell(r.razorpayOrderId || ''),
        escapeCsvCell(r.userId?.name || ''),
        escapeCsvCell(r.userId?.email || ''),
        escapeCsvCell(r.membershipId?.membershipId || ''),
        escapeCsvCell(r.membershipId?.status || ''),
        escapeCsvCell(r.planSnapshot?.name || ''),
        escapeCsvCell(r.amount ?? 0),
        escapeCsvCell(r.paymentStatus || ''),
        escapeCsvCell(r.paymentMethod || ''),
        escapeCsvCell(r.refundDetails?.refundId || ''),
        escapeCsvCell(r.refundDetails?.amount || ''),
        escapeCsvCell(r.createdAt ? new Date(r.createdAt).toISOString() : ''),
      ].join(',')
    ),
  ];

  await recordAuditLog({
    actorId: req.user.id,
    action: 'PAYMENTS_CSV_EXPORTED',
    targetType: 'Payment',
    targetId: 'bulk-export',
    changes: { exportedCount: payments.length, filters: { status: q.status || '', method: q.method || '' } },
    req,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-gym-payments.csv"');
  res.status(200).send(rows.join('\n'));
});

export const getAdminPaymentById = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const payment = await Payment.findById(req.params.id)
    .populate('userId', 'name email phone')
    .populate('membershipId')
    .lean();

  if (!payment) {
    throw new ApiError(404, 'Payment record not found.');
  }

  const auditLogs = await AuditLog.find({ targetType: 'Payment', targetId: String(payment._id) })
    .populate('actorId', 'name email role')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, 'Payment record retrieved.', { ...payment, auditLogs }));
});

/* ==================== TRAINERS MANAGEMENT ==================== */

export const getAdminTrainers = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const trainers = await Trainer.find({}).sort({ featured: -1, displayOrder: 1, createdAt: -1 }).lean();
  res.status(200).json(new ApiResponse(200, 'Trainers retrieved.', trainers));
});

export const createAdminTrainer = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await Trainer.create(req.body);
  if (trainer.assignedUserId) {
    await User.findByIdAndUpdate(trainer.assignedUserId, { trainerProfileId: trainer._id });
  }
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINER_CREATED',
    targetType: 'Trainer',
    targetId: trainer._id,
    changes: { name: trainer.name },
    req,
  });
  res.status(201).json(new ApiResponse(201, 'Trainer added.', trainer));
});

export const updateAdminTrainer = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const trainer = await Trainer.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!trainer) throw new ApiError(404, 'Trainer not found.');
  if (req.body.assignedUserId) {
    await User.findByIdAndUpdate(req.body.assignedUserId, { trainerProfileId: trainer._id });
  }
  await bumpWebsiteSettingsVersion();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINER_UPDATED',
    targetType: 'Trainer',
    targetId: trainer._id,
    changes: req.body,
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Trainer updated.', trainer));
});

export const deleteAdminTrainer = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const [{ default: TrainingEnrollment }, { default: TrainingBooking }] = await Promise.all([
    import('../models/TrainingEnrollment.js'),
    import('../models/TrainingBooking.js'),
  ]);
  const [hasEnr, hasBk] = await Promise.all([
    TrainingEnrollment.exists({ trainerId: req.params.id }),
    TrainingBooking.exists({ trainerId: req.params.id }),
  ]);
  if (hasEnr || hasBk) {
    throw new ApiError(409, 'Trainer has linked training enrollments or bookings. Unpublish / deactivate instead of deleting.');
  }

  const trainer = await Trainer.findByIdAndDelete(req.params.id);
  if (!trainer) throw new ApiError(404, 'Trainer not found.');
  await bumpWebsiteSettingsVersion();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'TRAINER_DELETED',
    targetType: 'Trainer',
    targetId: req.params.id,
    changes: { name: trainer.name },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Trainer deleted.'));
});

/* ==================== GALLERY MANAGEMENT ==================== */

export const getAdminGallery = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const items = await Gallery.find({})
    .populate('uploadedBy', 'name email')
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Gallery items retrieved.', items));
});

export const getCloudinaryUploadSignature = asyncHandler(async (req, res) => {
  const sig = generateCloudinaryUploadSignature({
    folder: req.body?.folder,
    publicId: req.body?.publicId,
  });
  if (!sig) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on this server. Provide a direct HTTPS image URL instead.'
    );
  }
  res.status(200).json(new ApiResponse(200, 'Cloudinary upload signature generated.', sig));
});

export const createAdminGallery = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const payload = {
    ...req.body,
    altText: req.body.altText?.trim() || req.body.caption,
    uploadedBy: req.user.id,
  };
  const item = await Gallery.create(payload);
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'GALLERY_CREATED',
    targetType: 'Gallery',
    targetId: item._id,
    changes: {
      caption: item.caption,
      cloudinaryPublicId: item.cloudinaryPublicId || '',
    },
    req,
  });
  res.status(201).json(new ApiResponse(201, 'Gallery image added.', item));
});

export const createAdminGalleryBulk = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const docs = (req.body.items || []).map((entry) => ({
    ...entry,
    altText: entry.altText?.trim() || entry.caption,
    uploadedBy: req.user.id,
  }));
  const created = await Gallery.insertMany(docs);
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'GALLERY_BULK_CREATED',
    targetType: 'Gallery',
    targetId: 'bulk-upload',
    changes: { count: created.length },
    req,
  });
  res.status(201).json(new ApiResponse(201, `${created.length} gallery image(s) added.`, created));
});

export const updateAdminGallery = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const existing = await Gallery.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Gallery item not found.');

  const previousPublicId = existing.cloudinaryPublicId || '';
  const updates = { ...req.body };
  if (updates.caption && updates.altText === undefined && !existing.altText) {
    updates.altText = updates.caption;
  }

  Object.assign(existing, updates);
  await existing.save();
  await bumpWebsiteSettingsVersion();

  if (
    updates.cloudinaryPublicId !== undefined &&
    previousPublicId &&
    previousPublicId !== existing.cloudinaryPublicId
  ) {
    await destroyCloudinaryAsset(previousPublicId);
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'GALLERY_UPDATED',
    targetType: 'Gallery',
    targetId: existing._id,
    changes: req.body,
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Gallery item updated.', existing));
});

async function findGalleryImageReferences(imageUrl) {
  const url = String(imageUrl || '').trim();
  if (!url) return [];
  const refs = [];
  const [settings, trainers, programs] = await Promise.all([
    WebsiteSettings.findOne({ singletonKey: 'default' }).select('heroImages aboutImages logo').lean(),
    Trainer.find({ image: url }).select('name').lean(),
    TrainingProgram.find({ image: url }).select('name').lean(),
  ]);
  if (settings?.logo === url) refs.push('Website Logo');
  if (Array.isArray(settings?.heroImages) && settings.heroImages.includes(url)) refs.push('Homepage Hero');
  if (Array.isArray(settings?.aboutImages) && settings.aboutImages.includes(url)) refs.push('About Section');
  trainers.forEach((t) => refs.push(`Trainer: ${t.name}`));
  programs.forEach((p) => refs.push(`Program: ${p.name}`));
  return refs;
}

export const deleteAdminGallery = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const item = await Gallery.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Gallery item not found.');

  const force = req.query.force === 'true';
  if (!force) {
    const refs = await findGalleryImageReferences(item.imageUrl);
    if (refs.length > 0) {
      throw new ApiError(
        409,
        `This image is actively used in ${refs.join(', ')}. Replace it in those sections first or force delete.`
      );
    }
  }

  await item.deleteOne();
  await bumpWebsiteSettingsVersion();

  let cloudinaryCleanup = { attempted: false, destroyed: false };
  if (item.cloudinaryPublicId) {
    cloudinaryCleanup = await destroyCloudinaryAsset(item.cloudinaryPublicId);
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'GALLERY_DELETED',
    targetType: 'Gallery',
    targetId: req.params.id,
    changes: {
      caption: item.caption,
      cloudinaryPublicId: item.cloudinaryPublicId || '',
      cloudinaryCleanup,
      force,
    },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Gallery item deleted.', { cloudinaryCleanup }));
});

export const bulkActionAdminGallery = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { ids, action, force = false } = req.body;

  if (action === 'publish' || action === 'unpublish') {
    const isPublished = action === 'publish';
    const result = await Gallery.updateMany({ _id: { $in: ids } }, { $set: { isPublished } });
    await bumpWebsiteSettingsVersion();
    await recordAuditLog({
      actorId: req.user.id,
      action: isPublished ? 'GALLERY_BULK_PUBLISHED' : 'GALLERY_BULK_UNPUBLISHED',
      targetType: 'Gallery',
      targetId: 'bulk-action',
      changes: { count: result.modifiedCount, ids },
      req,
    });
    return res
      .status(200)
      .json(new ApiResponse(200, `${result.modifiedCount} image(s) ${isPublished ? 'published' : 'moved to draft'}.`));
  }

  const items = await Gallery.find({ _id: { $in: ids } });
  if (!force) {
    for (const item of items) {
      const refs = await findGalleryImageReferences(item.imageUrl);
      if (refs.length > 0) {
        throw new ApiError(
          409,
          `Cannot delete "${item.title || item.caption}": still referenced in ${refs.join(', ')}.`
        );
      }
    }
  }

  for (const item of items) {
    if (item.cloudinaryPublicId) {
      await destroyCloudinaryAsset(item.cloudinaryPublicId);
    }
  }
  const delRes = await Gallery.deleteMany({ _id: { $in: ids } });
  await bumpWebsiteSettingsVersion();
  await recordAuditLog({
    actorId: req.user.id,
    action: 'GALLERY_BULK_DELETED',
    targetType: 'Gallery',
    targetId: 'bulk-action',
    changes: { deletedCount: delRes.deletedCount, force },
    req,
  });

  return res.status(200).json(new ApiResponse(200, `${delRes.deletedCount} gallery image(s) deleted.`));
});

/* ==================== CONTACT MESSAGES / CRM ==================== */

function buildMessagesFilter(q = {}) {
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.formType) filter.formType = q.formType;
  const dateRange = parseDateRangeFilter(q.startDate, q.endDate);
  if (dateRange) filter.createdAt = dateRange;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { subject: rx }];
  }
  return filter;
}

export const getAdminMessages = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const { page, limit, skip } = parsePagination(q);
  const filter = buildMessagesFilter(q);

  const [messages, total, statusAgg] = await Promise.all([
    ContactMessage.find(filter)
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContactMessage.countDocuments(filter),
    ContactMessage.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const statusCounts = {};
  for (const row of statusAgg) statusCounts[row._id] = row.count;

  res.status(200).json(
    new ApiResponse(200, 'Contact messages retrieved.', {
      messages,
      statusCounts,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});

export const exportAdminMessagesCsv = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const filter = buildMessagesFilter(q);

  const rowsData = await ContactMessage.find(filter)
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const headers = [
    'Submitted At (UTC)',
    'Form Type',
    'Name',
    'Email',
    'Phone',
    'Subject',
    'Status',
    'Assigned To',
    'Email Alert Status',
    'Message',
  ];

  const csv = toCsvDocument(
    headers,
    rowsData.map((m) => [
      m.createdAt ? new Date(m.createdAt).toISOString() : '',
      m.formType || 'contact',
      m.name || '',
      m.email || '',
      m.phone || '',
      m.subject || '',
      m.status || 'New',
      m.assignedTo?.name || '',
      m.emailDeliveryStatus || '',
      m.message || '',
    ])
  );

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MESSAGES_CSV_EXPORTED',
    targetType: 'ContactMessage',
    targetId: 'bulk-export',
    changes: { count: rowsData.length },
    req,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="aura-gym-inquiries.csv"');
  res.status(200).send(csv);
});

export const getAdminMessageById = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const msg = await ContactMessage.findById(req.params.id)
    .populate('assignedTo', 'name email role')
    .lean();
  if (!msg) throw new ApiError(404, 'Contact message not found.');
  res.status(200).json(new ApiResponse(200, 'Contact message retrieved.', msg));
});

export const updateAdminMessageStatus = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const msg = await ContactMessage.findById(req.params.id);
  if (!msg) throw new ApiError(404, 'Contact message not found.');

  const changes = {};
  if (req.body.status) {
    changes.status = { from: msg.status, to: req.body.status };
    msg.status = req.body.status;
    if (req.body.status === 'Resolved') {
      msg.resolvedAt = new Date();
    }
  }
  if (req.body.assignedTo !== undefined) {
    changes.assignedTo = req.body.assignedTo || null;
    msg.assignedTo = req.body.assignedTo || null;
  }
  if (req.body.internalNote) {
    msg.internalNotes.push({
      note: req.body.internalNote,
      authorId: req.user.id,
      authorName: req.user.name || 'Admin',
      createdAt: new Date(),
    });
    changes.addedNote = true;
  }

  await msg.save();
  await msg.populate('assignedTo', 'name email role');

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MESSAGE_STATUS_UPDATED',
    targetType: 'ContactMessage',
    targetId: msg._id,
    changes,
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Inquiry updated.', msg));
});

export const replyAdminMessage = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const msg = await ContactMessage.findById(req.params.id);
  if (!msg) throw new ApiError(404, 'Contact message not found.');

  const mailRes = await sendDirectReplyEmail({
    to: msg.email,
    subject: req.body.subject,
    message: req.body.message,
    relatedId: msg._id,
    triggeredBy: req.user.id,
  });

  msg.internalNotes.push({
    note: `[Email Reply Sent: ${mailRes.delivered ? 'Delivered' : mailRes.reason || 'Failed'}] Subject: ${req.body.subject}\n${req.body.message}`,
    authorId: req.user.id,
    authorName: req.user.name || 'Admin',
    createdAt: new Date(),
  });
  if (msg.status === 'New' || msg.status === 'Read') {
    msg.status = 'Contacted';
  }
  await msg.save();

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MESSAGE_REPLY_SENT',
    targetType: 'ContactMessage',
    targetId: msg._id,
    changes: { delivered: mailRes.delivered, email: msg.email },
    req,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      mailRes.delivered
        ? 'Reply email sent and logged.'
        : `Reply logged in CRM, but SMTP email could not be sent: ${mailRes.reason}`,
      { inquiry: msg, emailResult: mailRes }
    )
  );
});

export const deleteAdminMessage = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const msg = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!msg) throw new ApiError(404, 'Contact message not found.');

  await recordAuditLog({
    actorId: req.user.id,
    action: 'MESSAGE_DELETED',
    targetType: 'ContactMessage',
    targetId: req.params.id,
    changes: { email: msg.email, subject: msg.subject },
    req,
  });

  res.status(200).json(new ApiResponse(200, 'Contact message deleted.'));
});

/* ==================== WEBSITE SETTINGS & CMS ==================== */

function sanitizeSettingsForAdminResponse(doc, smtpPublicStatus) {
  if (!doc) {
    return {
      smtpPublicStatus,
      smtpSettings: { enabled: false, host: '', port: 587, secure: false, user: '', hasPassword: false, fromName: 'Aura Gym', fromEmail: '', replyTo: '' },
    };
  }
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const hasEncryptedPass = Boolean(plain.smtpSettings?.encryptedPassword);
  if (plain.smtpSettings) {
    delete plain.smtpSettings.encryptedPassword;
    plain.smtpSettings.hasPassword = hasEncryptedPass;
  } else {
    plain.smtpSettings = {
      enabled: false,
      host: '',
      port: 587,
      secure: false,
      user: '',
      hasPassword: false,
      fromName: 'Aura Gym',
      fromEmail: '',
      replyTo: '',
    };
  }
  plain.smtpPublicStatus = smtpPublicStatus;
  return plain;
}

export const getAdminSettings = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const [settings, smtpPublicStatus] = await Promise.all([
    WebsiteSettings.findOne({ singletonKey: 'default' })
      .select('+smtpSettings.encryptedPassword')
      .lean(),
    getSmtpPublicStatus(),
  ]);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        'Website settings retrieved.',
        sanitizeSettingsForAdminResponse(settings, smtpPublicStatus)
      )
    );
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const existing = await WebsiteSettings.findOne({ singletonKey: 'default' }).select('+smtpSettings.encryptedPassword');
  const existingObj = existing ? existing.toObject() : {};
  const payload = { ...req.body };

  if (payload.smtpSettings && typeof payload.smtpSettings === 'object') {
    const incomingSmtp = { ...payload.smtpSettings };
    const prevSmtp = existingObj.smtpSettings || {};
    const rawPassword = incomingSmtp.password;
    delete incomingSmtp.password;

    payload.smtpSettings = {
      ...prevSmtp,
      ...incomingSmtp,
      encryptedPassword:
        typeof rawPassword === 'string' && rawPassword.length > 0
          ? encryptSecret(rawPassword)
          : prevSmtp.encryptedPassword || '',
    };
  }

  if (payload.notificationSettings && existingObj.notificationSettings) {
    payload.notificationSettings = {
      ...existingObj.notificationSettings,
      ...payload.notificationSettings,
    };
  }
  if (payload.seo && existingObj.seo) {
    payload.seo = { ...existingObj.seo, ...payload.seo };
  }
  if (payload.theme && existingObj.theme) {
    payload.theme = { ...existingObj.theme, ...payload.theme };
  }
  if (payload.sectionVisibility && existingObj.sectionVisibility) {
    payload.sectionVisibility = { ...existingObj.sectionVisibility, ...payload.sectionVisibility };
  }
  if (payload.socialLinks && existingObj.socialLinks) {
    payload.socialLinks = { ...existingObj.socialLinks, ...payload.socialLinks };
  }
  if (payload.trainingSettings && existingObj.trainingSettings) {
    payload.trainingSettings = { ...existingObj.trainingSettings, ...payload.trainingSettings };
  }
  if (payload.floatingActions && existingObj.floatingActions) {
    payload.floatingActions = { ...existingObj.floatingActions, ...payload.floatingActions };
  }

  const settings = await WebsiteSettings.findOneAndUpdate(
    { singletonKey: 'default' },
    {
      $set: { ...payload, singletonKey: 'default' },
      $inc: { version: 1 },
    },
    { new: true, upsert: true, runValidators: true }
  ).select('+smtpSettings.encryptedPassword');

  const safeAuditChanges = { ...req.body };
  if (safeAuditChanges.smtpSettings) {
    safeAuditChanges.smtpSettings = {
      ...safeAuditChanges.smtpSettings,
      password: safeAuditChanges.smtpSettings.password ? '[REDACTED]' : undefined,
    };
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'SETTINGS_UPDATED',
    targetType: 'WebsiteSettings',
    targetId: settings._id,
    changes: safeAuditChanges,
    req,
  });

  const smtpPublicStatus = await getSmtpPublicStatus();
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        'Website settings saved.',
        sanitizeSettingsForAdminResponse(settings, smtpPublicStatus)
      )
    );
});

/* ==================== ADMIN AUDIT LOGS ==================== */

export const getAdminAuditLogs = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const q = req.validatedQuery || req.query;
  const { page, limit, skip } = parsePagination(q, 20);

  const filter = {};
  if (q.action) filter.action = q.action;
  if (q.targetType) filter.targetType = q.targetType;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ action: rx }, { targetType: rx }, { targetId: rx }];
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Admin audit logs retrieved.', {
      logs,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  );
});
