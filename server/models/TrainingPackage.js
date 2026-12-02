import mongoose from 'mongoose';
import { TRAINING_MODES } from './TrainingProgram.js';

const trainingPackageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    trainingType: {
      type: String,
      enum: TRAINING_MODES,
      default: 'One-to-One',
    },
    sessionCount: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
    },
    validityDays: {
      type: Number,
      required: true,
      min: 1,
      max: 730,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingProgram',
      default: null,
      index: true,
    },
    eligibleTrainers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trainer',
      },
    ],
    refundPolicy: {
      type: String,
      trim: true,
      maxlength: 600,
      default: 'Full refund cancels unused PT package cleanly per Aura Gym policy; partial refunds preserve remaining active credits.',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 1,
      min: 0,
    },
  },
  { timestamps: true }
);

trainingPackageSchema.index({ isActive: 1, displayOrder: 1 });

const TrainingPackage = mongoose.model('TrainingPackage', trainingPackageSchema);
export default TrainingPackage;
