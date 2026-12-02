import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Trainer from '../models/Trainer.js';
import TrainerCategory from '../models/TrainerCategory.js';
import TrainingProgram from '../models/TrainingProgram.js';
import TrainingPackage from '../models/TrainingPackage.js';
import TrainerAvailability, { DEFAULT_WEEKLY_SCHEDULE } from '../models/TrainerAvailability.js';
import User from '../models/User.js';
import WebsiteSettings from '../models/WebsiteSettings.js';

export const DEFAULT_TRAINER_CATEGORIES = [
  { name: 'Strength Training', slug: 'strength-training', description: 'Progressive barbell, dumbbell, and compound strength systems.', icon: 'Dumbbell', displayOrder: 1 },
  { name: 'Fat Loss', slug: 'fat-loss', description: 'Sustainable metabolic conditioning and body recomposition coaching.', icon: 'Flame', displayOrder: 2 },
  { name: 'Muscle Building', slug: 'muscle-building', description: 'Structured hypertrophy splits engineered for lean muscle gain.', icon: 'Zap', displayOrder: 3 },
  { name: 'Weight Training', slug: 'weight-training', description: 'Guided free-weight and machine mastery for all fitness levels.', icon: 'Dumbbell', displayOrder: 4 },
  { name: 'Functional Fitness', slug: 'functional-fitness', description: 'Multi-planar movement, core stability, and athletic stamina.', icon: 'Activity', displayOrder: 5 },
  { name: 'HIIT', slug: 'hiit', description: 'High-intensity metabolic intervals tailored to heart-rate zones.', icon: 'Timer', displayOrder: 6 },
  { name: 'Yoga & Mobility', slug: 'yoga-and-mobility', description: 'Joint range of motion, recovery flow, and breathwork conditioning.', icon: 'HeartHandshake', displayOrder: 7 },
  { name: 'Cardio & Conditioning', slug: 'cardio-and-conditioning', description: 'Aerobic capacity, ergometer work, and endurance pacing.', icon: 'HeartPulse', displayOrder: 8 },
  { name: 'Powerlifting', slug: 'powerlifting', description: 'Competition squat, bench press, and deadlift peak programming.', icon: 'Award', displayOrder: 9 },
  { name: 'Boxing / MMA Fitness', slug: 'boxing-mma-fitness', description: 'Bag work, footwork, rotational power, and fight conditioning.', icon: 'Shield', displayOrder: 10 },
  { name: 'Rehabilitation & Posture', slug: 'rehabilitation-and-posture', description: 'Pain-free movement mechanics and postural imbalance correction.', icon: 'CheckCircle2', displayOrder: 11 },
  { name: 'Nutrition Coaching', slug: 'nutrition-coaching', description: 'Macro-calibrated meal habits supporting performance and recovery.', icon: 'Sparkles', displayOrder: 12 },
];

