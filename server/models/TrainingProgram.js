import mongoose from 'mongoose';

export const TRAINING_MODES = ['One-to-One', 'Small Group', 'Group Session'];
export const FITNESS_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

const trainingProgramSchema = new mongoose.Schema(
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
    image: {
      type: String,
      trim: true,
      default: '',
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    detailedDescription: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Personal Training',
      index: true,
    },
    fitnessLevel: {
      type: String,
      enum: FITNESS_LEVELS,
      default: 'All Levels',
    },
    durationWeeks: {
      type: Number,
      default: 4,
      min: 1,
      max: 104,
    },
    sessionsPerWeek: {
      type: Number,
      default: 3,
      min: 1,
      max: 14,
    },
    sessionDurationMinutes: {
      type: Number,
      default: 60,
      min: 15,
      max: 240,
    },
    availableModes: {
      type: [String],
      enum: TRAINING_MODES,
      default: ['One-to-One'],
    },
    assignedTrainers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trainer',
      },
    ],
    maxCapacity: {
      type: Number,
      default: 1,
      min: 1,
      max: 50,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    includedServices: {
      type: [String],
      default: [],
    },
    requirements: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 1,
      min: 0,
    },
    seoTitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    seoDescription: {
      type: String,
      trim: true,
      maxlength: 320,
      default: '',
    },
  },
  { timestamps: true }
);

trainingProgramSchema.index({ isActive: 1, isArchived: 1, featured: -1, displayOrder: 1 });

const TrainingProgram = mongoose.model('TrainingProgram', trainingProgramSchema);
export default TrainingProgram;
