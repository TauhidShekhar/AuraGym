import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { TRAINING_MODES } from './TrainingProgram.js';

export const ENROLLMENT_STATUSES = [
  'Pending',
  'Awaiting Payment',
  'Confirmed',
  'Assigned',
  'Active',
  'Completed',
  'Cancelled',
  'Rejected',
];

const trainingEnrollmentSchema = new mongoose.Schema(
  {
    enrollmentCode: {
      type: String,
      unique: true,
      required: true,
      default: () => `PT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    guestInfo: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
      phone: { type: String, trim: true, maxlength: 20, default: '' },
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingProgram',
      required: true,
      index: true,
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingPackage',
      default: null,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      default: null,
      index: true,
    },
    trainingType: {
      type: String,
      enum: TRAINING_MODES,
      default: 'One-to-One',
    },
    preferredDays: {
      type: [String],
      default: [],
    },
    preferredTime: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    preferredStartDate: {
      type: Date,
      default: null,
    },
    fitnessGoal: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    previousExperience: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    healthConsentAccepted: {
      type: Boolean,
      default: false,
    },
    optionalHealthNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
      select: false, // Restricted to authorized staff / assigned trainer / owning member explicitly
    },
    status: {
      type: String,
      enum: ENROLLMENT_STATUSES,
      default: 'Pending',
      index: true,
    },
    requiresApproval: {
      type: Boolean,
      default: true,
    },
    totalSessions: {
      type: Number,
      default: 0,
      min: 0,
    },
    remainingSessions: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedSessions: {
      type: Number,
      default: 0,
      min: 0,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    priceQuoted: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
  },
  { timestamps: true }
);

trainingEnrollmentSchema.index({ trainerId: 1, status: 1, createdAt: -1 });
trainingEnrollmentSchema.index({ userId: 1, status: 1, createdAt: -1 });

const TrainingEnrollment = mongoose.model('TrainingEnrollment', trainingEnrollmentSchema);
export default TrainingEnrollment;
