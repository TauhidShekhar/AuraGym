import mongoose from 'mongoose';
import env from '../config/env.js';
import MembershipPlan from '../models/MembershipPlan.js';

export const DEFAULT_PLANS = [
  {
    name: 'Monthly Membership',
    slug: 'monthly',
    durationMonths: 1,
    price: 999,
    originalPrice: null,
    currency: 'INR',
    description: 'Ideal for short-term commitments and flexible monthly training.',
    discountLabel: '',
    isPopular: false,
    isActive: true,
    benefits: [
      'Full gym floor access during opening hours',
      'Strength & free-weight training equipment',
      'Cardio & conditioning equipment access',
      'Locker room and shower facilities',
      'Member dashboard & online payment receipts',
    ],
  },
  {
    name: 'Half-Yearly Membership',
    slug: 'half-yearly',
    durationMonths: 6,
    price: 4999,
    originalPrice: 5994,
    currency: 'INR',
    description: 'Consistent mid-term commitment for measurable strength and conditioning progress.',
    discountLabel: 'Save ₹995',
    isPopular: true,
    isActive: true,
    benefits: [
      'Everything included in Monthly Membership',
      'Uninterrupted 6 calendar-month membership validity',
      'Automatic renewal queuing after current expiry',
      'Priority floor support during peak training hours',
      'Downloadable Razorpay payment history & receipts',
    ],
  },
  {
    name: 'Yearly Membership',
    slug: 'yearly',
    durationMonths: 12,
    price: 8999,
    originalPrice: 11988,
    currency: 'INR',
    description: 'Full-year access at the lowest effective monthly rate for dedicated athletes.',
    discountLabel: 'Save ₹2,989',
    isPopular: false,
    isActive: true,
    benefits: [
      'Everything included in Half-Yearly Membership',
      'Full 12 calendar-month continuous gym access',
      'Lowest effective monthly rate across all tiers',
      'Complete membership & transaction history archive',
      'Seamless online renewal through member dashboard',
    ],
  },
];

export async function seedPlans({ connect = false } = {}) {
  if (connect) {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set before seeding plans.');
    }
    await mongoose.connect(env.MONGODB_URI);
  }

  let inserted = 0;
  let existing = 0;

  for (const plan of DEFAULT_PLANS) {
    const res = await MembershipPlan.updateOne(
      { slug: plan.slug },
      { $setOnInsert: plan },
      { upsert: true }
    );
    if (res.upsertedCount > 0) {
      inserted += 1;
    } else {
      existing += 1;
    }
  }

  return { inserted, existing, total: DEFAULT_PLANS.length };
}

const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  seedPlans({ connect: true })
    .then((result) => {
      console.info(`Seeded membership plans cleanly: inserted=${result.inserted}, skippedExisting=${result.existing}`);
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error('Failed to seed membership plans:', err.message);
      process.exit(1);
    });
}
