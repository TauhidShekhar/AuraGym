import mongoose from 'mongoose';
import env from '../config/env.js';
import WebsiteSettings from '../models/WebsiteSettings.js';

export const DEFAULT_WEBSITE_SETTINGS = {
  singletonKey: 'default',
  gymName: 'Aura Gym',
  heroTitle: 'BUILD YOUR STRONGER SELF',
  heroSubtitle:
    'Train in a focused dark-luxury environment with calibrated strength equipment, dedicated conditioning zones, experienced floor trainers, and transparent online memberships.',
  ctaText: 'Explore Memberships',
  secondaryCtaText: 'Join Now',
  aboutContent:
    'Aura Gym combines competition-grade strength equipment, structured conditioning zones, and transparent digital membership management in one focused performance sanctuary.',
  aboutMission:
    'Provide a welcoming, high-standard gym floor supported by experienced trainers and a clear, dependable online membership experience with zero hidden complexity.',
  aboutVision:
    'Set the benchmark for modern community gyms by uniting physical training excellence with transparent digital tools for members and administrators alike.',
  aboutPhilosophy:
    'Our Monthly, Half-Yearly, and Yearly memberships reflect a discipline-first approach—letting members pick the term that matches their commitment without surprise lock-in tricks.',
  facilities: [
    'Calibrated Power Racks & Deadlifting Platforms',
    'Dedicated Metabolic Conditioning Turf & Ergometers',
    'Private Recovery Showers & Digital Locker Rooms',
    'Floor Trainer Support & Form Assessments',
  ],
  services: [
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
  ],
  whyChooseItems: [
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
  ],
  faqItems: [
    {
      category: 'Memberships',
      question: 'What membership plans does Aura Gym offer?',
      answer:
        'Aura Gym offers three primary plans: Monthly (1 calendar month), Half-Yearly (6 calendar months), and Yearly (12 calendar months). Plan prices and benefits are configured by the gym administrator.',
    },
    {
      category: 'Memberships',
      question: 'How are membership start and expiry dates calculated?',
      answer:
        'Membership durations are calculated using calendar months in the Asia/Kolkata timezone on the backend server so expiry boundaries remain consistent and accurate.',
    },
    {
      category: 'Memberships',
      question: 'What happens if I renew while my current membership is still active?',
      answer:
        'Under our renewal policy, if you already have an Active membership and purchase another plan, the new membership starts automatically after your existing membership expires without overwriting your history.',
    },
    {
      category: 'Memberships',
      question: 'Can I view my past memberships and remaining days?',
      answer:
        'Yes. Once logged in, your Member Dashboard shows your current Membership ID, status, start date, expiry date, remaining days, and complete Membership History.',
    },
    {
      category: 'Payments',
      question: 'Which payment gateway is used for online memberships?',
      answer:
        'Online membership purchases are processed securely through Razorpay Checkout, supporting UPI, cards, net banking, and wallets enabled on the gateway.',
    },
    {
      category: 'Payments',
      question: 'When does my membership become Active after payment?',
      answer:
        'Memberships are activated only after server-side Razorpay signature verification or verified webhook confirmation. Pending or failed payments never activate a membership.',
    },
    {
      category: 'Payments',
      question: 'Where can I find my payment receipts?',
      answer:
        'Every verified transaction is saved in your Member Dashboard under Payment History with Order ID, Payment ID, status, and receipt view/download options.',
    },
    {
      category: 'General Gym',
      question: 'Do I need an account before purchasing a membership?',
      answer:
        'Yes. Registering an account ensures your membership record, expiry dates, and payment receipts remain securely tied to your personal profile.',
    },
    {
      category: 'General Gym',
      question: 'How do I contact Aura Gym for facility inquiries?',
      answer:
        'You can reach out using the Contact page inquiry form, phone, or concierge email. Submitted inquiries are reviewed by the Aura Gym administration team.',
    },
    {
      category: 'General Gym',
      question: 'How can I reset my account password?',
      answer:
        'Use the Forgot Password link on the Login page to receive a secure, time-limited password reset link via email.',
    },
  ],
  testimonials: [
    {
      quote:
        'Clean lifting platforms, serious atmosphere, and zero guessing with membership renewals. Easily the most disciplined gym floor in the district.',
      author: 'Arjun Nair',
      meta: 'Yearly Member',
    },
    {
      quote:
        'Signing up online and tracking expiry dates from the member dashboard took under two minutes. Equipment maintenance is unmatched.',
      author: 'Priya Menon',
      meta: 'Half-Yearly Member',
    },
  ],
  address: '482 Performance Blvd, Athletic District',
  phone: '+91 98000 00000',
  email: 'concierge@auragym.com',
  openingHours: 'Mon – Sat: 05:00 AM – 11:00 PM | Sun: 06:00 AM – 09:00 PM',
  socialLinks: {
    instagram: 'https://instagram.com/auragym',
    youtube: 'https://youtube.com/@auragym',
    facebook: '',
    whatsapp: '+91 98000 00000',
    twitter: '',
  },
  floatingActions: {
    enabled: true,
    showOnPublic: true,
    desktopVisible: true,
    mobileVisible: true,
    scrollThreshold: 300,
    backToTopEnabled: true,
    backToTopStyle: 'dark',
    whatsappEnabled: true,
    whatsappNumber: '',
    whatsappMessage:
      'Hello Aura Gym! I would like to know more about your membership plans and training programs.',
    callEnabled: true,
    callNumber: '',
    position: 'right',
    bottomOffset: 20,
    buttonSize: 48,
    buttonGap: 12,
  },
  footerContent: '© Aura Gym. Strength, conditioning, and transparent online memberships.',
  notificationSettings: {
    contactRecipientEmail: env.EMAIL_USER || 'concierge@auragym.com',
    sendContactAlerts: true,
    sendPaymentConfirmations: true,
    sendExpiryReminders: true,
  },
};

export async function seedSettings({ connect = false } = {}) {
  if (connect) {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set before seeding website settings.');
    }
    await mongoose.connect(env.MONGODB_URI);
  }

  const res = await WebsiteSettings.updateOne(
    { singletonKey: 'default' },
    { $setOnInsert: DEFAULT_WEBSITE_SETTINGS },
    { upsert: true }
  );

  return { inserted: res.upsertedCount > 0 };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  seedSettings({ connect: true })
    .then((result) => {
      console.info(
        result.inserted
          ? 'Seeded default WebsiteSettings document.'
          : 'WebsiteSettings document already exists; skipped.'
      );
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error('Failed to seed website settings:', err.message);
      process.exit(1);
    });
}
