export const SITE_SETTINGS_PLACEHOLDER = {
  gymName: 'Aura Gym',
  tagline: 'Strength, Conditioning & Modern Membership Management',
  heroTitle: 'BUILD YOUR STRONGER SELF',
  heroSubtitle:
    'Train in a focused dark-luxury environment with strength equipment, conditioning zones, experienced trainers, and transparent online memberships.',
  address: '482 Performance Blvd, Athletic District (Address configurable via Admin Settings)',
  phone: '+91 98000 00000',
  email: 'concierge@auragym.com',
  openingHours: [
    { days: 'Monday – Saturday', time: '05:00 AM – 11:00 PM' },
    { days: 'Sunday', time: '06:00 AM – 09:00 PM' },
  ],
  socialLinks: {
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
  },
};

export const MEMBERSHIP_PLANS = [
  {
    id: 'plan-monthly',
    tierLabel: 'Tier 01',
    badgeLabel: 'Flexible',
    name: 'Monthly Membership',
    slug: 'monthly',
    durationMonths: 1,
    price: 999,
    currency: 'INR',
    billingPeriodLabel: '/ 1 calendar month',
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
    footnote: '1 calendar month • Server time (Asia/Kolkata)',
  },
  {
    id: 'plan-half-yearly',
    tierLabel: 'Tier 02 // Recommended',
    badgeLabel: 'Most Popular',
    name: 'Half-Yearly Membership',
    slug: 'half-yearly',
    durationMonths: 6,
    price: 4999,
    originalPrice: 5994,
    currency: 'INR',
    billingPeriodLabel: '/ 6 calendar months',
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
    footnote: '6 calendar months • Server time (Asia/Kolkata)',
  },
  {
    id: 'plan-yearly',
    tierLabel: 'Tier 03',
    badgeLabel: 'Best Value',
    name: 'Yearly Membership',
    slug: 'yearly',
    durationMonths: 12,
    price: 8999,
    originalPrice: 11988,
    currency: 'INR',
    billingPeriodLabel: '/ 12 calendar months',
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
    footnote: '12 calendar months • Server time (Asia/Kolkata)',
  },
];

export const PLAN_COMPARISON_ROWS = [
  {
    category: 'Facility & Equipment Access',
    features: [
      { label: 'Full Gym Floor Access (Opening Hours)', monthly: true, halfYearly: true, yearly: true },
      { label: 'Strength & Free Weights Area', monthly: true, halfYearly: true, yearly: true },
      { label: 'Cardio & Conditioning Equipment', monthly: true, halfYearly: true, yearly: true },
      { label: 'Locker Room & Shower Facilities', monthly: true, halfYearly: true, yearly: true },
    ],
  },
  {
    category: 'Membership & Portal Features',
    features: [
      { label: 'Online Razorpay Purchase & Renewal', monthly: true, halfYearly: true, yearly: true },
      { label: 'Member Dashboard & Expiry Tracking', monthly: true, halfYearly: true, yearly: true },
      { label: 'Downloadable Payment Receipts', monthly: true, halfYearly: true, yearly: true },
      { label: 'Calendar-Month Validity (Asia/Kolkata)', monthly: '1 Month', halfYearly: '6 Months', yearly: '12 Months' },
      { label: 'Multi-Month Value Savings', monthly: '—', halfYearly: 'Save ₹995', yearly: 'Save ₹2,989' },
    ],
  },
];

export const WHY_CHOOSE_AURA = [
  {
    id: 'equipment',
    title: 'Quality Strength Equipment',
    description:
      'Power racks, free weights, benches, and plate-loaded machines arranged for safe, focused lifting.',
    tag: 'Strength Floor',
  },
  {
    id: 'trainers',
    title: 'Dedicated Floor Trainers',
    description:
      'Experienced trainers available on the gym floor to support proper form and structured training.',
    tag: 'Guidance',
  },
  {
    id: 'environment',
    title: 'Focused Dark Atmosphere',
    description:
      'Clean, well-maintained workout zones designed to eliminate distractions and elevate training discipline.',
    tag: 'Atmosphere',
  },
  {
    id: 'digital',
    title: 'Transparent Digital Access',
    description:
      'View plans, complete secure Razorpay checkout, track expiry dates, and download receipts anytime.',
    tag: 'Member Portal',
  },
];