const SAMPLE_TRAINERS = [
  {
    name: 'Vikram Rathore',
    slug: 'vikram-rathore',
    designation: 'Head Strength & Powerlifting Coach',
    specialization: 'Strength & Conditioning',
    categories: ['Strength Training', 'Powerlifting', 'Muscle Building', 'Weight Training'],
    shortIntro: 'NSCA CSCS coach specializing in raw barbell strength, injury-free biomechanics, and progressive overload.',
    bio: 'With over 9 years coaching competitive lifters and busy working professionals, Vikram builds measurable 12-week strength blocks focused on clean squat, bench, deadlift, and accessory mechanics.',
    philosophy: 'Consistency beats intensity spikes. Master the rep with flawless bracing, and heavy numbers follow naturally.',
    coachingApproach: 'Video movement audits, RPE-calibrated weekly progression, and structured deload cycles.',
    languages: ['English', 'Hindi', 'Punjabi'],
    qualifications: ['B.P.Ed Sports Science', 'NSCA Certified Strength & Conditioning Specialist (CSCS)'],
    certifications: ['NSCA CSCS', 'IPF Level 2 Coaching', 'Precision Nutrition L1'],
    skills: ['Barbell Mechanics', 'Hypertrophy Programming', 'Biomechanics Screening'],
    achievements: ['Coached 18 National-Level Powerlifters', '300+ Member Body Recomposition Journeys'],
    programs: ['Strength & Powerlifting Mastery', '90-Day Lean Transformation'],
    experienceYears: 9,
    availability: 'Mon–Sat, 06:00 AM – 08:00 PM IST',
    contactEmail: 'coach.vikram@auragym.com',
    image: '/images/trainers/coach-vikram.jpg',
    description: 'Head coach guiding progressive barbell strength, hypertrophy cycles, and athletic posture.',
    autoAssignEnabled: true,
    featured: true,
    displayOrder: 1,
    isActive: true,
  },
  {
    name: 'Ananya Nair',
    slug: 'ananya-nair',
    designation: 'Lead Conditioning & Mobility Specialist',
    specialization: 'Fat Loss, HIIT & Mobility',
    categories: ['Fat Loss', 'HIIT', 'Yoga & Mobility', 'Rehabilitation & Posture', 'Nutrition Coaching'],
    shortIntro: 'Integrates metabolic conditioning, core stability, and joint mobility for sustainable body recomposition.',
    bio: 'Ananya brings 7 years of performance coaching combining kettlebell conditioning, metabolic circuits, and mobility restoration for executives, runners, and first-time lifters.',
    philosophy: 'Move pain-free first, build aerobic engine second, and track every small habit win weekly.',
    coachingApproach: 'Personalized energy-balance coaching, low-impact joint prep, and heart-rate zone intervals.',
    languages: ['English', 'Hindi', 'Malayalam'],
    qualifications: ['M.Sc Exercise Physiology', 'FMS Level 2 Functional Movement Specialist'],
    certifications: ['ACE Personal Trainer', 'FMS Level 2', 'RYT-200 Mobility'],
    skills: ['Metabolic Conditioning', 'Posture Correction', 'Core Stability'],
    achievements: ['Certified Sports Conditioning Mentor', '95% Client 12-Week Adherence Rate'],
    programs: ['90-Day Lean Transformation', 'Mobility & Posture Restoration'],
    experienceYears: 7,
    availability: 'Mon–Sat, 06:30 AM – 07:30 PM IST',
    contactEmail: 'coach.ananya@auragym.com',
    image: '/images/trainers/coach-ananya.jpg',
    description: 'Specialist in sustainable fat loss, functional conditioning, and pain-free posture.',
    autoAssignEnabled: true,
    featured: true,
    displayOrder: 2,
    isActive: true,
  },
  {
    name: 'Kabir Malhotra',
    slug: 'kabir-malhotra',
    designation: 'Athletic Performance & Combat Conditioning Coach',
    specialization: 'Functional Fitness & Boxing Conditioning',
    categories: ['Functional Fitness', 'Cardio & Conditioning', 'Boxing / MMA Fitness', 'Muscle Building'],
    shortIntro: 'Explosive athletic conditioning, sled/ergometer work, and combat stamina built for peak energy.',
    bio: 'Former state-level amateur boxer turned strength & conditioning specialist, Kabir crafts high-output functional sessions blending rotational power, hypertrophy accessories, and tactical stamina.',
    philosophy: 'Train like an athlete regardless of starting age — speed, coordination, and engine belong to everyone.',
    coachingApproach: 'Periodized power blocks paired with technical pad work and assault-bike conditioning.',
    languages: ['English', 'Hindi'],
    qualifications: ['Diploma in Athletic Conditioning (SAI)'],
    certifications: ['CrossFit Level 2', 'Certified Boxing Conditioning Coach'],
    skills: ['Boxing Conditioning', 'Athletic Power', 'HIIT Intervals'],
    achievements: ['State Amateur Boxing Medalist', 'Designed Aura Tactical Conditioning Curriculum'],
    programs: ['Functional Athletic & HIIT Lab'],
    experienceYears: 6,
    availability: 'Mon–Sat, 07:00 AM – 09:00 PM IST',
    contactEmail: 'coach.kabir@auragym.com',
    image: '',
    description: 'High-energy athletic conditioning, rotational core work, and combat stamina coaching.',
    autoAssignEnabled: true,
    featured: true,
    displayOrder: 3,
    isActive: true,
  },
];

