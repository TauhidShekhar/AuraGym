import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { TRAINING_MODES } from './TrainingProgram.js';

export const BOOKING_STATUSES = [
  'Pending',
  'Awaiting Payment',
  'Confirmed',
  'Assigned',
  'Rescheduled',
  'Completed',
  'Cancelled',
  'Rejected',
];

export const ACTIVE_OCCUPYING_BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Assigned',
  'Rescheduled',
];

const trainingBookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      required: true,
      default: () => `BK-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    },
    enrollmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingEnrollment',
      default: null,
      index: true,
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
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      required: true,
      index: true,
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingProgram',
      required: true,
      index: true,
    },
    trainingType: {
      type: String,
      enum: TRAINING_MODES,
      default: 'One-to-One',
    },
    sessionDate: {
      type: String, // YYYY-MM-DD in Asia/Kolkata
      required: true,
      index: true,
    },
    startTime: {
      type: String, // HH:MM 24h in Asia/Kolkata
      required: true,
    },
    endTime: {
      type: String, // HH:MM 24h in Asia/Kolkata
      required: true,
    },
    durationMinutes: {
      type: Number,
      default: 60,
      min: 15,
      max: 240,
    },
    startAt: {
      type: Date,
      required: true,
      index: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Confirmed',
      index: true,
    },
    trainerNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    memberNotes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    rescheduledFrom: {
      sessionDate: { type: String, default: '' },
      startTime: { type: String, default: '' },
      endTime: { type: String, default: '' },
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  { timestamps: true }
);

trainingBookingSchema.index({ trainerId: 1, sessionDate: 1, status: 1 });
trainingBookingSchema.index({ trainerId: 1, startAt: 1, endAt: 1 });
trainingBookingSchema.index({ userId: 1, startAt: -1 });

const TrainingBooking = mongoose.model('TrainingBooking', trainingBookingSchema);
export default TrainingBooking;
