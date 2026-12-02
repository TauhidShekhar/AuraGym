import mongoose from 'mongoose';

const serviceItemSchema = new mongoose.Schema(
  {
    id: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    image: { type: String, trim: true, default: '' },
    trainingType: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: '' },
    schedule: { type: String, trim: true, default: '' },
    priceLabel: { type: String, trim: true, default: '' },
    benefits: { type: [String], default: [] },
    protocol: { type: String, trim: true, default: '' },
    isFeatured: { type: Boolean, default: false },
    isVisible: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const whyChooseItemSchema = new mongoose.Schema(
  {
    id: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    tag: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const faqItemSchema = new mongoose.Schema(
  {
    category: { type: String, trim: true, default: 'General' },
    question: { type: String, trim: true, required: true },
    answer: { type: String, trim: true, required: true },
    isEnabled: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const testimonialItemSchema = new mongoose.Schema(
  {
    quote: { type: String, trim: true, required: true },
    author: { type: String, trim: true, required: true },
    meta: { type: String, trim: true, default: '' },
    avatar: { type: String, trim: true, default: '' },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    isApproved: { type: Boolean, default: true },
    isPublished: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

const achievementItemSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, required: true },
    value: { type: String, trim: true, required: true },
    detail: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const emailTemplateSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true, required: true },
    label: { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, required: true },
    textBody: { type: String, trim: true, default: '' },
    htmlBody: { type: String, trim: true, default: '' },
    isEnabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const pageSeoOverrideSchema = new mongoose.Schema(
  {
    path: { type: String, trim: true, required: true },
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    noIndex: { type: Boolean, default: false },
  },
  { _id: false }
);

const websiteSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'default',
      unique: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    gymName: { type: String, default: 'Aura Gym', trim: true },
    logo: { type: String, default: '' },
    heroBadgeText: { type: String, default: 'Strength • Conditioning • Digital Member Portal' },
    heroTitle: { type: String, default: 'BUILD YOUR STRONGER SELF' },
    heroSubtitle: { type: String, default: '' },
    heroDescription: { type: String, default: '' },
    heroImages: { type: [String], default: [] },
    heroVideoUrl: { type: String, default: '' },
    ctaText: { type: String, default: 'Explore Memberships' },
    ctaLink: { type: String, default: '/plans' },
    secondaryCtaText: { type: String, default: 'Join Now' },
    secondaryCtaLink: { type: String, default: '/services' },
    aboutHeading: { type: String, default: '' },
    aboutContent: { type: String, default: '' },
    aboutStory: { type: String, default: '' },
    aboutMission: { type: String, default: '' },
    aboutVision: { type: String, default: '' },
    aboutPhilosophy: { type: String, default: '' },
    aboutImages: { type: [String], default: [] },
    achievements: { type: [achievementItemSchema], default: [] },
    facilities: { type: [String], default: [] },
    trainingPrograms: { type: [serviceItemSchema], default: [] },
    services: { type: [serviceItemSchema], default: [] },
    whyChooseItems: { type: [whyChooseItemSchema], default: [] },
    faqItems: { type: [faqItemSchema], default: [] },
    testimonials: { type: [testimonialItemSchema], default: [] },
    announcementBanner: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: '' },
      linkText: { type: String, default: '' },
      linkUrl: { type: String, default: '' },
      variant: { type: String, enum: ['accent', 'info', 'warning'], default: 'accent' },
      expiresAt: { type: Date, default: null },
    },
    finalCta: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      primaryText: { type: String, default: '' },
      primaryLink: { type: String, default: '/plans' },
      secondaryText: { type: String, default: '' },
      secondaryLink: { type: String, default: '/contact' },
    },
    contactPage: {
      heading: { type: String, default: '' },
      subtitle: { type: String, default: '' },
      mapLink: { type: String, default: '' },
    },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    openingHours: { type: String, default: '' },
    socialLinks: {
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      facebook: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      twitter: { type: String, default: '' },
    },
    footerContent: { type: String, default: '' },
    seo: {
      defaultTitle: { type: String, default: '' },
      defaultDescription: { type: String, default: '' },
      keywords: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      canonicalBaseUrl: { type: String, default: '' },
      pageOverrides: { type: [pageSeoOverrideSchema], default: [] },
    },
    theme: {
      siteTitle: { type: String, default: 'Aura Gym' },
      siteDescription: { type: String, default: '' },
      faviconUrl: { type: String, default: '' },
      accentColor: { type: String, default: '#E53935' },
      secondaryColor: { type: String, default: '#1B1B1B' },
      maintenanceMode: { type: Boolean, default: false },
      maintenanceMessage: {
        type: String,
        default: 'Aura Gym portal is undergoing scheduled maintenance. Please check back shortly.',
      },
    },
    sectionVisibility: {
      showAnnouncement: { type: Boolean, default: true },
      showHero: { type: Boolean, default: true },
      showStats: { type: Boolean, default: true },
      showAbout: { type: Boolean, default: true },
      showPrograms: { type: Boolean, default: true },
      showWhyChoose: { type: Boolean, default: true },
      showTrainers: { type: Boolean, default: true },
      showGallery: { type: Boolean, default: true },
      showPlans: { type: Boolean, default: true },
      showTestimonials: { type: Boolean, default: true },
      showFaq: { type: Boolean, default: true },
      showFinalCta: { type: Boolean, default: true },
    },
    sectionOrder: {
      type: [String],
      default: [
        'hero',
        'stats',
        'about',
        'programs',
        'whyChoose',
        'trainers',
        'gallery',
        'plans',
        'testimonials',
        'faq',
        'finalCta',
      ],
    },
    smtpSettings: {
      enabled: { type: Boolean, default: false },
      host: { type: String, default: '' },
      port: { type: Number, default: 587 },
      secure: { type: Boolean, default: false },
      user: { type: String, default: '' },
      encryptedPassword: { type: String, default: '', select: false },
      fromName: { type: String, default: 'Aura Gym' },
      fromEmail: { type: String, default: '' },
      replyTo: { type: String, default: '' },
    },
    notificationSettings: {
      contactRecipientEmail: { type: String, default: '' },
      additionalRecipientEmails: { type: [String], default: [] },
      sendContactAlerts: { type: Boolean, default: true },
      sendInquiryAutoReply: { type: Boolean, default: true },
      sendWelcomeEmails: { type: Boolean, default: true },
      sendPasswordResetEmails: { type: Boolean, default: true },
      sendPaymentConfirmations: { type: Boolean, default: true },
      sendPaymentFailedAlerts: { type: Boolean, default: true },
      sendRefundAlerts: { type: Boolean, default: true },
      sendExpiryReminders: { type: Boolean, default: true },
      sendCancellationAlerts: { type: Boolean, default: true },
      sendAccountStatusAlerts: { type: Boolean, default: true },
      templates: { type: [emailTemplateSchema], default: [] },
    },
    securitySettings: {
      emailVerificationRequired: { type: Boolean, default: false },
      allowSelfRegistration: { type: Boolean, default: true },
      sessionTimeoutLabel: { type: String, default: '24h' },
    },
    trainingSettings: {
      requireEnrollmentApproval: { type: Boolean, default: true },
      autoAssignTrainerEnabled: { type: Boolean, default: true },
      allowGuestEnrollment: { type: Boolean, default: true },
      allowMemberReschedule: { type: Boolean, default: true },
      cancellationNoticeHours: { type: Number, default: 12, min: 0, max: 168 },
      bookingWindowDays: { type: Number, default: 30, min: 1, max: 180 },
    },
    floatingActions: {
      enabled: { type: Boolean, default: true },
      showOnPublic: { type: Boolean, default: true },
      desktopVisible: { type: Boolean, default: true },
      mobileVisible: { type: Boolean, default: true },
      scrollThreshold: { type: Number, default: 300, min: 50, max: 2000 },
      backToTopEnabled: { type: Boolean, default: true },
      backToTopStyle: { type: String, enum: ['dark', 'accent', 'glass'], default: 'dark' },
      whatsappEnabled: { type: Boolean, default: true },
      whatsappNumber: { type: String, default: '' },
      whatsappMessage: {
        type: String,
        default: 'Hello Aura Gym! I would like to know more about your membership plans and training programs.',
      },
      callEnabled: { type: Boolean, default: true },
      callNumber: { type: String, default: '' },
      position: { type: String, enum: ['right', 'left'], default: 'right' },
      bottomOffset: { type: Number, default: 20, min: 8, max: 120 },
      buttonSize: { type: Number, default: 48, min: 40, max: 64 },
      buttonGap: { type: Number, default: 12, min: 6, max: 28 },
    },
  },
  { timestamps: true }
);

const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema);
export default WebsiteSettings;