export async function seedTraining({ connect = false, seedSampleRoster = true, createSampleTrainerAccount = false } = {}) {
  if (connect) {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set before running seedTraining.');
    }
    await connectDB();
  }

  let categoriesUpserted = 0;
  for (const cat of DEFAULT_TRAINER_CATEGORIES) {
    const res = await TrainerCategory.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, isActive: true } },
      { upsert: true }
    );
    if (res.upsertedCount) categoriesUpserted += 1;
  }

  // Ensure WebsiteSettings.trainingSettings defaults exist cleanly
  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' });
  if (settings && (!settings.trainingSettings || settings.trainingSettings.bookingWindowDays === undefined)) {
    settings.trainingSettings = {
      requireEnrollmentApproval: false,
      autoAssignTrainerEnabled: true,
      allowGuestEnrollment: true,
      allowMemberReschedule: true,
      cancellationNoticeHours: 12,
      bookingWindowDays: 30,
    };
    await settings.save();
  }

  let trainersCreated = 0;
  let programsCreated = 0;
  let packagesCreated = 0;
  let trainerUserCreated = false;

  if (seedSampleRoster) {
    const trainerIdsBySlug = {};

    for (const sample of SAMPLE_TRAINERS) {
      let trainerDoc = await Trainer.findOne({ slug: sample.slug });
      if (!trainerDoc) {
        trainerDoc = await Trainer.findOne({ name: sample.name });
      }
      if (!trainerDoc) {
        trainerDoc = await Trainer.create(sample);
        trainersCreated += 1;
      } else if (!trainerDoc.slug) {
        trainerDoc.slug = sample.slug;
        await trainerDoc.save();
      }
      trainerIdsBySlug[sample.slug] = trainerDoc._id;

      // Idempotent IST availability schedule
      const availExists = await TrainerAvailability.findOne({ trainerId: trainerDoc._id }).lean();
      if (!availExists) {
        await TrainerAvailability.create({
          trainerId: trainerDoc._id,
          timezone: 'Asia/Kolkata',
          slotDurationMinutes: 60,
          weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
          unavailableDates: [],
          isAcceptingBookings: true,
        });
      }
    }

    // Optionally link or seed sample Coach Portal account when requested or env configured
    const vikramId = trainerIdsBySlug['vikram-rathore'];
    if (createSampleTrainerAccount && vikramId) {
      const coachEmail = (process.env.SEED_TRAINER_EMAIL || 'coach.vikram@auragym.com').trim().toLowerCase();
      let coachUser = await User.findOne({ email: coachEmail });
      if (!coachUser) {
        const pw = process.env.SEED_TRAINER_PASSWORD || 'AuraCoach@2026';
        const passwordHash = await bcrypt.hash(pw, 12);
        coachUser = await User.create({
          name: 'Vikram Rathore',
          email: coachEmail,
          phone: '+91 9811100021',
          passwordHash,
          role: 'trainer',
          trainerProfileId: vikramId,
          isEmailVerified: true,
          isActive: true,
        });
        trainerUserCreated = true;
      }
      await Trainer.updateOne({ _id: vikramId, assignedUserId: null }, { $set: { assignedUserId: coachUser._id } });
    }

    const vikramIdList = vikramId ? [vikramId] : [];
    const ananyaIdList = trainerIdsBySlug['ananya-nair'] ? [trainerIdsBySlug['ananya-nair']] : [];
    const kabirIdList = trainerIdsBySlug['kabir-malhotra'] ? [trainerIdsBySlug['kabir-malhotra']] : [];
    const allThree = [...vikramIdList, ...ananyaIdList, ...kabirIdList];

    const SAMPLE_PROGRAMS = [
      {
        name: 'Strength & Powerlifting Mastery',
        slug: 'strength-and-powerlifting-mastery',
        image: '/images/trainers/program-strength.jpg',
        shortDescription: 'Progressive barbell block engineered around compound lifts, bracing, and measurable PRs.',
        detailedDescription:
          'A structured 12-week coaching block built around squat, bench press, deadlift, and targeted hypertrophy accessories. Every session includes movement prep, RPE load tracking, and biomechanical technique feedback.',
        category: 'Strength Training',
        fitnessLevel: 'Intermediate',
        durationWeeks: 12,
        sessionsPerWeek: 4,
        sessionDurationMinutes: 60,
        availableModes: ['One-to-One', 'Small Group'],
        assignedTrainers: [...vikramIdList, ...kabirIdList],
        maxCapacity: 2,
        price: 8999,
        discountPrice: 7499,
        includedServices: ['Biomechanical lift screening', 'Custom 4-day progression sheet', 'Weekly technique review'],
        requirements: ['Flat lifting shoes recommended', 'Cleared for heavy resistance loading'],
        featured: true,
        displayOrder: 1,
        isActive: true,
      },
      {
        name: '90-Day Lean Transformation',
        slug: '90-day-lean-transformation',
        image: '/images/trainers/coach-ananya.jpg',
        shortDescription: 'Structured fat loss and muscle retention combining resistance circuits with macro habits.',
        detailedDescription:
          'Designed for sustainable body recomposition without crash dieting. Balances full-body strength sessions, zone-2 & interval conditioning, weekly check-ins, and habit-based nutrition adjustments.',
        category: 'Fat Loss',
        fitnessLevel: 'All Levels',
        durationWeeks: 12,
        sessionsPerWeek: 3,
        sessionDurationMinutes: 60,
        availableModes: ['One-to-One', 'Small Group'],
        assignedTrainers: allThree,
        maxCapacity: 1,
        price: 9999,
        discountPrice: 8499,
        includedServices: ['In-gym conditioning coaching', 'Bi-weekly progress metrics', 'Daily protein & step targets'],
        requirements: ['Willingness to log workouts & adherence weekly'],
        featured: true,
        displayOrder: 2,
        isActive: true,
      },
      {
        name: 'Functional Athletic & HIIT Lab',
        slug: 'functional-athletic-and-hiit-lab',
        image: '/images/trainers/program-conditioning.jpg',
        shortDescription: 'Small-group or 1-on-1 metabolic conditioning, sled pushes, kettlebells, and combat stamina.',
        detailedDescription:
          'High-output athletic training combining sled work, SkiErg/rower intervals, kettlebell complexes, and heavy-bag conditioning to rapidly elevate work capacity and agility.',
        category: 'Functional Fitness',
        fitnessLevel: 'All Levels',
        durationWeeks: 8,
        sessionsPerWeek: 3,
        sessionDurationMinutes: 60,
        availableModes: ['Group Session', 'Small Group', 'One-to-One'],
        assignedTrainers: [...kabirIdList, ...ananyaIdList],
        maxCapacity: 6,
        price: 5499,
        discountPrice: null,
        includedServices: ['Heart-rate zone intervals', 'Agility & rotational core circuits', 'Hand wraps tutorial'],
        requirements: ['Cross-training shoes & water bottle'],
        featured: true,
        displayOrder: 3,
        isActive: true,
      },
      {
        name: 'Mobility & Posture Restoration',
        slug: 'mobility-and-posture-restoration',
        image: '/images/trainers/coach-ananya.jpg',
        shortDescription: 'Desk-posture corrective training, thoracic/hip mobility, and pain-free foundational strength.',
        detailedDescription:
          'Ideal for beginners returning from sedentary routines or minor stiffness. Focuses on scapular control, hip flexor release, core bracing, and safe strength transitions.',
        category: 'Yoga & Mobility',
        fitnessLevel: 'Beginner',
        durationWeeks: 6,
        sessionsPerWeek: 2,
        sessionDurationMinutes: 45,
        availableModes: ['One-to-One'],
        assignedTrainers: ananyaIdList,
        maxCapacity: 1,
        price: 4999,
        discountPrice: null,
        includedServices: ['FMS posture baseline screen', '15-min daily desk mobility flow', 'Guided core stability progression'],
        requirements: ['Medical clearance if recovering from acute injury'],
        featured: false,
        displayOrder: 4,
        isActive: true,
      },
    ];

    const programIdsBySlug = {};
    for (const prog of SAMPLE_PROGRAMS) {
      let progDoc = await TrainingProgram.findOne({ slug: prog.slug });
      if (!progDoc) {
        progDoc = await TrainingProgram.create(prog);
        programsCreated += 1;
      }
      programIdsBySlug[prog.slug] = progDoc._id;
    }

    const SAMPLE_PACKAGES = [
      {
        name: 'Single Assessment & 1-on-1 Trial',
        slug: 'single-assessment-1on1-trial',
        trainingType: 'One-to-One',
        sessionCount: 1,
        validityDays: 14,
        price: 999,
        discountPrice: 799,
        programId: programIdsBySlug['strength-and-powerlifting-mastery'],
        eligibleTrainers: allThree,
        refundPolicy: '100% refundable if cancelled 12 hours prior to booked session.',
        description: 'Comprehensive movement screen plus a full 60-minute coached floor session.',
        displayOrder: 1,
        isActive: true,
      },
      {
        name: '5-Session Kickstart Pack',
        slug: '5-session-kickstart-pack',
        trainingType: 'One-to-One',
        sessionCount: 5,
        validityDays: 30,
        price: 4500,
        discountPrice: 3999,
        programId: programIdsBySlug['90-day-lean-transformation'],
        eligibleTrainers: allThree,
        refundPolicy: 'Full refund available within 7 days before the first session is attended.',
        description: 'Build technique mastery and custom workout habits across five coached sessions.',
        displayOrder: 2,
        isActive: true,
      },
      {
        name: '10-Session Transformation Pack',
        slug: '10-session-transformation-pack',
        trainingType: 'One-to-One',
        sessionCount: 10,
        validityDays: 60,
        price: 8999,
        discountPrice: 7499,
        programId: programIdsBySlug['90-day-lean-transformation'],
        eligibleTrainers: allThree,
        refundPolicy: 'Full refund before first session; pro-rata credit hold allowed on medical leave.',
        description: 'Complete 10-session 1-on-1 coaching with custom workout plan & progress tracking.',
        displayOrder: 3,
        isActive: true,
      },
      {
        name: 'Monthly Elite PT (16 Sessions)',
        slug: 'monthly-elite-pt-16-sessions',
        trainingType: 'One-to-One',
        sessionCount: 16,
        validityDays: 35,
        price: 12999,
        discountPrice: 10999,
        programId: programIdsBySlug['strength-and-powerlifting-mastery'],
        eligibleTrainers: allThree,
        refundPolicy: 'Eligible for full refund prior to first completed session within 7 days.',
        description: 'High-frequency 4x/week personal coaching, workout programming, and PR monitoring.',
        displayOrder: 4,
        isActive: true,
      },
    ];

    for (const pkg of SAMPLE_PACKAGES) {
      const exists = await TrainingPackage.findOne({ slug: pkg.slug }).lean();
      if (!exists) {
        await TrainingPackage.create(pkg);
        packagesCreated += 1;
      }
    }
  }

  return {
    database: mongoose.connection.name || null,
    categoriesUpserted,
    trainersCreated,
    programsCreated,
    packagesCreated,
    trainerUserCreated,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  seedTraining({ connect: true, seedSampleRoster: true, createSampleTrainerAccount: true })
    .then(async (summary) => {
      console.info('Training seed completed:', JSON.stringify(summary));
      await disconnectDB();
    })
    .catch(async (err) => {
      console.error('Training seed failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