export const TRAINING_PROGRAMS = [
  {
    id: 'strength-training',
    category: 'Barbell & Rack',
    title: 'Strength Training',
    description:
      'Build strength with structured workouts, progressive overload, power racks, and proper lifting mechanics.',
  },
  {
    id: 'muscle-building',
    category: 'Hypertrophy',
    title: 'Muscle Building',
    description:
      'Follow a consistent training approach focused on controlled volume, free weights, and targeted resistance work.',
  },
  {
    id: 'fat-loss-conditioning',
    category: 'Metabolic',
    title: 'Fat Loss & Conditioning',
    description:
      'Improve aerobic capacity and stamina with rowing machines, treadmills, stationary bikes, and interval blocks.',
  },
  {
    id: 'functional-training',
    category: 'Movement',
    title: 'Functional Training',
    description:
      'Develop core stability, mobility, and full-body coordination on open turf lanes with kettlebells and rigs.',
  },
  {
    id: 'personal-training',
    category: 'Coaching',
    title: 'Personal Training',
    description:
      'Work alongside floor coaches for form feedback, exercise selection, and individualized workout progression.',
  },
  {
    id: 'fitness-wellness',
    category: 'Longevity',
    title: 'Fitness & Wellness',
    description:
      'Maintain sustainable weekly habits for mobility, energy, posture, and active recovery in a focused space.',
  },
];

export const TRAINING_SERVICES = [
  {
    id: 'strength-training',
    category: 'Strength',
    title: 'Strength & Free Weights Floor',
    description:
      'Dedicated power racks, barbell platforms, dumbbells, and resistance machines built for progressive strength training.',
    benefits: [
      'Power racks and calibrated free-weight stations',
      'Compound and isolation machine coverage',
      'Spacious lifting lanes with clear safety spacing',
    ],
    protocol: 'Consistent progressive overload across structured weekly splits.',
  },
  {
    id: 'cardio-conditioning',
    category: 'Conditioning',
    title: 'Cardio & Endurance Zone',
    description:
      'Commercial cardio equipment dedicated to aerobic capacity, stamina building, and active recovery sessions.',
    benefits: [
      'Treadmills, rowers, and stationary conditioning bikes',
      'Warm-up and cool-down mobility space',
      'Accessible throughout all operational gym hours',
    ],
    protocol: 'Zone-based endurance and interval conditioning protocols.',
  },
  {
    id: 'functional-training',
    category: 'Functional',
    title: 'Functional Training Area',
    description:
      'Open turf and functional rig space supporting kettlebell work, core stability, and full-body movement patterns.',
    benefits: [
      'Turf lane for sleds, carries, and athletic drills',
      'Kettlebells, medicine balls, and bodyweight stations',
      'Versatile layout for mobility and dynamic warm-ups',
    ],
    protocol: 'Multi-planar movement, core control, and athletic conditioning.',
  },
  {
    id: 'locker-amenities',
    category: 'Facility',
    title: 'Locker & Shower Suites',
    description:
      'Clean changing rooms, secure day lockers, and shower facilities maintained continuously for member comfort.',
    benefits: [
      'Clean, well-lit changing and shower areas',
      'Sanitized common spaces and equipment upkeep',
      'Convenient pre-work and post-session readiness',
    ],
    protocol: 'Scheduled daily sanitization and facility readiness checks.',
  },
];

