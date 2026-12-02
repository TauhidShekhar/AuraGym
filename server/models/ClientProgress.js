import mongoose from 'mongoose';

const performanceMetricSchema = new mongoose.Schema(
  {
    exercise: { type: String, required: true, trim: true, maxlength: 80 },
    metric: { type: String, trim: true, maxlength: 60, default: 'Weight' },
    value: { type: String, required: true, trim: true, maxlength: 40 },
  },
  { _id: false }
);

const clientProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      required: true,
      index: true,
    },
    enrollmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingEnrollment',
      default: null,
    },
    progressDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    consistencyScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    goalProgressPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    strengthMilestones: {
      type: [String],
      default: [],
    },
    exercisePerformance: {
      type: [performanceMetricSchema],
      default: [],
    },
    attendanceSummary: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    observations: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    optionalMetrics: {
      consented: { type: Boolean, default: false },
      weightKg: { type: Number, min: 20, max: 350, default: null },
      bodyFatPercent: { type: Number, min: 2, max: 70, default: null },
    },
  },
  { timestamps: true }
);

clientProgressSchema.index({ userId: 1, progressDate: -1 });
clientProgressSchema.index({ trainerId: 1, userId: 1, progressDate: -1 });

const ClientProgress = mongoose.model('ClientProgress', clientProgressSchema);
export default ClientProgress;
