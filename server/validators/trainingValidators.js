import { z } from 'zod';
import { TRAINING_MODES, FITNESS_LEVELS } from '../models/TrainingProgram.js';
import { ENROLLMENT_STATUSES } from '../models/TrainingEnrollment.js';
import { BOOKING_STATUSES } from '../models/TrainingBooking.js';
import { ATTENDANCE_STATUSES } from '../models/TrainingAttendance.js';

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const slugOrIdParamSchema = z.object({
  slugOrId: z.string().trim().min(1).max(140),
});

export const trainerCategoryBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().max(300).optional().default(''),
  icon: z.string().trim().max(50).optional().default('Dumbbell'),
  displayOrder: z.coerce.number().int().min(0).optional().default(1),
  isActive: z.boolean().optional().default(true),
});

export const trainerCategoryUpdateSchema = trainerCategoryBodySchema.partial();

export const trainingProgramBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  image: z.string().trim().optional().default(''),
  shortDescription: z.string().trim().max(300).optional().default(''),
  detailedDescription: z.string().trim().max(3000).optional().default(''),
  category: z.string().trim().max(80).optional().default('Personal Training'),
  fitnessLevel: z.enum(FITNESS_LEVELS).optional().default('All Levels'),
  durationWeeks: z.coerce.number().int().min(1).max(104).optional().default(4),
  sessionsPerWeek: z.coerce.number().int().min(1).max(14).optional().default(3),
  sessionDurationMinutes: z.coerce.number().int().min(15).max(240).optional().default(60),
  availableModes: z.array(z.enum(TRAINING_MODES)).min(1).optional().default(['One-to-One']),
  assignedTrainers: z.array(objectIdString).optional().default([]),
  maxCapacity: z.coerce.number().int().min(1).max(50).optional().default(1),
  price: z.coerce.number().min(0).optional().default(0),
  discountPrice: z.coerce.number().min(0).nullable().optional(),
  includedServices: z.array(z.string().trim().min(1)).optional().default([]),
  requirements: z.array(z.string().trim().min(1)).optional().default([]),
  isActive: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  isArchived: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).optional().default(1),
  seoTitle: z.string().trim().max(160).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
});

export const trainingProgramUpdateSchema = trainingProgramBodySchema.partial();

export const trainingPackageBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  trainingType: z.enum(TRAINING_MODES).optional().default('One-to-One'),
  sessionCount: z.coerce.number().int().min(1).max(365),
  validityDays: z.coerce.number().int().min(1).max(730),
  price: z.coerce.number().positive(),
  discountPrice: z.coerce.number().min(0).nullable().optional(),
  programId: objectIdString.nullable().optional(),
  eligibleTrainers: z.array(objectIdString).optional().default([]),
  refundPolicy: z.string().trim().max(600).optional(),
  description: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
  displayOrder: z.coerce.number().int().min(0).optional().default(1),
});

export const trainingPackageUpdateSchema = trainingPackageBodySchema.partial();

export const trainerAvailabilityUpdateSchema = z.object({
  weeklySchedule: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        isWorking: z.boolean(),
        startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        breakStart: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/).optional().default(''),
        breakEnd: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/).optional().default(''),
      })
    )
    .length(7)
    .optional(),
  slotDurationMinutes: z.coerce.number().int().min(15).max(180).optional(),
  unavailableDates: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().trim().max(200).optional().default('Unavailable'),
      })
    )
    .optional(),
  isAcceptingBookings: z.boolean().optional(),
});

export const publicEnrollmentCreateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^[+]?[\d\s()-]{8,16}$/.test(v), 'Valid phone number required'),
  programId: objectIdString,
  packageId: objectIdString.nullable().optional(),
  trainerId: objectIdString.nullable().optional(),
  autoAssignTrainer: z.boolean().optional().default(false),
  trainingType: z.enum(TRAINING_MODES).optional().default('One-to-One'),
  preferredDays: z.array(z.string().trim().max(20)).optional().default([]),
  preferredTime: z.string().trim().max(40).optional().default(''),
  preferredStartDate: z.string().optional(),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  fitnessGoal: z.string().trim().max(300).optional().default(''),
  previousExperience: z.string().trim().max(200).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  healthConsentAccepted: z.boolean().optional().default(false),
  optionalHealthNote: z.string().trim().max(500).optional().default(''),
  website: z.string().optional(), // honeypot for public visitors
});

