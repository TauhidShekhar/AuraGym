import mongoose from 'mongoose';

export const MEMBERSHIP_STATUSES = [
  'Pending',
  'Active',
  'Suspended',
  'Expired',
  'Cancelled',
];

const planSnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    durationMonths: { type: Number, required: true },
    price: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    benefits: { type: [String], default: [] },
  },
  { _id: false }
);

const membershipSchema = new mongoose.Schema(
  {
    membershipId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      required: true,
    },
    planSnapshot: {
      type: planSnapshotSchema,
      required: true,
    },
    amountPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: MEMBERSHIP_STATUSES,
      default: 'Pending',
      index: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    expiryRemindersSent: {
      type: [Number],
      default: [],
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
    suspensionReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    isManual: {
      type: Boolean,
      default: false,
    },
    grantedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

membershipSchema.index({ userId: 1, status: 1, endDate: -1 });
membershipSchema.index(
  { paymentId: 1 },
  { unique: true, partialFilterExpression: { paymentId: { $type: 'objectId' } } }
);

const Membership = mongoose.model('Membership', membershipSchema);
export default Membership;
