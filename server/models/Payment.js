import mongoose from 'mongoose';

export const PAYMENT_STATUSES = [
  'Created',
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
  'Partially Refunded',
];

const paymentPlanSnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    durationMonths: { type: Number, required: true },
    price: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
  },
  { _id: false }
);

const refundDetailsSchema = new mongoose.Schema(
  {
    refundId: { type: String, default: '' },
    amount: { type: Number, default: 0 },
    status: { type: String, default: '' },
    reason: { type: String, default: '' },
    refundedAt: { type: Date, default: null },
  },
  { _id: false }
);

const attemptHistorySchema = new mongoose.Schema(
  {
    status: { type: String, default: '' },
    reason: { type: String, default: '' },
    source: { type: String, default: 'client' },
    recordedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ptSnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    slug: { type: String, default: '' },
    trainingType: { type: String, default: 'One-to-One' },
    sessionCount: { type: Number, default: 1 },
    validityDays: { type: Number, default: 30 },
    price: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    programName: { type: String, default: '' },
    trainerName: { type: String, default: '' },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    paymentPurpose: {
      type: String,
      enum: ['membership', 'pt_package'],
      default: 'membership',
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    membershipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Membership',
      default: null,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      default: null,
      required: function requireMembershipPlan() {
        return this.paymentPurpose !== 'pt_package';
      },
    },
    planSnapshot: {
      type: paymentPlanSnapshotSchema,
      default: null,
      required: function requirePlanSnapshot() {
        return this.paymentPurpose !== 'pt_package';
      },
    },
    ptPackageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingPackage',
      default: null,
    },
    ptEnrollmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingEnrollment',
      default: null,
    },
    ptSnapshot: {
      type: ptSnapshotSchema,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Created',
      index: true,
    },
    paymentMethod: {
      type: String,
      default: '',
    },
    failureReason: {
      type: String,
      default: '',
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    refundDetails: {
      type: refundDetailsSchema,
      default: null,
    },
    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    attemptHistory: {
      type: [attemptHistorySchema],
      default: [],
    },
    lastWebhookEventId: {
      type: String,
      default: '',
    },
    reconciledAt: {
      type: Date,
      default: null,
    },
    isManual: {
      type: Boolean,
      default: false,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    manualReference: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1, paymentStatus: 1 });
paymentSchema.index({ userId: 1, createdAt: -1 });

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