export const ptBookingCreateSchema = z.object({
  enrollmentId: objectIdString.nullable().optional(),
  programId: objectIdString,
  trainerId: objectIdString,
  trainingType: z.enum(TRAINING_MODES).optional().default('One-to-One'),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  memberNotes: z.string().trim().max(600).optional().default(''),
});

export const ptBookingUpdateSchema = z
  .object({
    status: z.enum(BOOKING_STATUSES).optional(),
    trainerId: objectIdString.optional(),
    sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    trainerNotes: z.string().trim().max(1000).optional(),
    adminNotes: z.string().trim().max(600).optional(),
    cancellationReason: z.string().trim().max(400).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide fields to update.' });

export const ptEnrollmentUpdateSchema = z
  .object({
    status: z.enum(ENROLLMENT_STATUSES).optional(),
    trainerId: objectIdString.nullable().optional(),
    adminNotes: z.string().trim().max(600).optional(),
    totalSessions: z.coerce.number().int().min(0).optional(),
    remainingSessions: z.coerce.number().int().min(0).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide enrollment fields to update.' });

export const ptAttendanceMarkSchema = z.object({
  bookingId: objectIdString,
  status: z.enum(ATTENDANCE_STATUSES),
  notes: z.string().trim().max(500).optional().default(''),
});

export const workoutPlanBodySchema = z.object({
  title: z.string().trim().min(2).max(140),
  userId: objectIdString,
  programId: objectIdString.nullable().optional(),
  goal: z.string().trim().max(300).optional().default(''),
  startDate: z.string().optional(),
  endDate: z.string().nullable().optional(),
  status: z.enum(['Active', 'Completed', 'Archived']).optional().default('Active'),
  notes: z.string().trim().max(1000).optional().default(''),
  weeklyDays: z
    .array(
      z.object({
        dayLabel: z.string().trim().min(1).max(40),
        focus: z.string().trim().max(80).optional().default(''),
        exercises: z
          .array(
            z.object({
              name: z.string().trim().min(1).max(120),
              description: z.string().trim().max(500).optional().default(''),
              muscleGroup: z.string().trim().max(80).optional().default(''),
              equipment: z.string().trim().max(80).optional().default(''),
              sets: z.coerce.number().int().min(1).max(30).optional().default(3),
              reps: z.string().trim().max(40).optional().default('10-12'),
              duration: z.string().trim().max(40).optional().default(''),
              restSeconds: z.coerce.number().int().min(0).max(600).optional().default(60),
              demoMediaUrl: z.string().trim().max(400).optional().default(''),
              instructions: z.string().trim().max(500).optional().default(''),
            })
          )
          .default([]),
      })
    )
    .default([]),
});

export const workoutPlanUpdateSchema = workoutPlanBodySchema.partial();

export const clientProgressBodySchema = z.object({
  userId: objectIdString,
  enrollmentId: objectIdString.nullable().optional(),
  progressDate: z.string().optional(),
  consistencyScore: z.coerce.number().min(0).max(100).nullable().optional(),
  goalProgressPercent: z.coerce.number().min(0).max(100).nullable().optional(),
  strengthMilestones: z.array(z.string().trim().min(1)).optional().default([]),
  exercisePerformance: z
    .array(
      z.object({
        exercise: z.string().trim().min(1).max(80),
        metric: z.string().trim().max(60).optional().default('Weight'),
        value: z.string().trim().min(1).max(40),
      })
    )
    .optional()
    .default([]),
  attendanceSummary: z.string().trim().max(200).optional().default(''),
  observations: z.string().trim().max(1000).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  optionalMetrics: z
    .object({
      consented: z.boolean().optional().default(false),
      weightKg: z.coerce.number().min(20).max(350).nullable().optional(),
      bodyFatPercent: z.coerce.number().min(2).max(70).nullable().optional(),
    })
    .optional(),
});

export const ptCreateOrderSchema = z.object({
  packageId: z.string().trim().min(1).max(100),
  enrollmentId: objectIdString.nullable().optional(),
  trainerId: objectIdString.nullable().optional(),
});

export const trainerProfileSelfUpdateSchema = z
  .object({
    shortIntro: z.string().trim().max(280).optional(),
    bio: z.string().trim().max(3000).optional(),
    philosophy: z.string().trim().max(1000).optional(),
    coachingApproach: z.string().trim().max(1000).optional(),
    availability: z.string().trim().max(120).optional(),
    languages: z.array(z.string().trim().min(1)).optional(),
    skills: z.array(z.string().trim().min(1)).optional(),
    introVideoUrl: z.string().trim().max(400).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide profile fields to update.' });