export const TRAINER_PLACEHOLDERS = [
  {
    id: 'trainer-1',
    name: 'Trainer Profile 01 (Placeholder)',
    specialization: 'Strength & Hypertrophy',
    experienceYears: 'Placeholder • Configurable in Admin',
    description:
      'Sample trainer slot ready for MongoDB integration. Administrators can add real trainer photos, bios, experience, and social links from the Admin Dashboard.',
    isPlaceholder: true,
  },
  {
    id: 'trainer-2',
    name: 'Trainer Profile 02 (Placeholder)',
    specialization: 'Cardio & Conditioning',
    experienceYears: 'Placeholder • Configurable in Admin',
    description:
      'Sample trainer slot ready for MongoDB integration. Trainers published in the Admin Dashboard will appear here automatically.',
    isPlaceholder: true,
  },
  {
    id: 'trainer-3',
    name: 'Trainer Profile 03 (Placeholder)',
    specialization: 'Functional Movement & Mobility',
    experienceYears: 'Placeholder • Configurable in Admin',
    description:
      'Sample trainer slot ready for MongoDB integration. Experience years, specialization, and social profiles are managed centrally.',
    isPlaceholder: true,
  },
];

export const TESTIMONIALS_PLACEHOLDERS = [
  {
    id: 'testimonial-1',
    quote:
      'Clean floor layout, solid free-weight equipment, and zero friction when renewing my membership online.',
    author: 'Sample Member Review 01',
    meta: 'Half-Yearly Plan (Placeholder)',
  },
  {
    id: 'testimonial-2',
    quote:
      'The dark minimalist atmosphere keeps every session focused. Checking my expiry date and receipts in the dashboard is effortless.',
    author: 'Sample Member Review 02',
    meta: 'Yearly Plan (Placeholder)',
  },
  {
    id: 'testimonial-3',
    quote:
      'Straightforward pricing with no hidden surprises. Great balance of strength equipment and conditioning space.',
    author: 'Sample Member Review 03',
    meta: 'Monthly Plan (Placeholder)',
  },
];

export const FAQ_CATEGORIES = [
  {
    id: 'membership',
    label: 'Memberships',
    items: [
      {
        question: 'What membership plans does Aura Gym offer?',
        answer:
          'Aura Gym offers three primary plans: Monthly (1 calendar month), Half-Yearly (6 calendar months), and Yearly (12 calendar months). Plan prices and benefits are configured by the gym administrator.',
      },
      {
        question: 'How are membership start and expiry dates calculated?',
        answer:
          'Membership durations are calculated using calendar months in the Asia/Kolkata timezone on the backend server so expiry boundaries remain consistent and accurate.',
      },
      {
        question: 'What happens if I renew while my current membership is still active?',
        answer:
          'Under our renewal policy, if you already have an Active membership and purchase another plan, the new membership starts automatically after your existing membership expires without overwriting your history.',
      },
      {
        question: 'Can I view my past memberships and remaining days?',
        answer:
          'Yes. Once logged in, your Member Dashboard shows your current Membership ID, status, start date, expiry date, remaining days, and complete Membership History.',
      },
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    items: [
      {
        question: 'Which payment gateway is used for online memberships?',
        answer:
          'Online membership purchases are processed securely through Razorpay Checkout, supporting UPI, cards, net banking, and wallets enabled on the gateway.',
      },
      {
        question: 'When does my membership become Active after payment?',
        answer:
          'Memberships are activated only after server-side Razorpay signature verification or verified webhook confirmation. Pending or failed payments never activate a membership.',
      },
      {
        question: 'Where can I find my payment receipts?',
        answer:
          'Every verified transaction is saved in your Member Dashboard under Payment History with Order ID, Payment ID, status, and receipt view/download options.',
      },
    ],
  },
  {
    id: 'general',
    label: 'General Gym',
    items: [
      {
        question: 'Do I need an account before purchasing a membership?',
        answer:
          'Yes. Registering an account ensures your membership record, expiry dates, and payment receipts remain securely tied to your personal profile.',
      },
      {
        question: 'How do I contact Aura Gym for facility inquiries?',
        answer:
          'You can reach out using the Contact page inquiry form, phone, or concierge email. Submitted inquiries are reviewed by the Aura Gym administration team.',
      },
      {
        question: 'How can I reset my account password?',
        answer:
          'Use the Forgot Password link on the Login page to receive a secure, time-limited password reset link via email.',
      },
    ],
  },
];
