import mongoose from 'mongoose';

const dayScheduleSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 }, // 0=Sun ... 6=Sat
    isWorking: { type: Boolean, default: true },
    startTime: { type: String, default: '06:00' }, // HH:MM (24h IST)
    endTime: { type: String, default: '21:00' },
    breakStart: { type: String, default: '13:00' },
    breakEnd: { type: String, default: '15:00' },
  },
  { _id: false }
);

const unavailableDateSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, trim: true }, // YYYY-MM-DD (IST)
    reason: { type: String, trim: true, maxlength: 200, default: 'Holiday / Unavailable' },
  },
  { _id: false }
);

export const DEFAULT_WEEKLY_SCHEDULE = [
  { dayOfWeek: 0, isWorking: false, startTime: '07:00', endTime: '14:00', breakStart: '', breakEnd: '' },
  { dayOfWeek: 1, isWorking: true, startTime: '06:00', endTime: '21:00', breakStart: '13:00', breakEnd: '15:00' },
  { dayOfWeek: 2, isWorking: true, startTime: '06:00', endTime: '21:00', breakStart: '13:00', breakEnd: '15:00' },
  { dayOfWeek: 3, isWorking: true, startTime: '06:00', endTime: '21:00', breakStart: '13:00', breakEnd: '15:00' },
  { dayOfWeek: 4, isWorking: true, startTime: '06:00', endTime: '21:00', breakStart: '13:00', breakEnd: '15:00' },
  { dayOfWeek: 5, isWorking: true, startTime: '06:00', endTime: '21:00', breakStart: '13:00', breakEnd: '15:00' },
  { dayOfWeek: 6, isWorking: true, startTime: '06:00', endTime: '19:00', breakStart: '13:00', breakEnd: '14:30' },
];

const trainerAvailabilitySchema = new mongoose.Schema(
  {
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      required: true,
      unique: true,
    },
    weeklySchedule: {
      type: [dayScheduleSchema],
      default: () => DEFAULT_WEEKLY_SCHEDULE,
    },
    slotDurationMinutes: {
      type: Number,
      default: 60,
      min: 15,
      max: 180,
    },
    unavailableDates: {
      type: [unavailableDateSchema],
      default: [],
    },
    isAcceptingBookings: {
      type: Boolean,
      default: true,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
  },
  { timestamps: true }
);

const TrainerAvailability = mongoose.model('TrainerAvailability', trainerAvailabilitySchema);
export default TrainerAvailability;
