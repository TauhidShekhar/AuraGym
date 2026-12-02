import mongoose from 'mongoose';

const exerciseItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    muscleGroup: { type: String, trim: true, maxlength: 80, default: '' },
    equipment: { type: String, trim: true, maxlength: 80, default: '' },
    sets: { type: Number, min: 1, max: 30, default: 3 },
    reps: { type: String, trim: true, maxlength: 40, default: '10-12' },
    duration: { type: String, trim: true, maxlength: 40, default: '' },
    restSeconds: { type: Number, min: 0, max: 600, default: 60 },
    demoMediaUrl: { type: String, trim: true, maxlength: 400, default: '' },
    instructions: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { _id: false }
);

const workoutDaySchema = new mongoose.Schema(
  {
    dayLabel: { type: String, required: true, trim: true, maxlength: 40 },
    focus: { type: String, trim: true, maxlength: 80, default: '' },
    exercises: { type: [exerciseItemSchema], default: [] },
  },
  { _id: false }
);

const workoutPlanSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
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
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingProgram',
      default: null,
    },
    goal: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Completed', 'Archived'],
      default: 'Active',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    weeklyDays: {
      type: [workoutDaySchema],
      default: [],
    },
  },
  { timestamps: true }
);

workoutPlanSchema.index({ userId: 1, status: 1, createdAt: -1 });
workoutPlanSchema.index({ trainerId: 1, userId: 1 });

const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);
export default WorkoutPlan;
