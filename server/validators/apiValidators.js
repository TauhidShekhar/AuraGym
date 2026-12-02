import { z } from 'zod';
import { IMAGE_USAGE_SECTIONS } from '../models/Gallery.js';
import { MEMBERSHIP_STATUSES } from '../models/Membership.js';
import { PAYMENT_STATUSES } from '../models/Payment.js';
import { CONTACT_FORM_TYPES, CONTACT_STATUSES } from '../models/ContactMessage.js';
import { ALL_PERMISSIONS } from '../config/permissions.js';

export const objectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format'),
});

export const membershipActionParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format'),
  action: z.enum(['suspend', 'resume', 'cancel', 'expire']),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  sort: z.string().trim().max(40).optional(),
});

export const planBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'),
  durationMonths: z.coerce.number().int().min(1).max(60),
  price: z.coerce.number().positive(),
  originalPrice: z.coerce.number().positive().nullable().optional(),
  currency: z.string().trim().toUpperCase().default('INR'),
  description: z.string().trim().max(400).optional(),
  discountLabel: z.string().trim().max(40).optional(),
  benefits: z.array(z.string().trim().min(1)).default([]),
  isPopular: z.boolean().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).optional().default(1),
  rules: z.string().trim().max(600).optional().default(''),
});

export const planUpdateSchema = planBodySchema.partial();

export const planStatusSchema = z.object({
  isActive: z.boolean(),
});

export const trainerBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  designation: z.string().trim().max(80).optional().default(''),
  image: z.string().trim().optional().default(''),
  gallery: z.array(z.string().trim()).optional().default([]),
  introVideoUrl: z.string().trim().max(400).optional().default(''),
  specialization: z.string().trim().min(2).max(120),
  categories: z.array(z.string().trim().min(1)).optional().default([]),
  shortIntro: z.string().trim().max(280).optional().default(''),
  bio: z.string().trim().max(3000).optional().default(''),
  languages: z.array(z.string().trim().min(1)).optional().default([]),
  qualifications: z.array(z.string().trim().min(1)).optional().default([]),
  certifications: z.array(z.string().trim().min(1)).optional().default([]),
  skills: z.array(z.string().trim().min(1)).optional().default([]),
  achievements: z.array(z.string().trim().min(1)).optional().default([]),
  philosophy: z.string().trim().max(1000).optional().default(''),
  coachingApproach: z.string().trim().max(1000).optional().default(''),
  programs: z.array(z.string().trim().min(1)).optional().default([]),
  experienceYears: z.coerce.number().int().min(0).max(60).optional().default(0),
  description: z.string().trim().max(1000).optional().default(''),
  availability: z.string().trim().max(120).optional().default(''),
  contactEmail: z.string().trim().email().or(z.literal('')).optional().default(''),
  assignedUserId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
  autoAssignEnabled: z.boolean().optional().default(true),
  socialLinks: z
    .object({
      instagram: z.string().trim().optional().default(''),
      linkedin: z.string().trim().optional().default(''),
      youtube: z.string().trim().optional().default(''),
    })
    .optional(),
  featured: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).optional().default(1),
  isActive: z.boolean().optional().default(true),
});

export const trainerUpdateSchema = trainerBodySchema.partial();

const imageUrlOrSitePath = z
  .string()
  .trim()
  .min(4, 'Image URL is required')
  .refine((v) => /^https?:\/\/.+/.test(v) || v.startsWith('/images/'), 'Must be a valid image URL or /images/ path');

export const galleryBodySchema = z.object({
  title: z.string().trim().max(140).optional().default(''),
  seoFilename: z.string().trim().max(160).optional().default(''),
  imageUrl: imageUrlOrSitePath,
  thumbnailUrl: z.string().trim().max(400).optional().default(''),
  cloudinaryPublicId: z.string().trim().max(260).optional().default(''),
  category: z.string().trim().max(60).optional().default('Gym Facilities'),
  usageSection: z.enum(IMAGE_USAGE_SECTIONS).optional().default('Gallery'),
  caption: z.string().trim().min(2).max(300),
  description: z.string().trim().max(800).optional().default(''),
  altText: z.string().trim().max(300).optional().default(''),
  width: z.coerce.number().int().min(0).optional().default(0),
  height: z.coerce.number().int().min(0).optional().default(0),
  tags: z.array(z.string().trim().min(1)).optional().default([]),
  featured: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).optional().default(1),
  isPublished: z.boolean().optional().default(true),
});

export const galleryBulkBodySchema = z.object({
  items: z.array(galleryBodySchema).min(1).max(30),
});

export const galleryBulkActionSchema = z.object({
  ids: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).min(1).max(100),
  action: z.enum(['publish', 'unpublish', 'delete']),
  force: z.boolean().optional().default(false),
});

export const galleryUpdateSchema = galleryBodySchema.partial();

export const cloudinarySignatureBodySchema = z.object({
  folder: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9/_-]+$/, 'Invalid folder path')
    .max(100)
    .optional()
    .default('auragym/gallery'),
  publicId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]*$/, 'Invalid public ID format')
    .max(120)
    .optional()
    .default(''),
});

export const contactCreateSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  phone: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => !v || /^[+]?[\d\s()-]{8,16}$/.test(v), 'Valid phone number required'),
  formType: z.enum(CONTACT_FORM_TYPES).optional().default('contact'),
  sourcePage: z.string().trim().max(140).optional().default('/contact'),
  metadata: z.record(z.any()).optional().default({}),
  subject: z.string().trim().min(3, 'Subject is required').max(140),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  website: z.string().optional(), // honeypot
});

export const messageStatusSchema = z
  .object({
    status: z.enum(CONTACT_STATUSES).optional(),
    assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
    internalNote: z.string().trim().min(1).max(1000).optional(),
  })
  .refine((data) => Boolean(data.status || data.assignedTo !== undefined || data.internalNote), {
    message: 'Provide status, assignment, or internal note to update.',
  });

export const messageReplySchema = z.object({
  subject: z.string().trim().min(2).max(180),
  message: z.string().trim().min(4).max(3000),
});

export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().regex(/^[+]?[\d\s()-]{8,16}$/, 'Valid phone number required'),
  password: z.string().min(8).max(72),
  isEmailVerified: z.boolean().optional().default(true),
});

export const adminUserUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s()-]{8,16}$/)
      .optional(),
    isEmailVerified: z.boolean().optional(),
    suspensionReason: z.string().trim().max(300).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const adminUserStatusSchema = z.object({
  isActive: z.boolean(),
  suspensionReason: z.string().trim().max(300).optional().default(''),
});

export const adminUserPasswordResetSchema = z.object({
  mode: z.enum(['email_link', 'temporary_password']).default('email_link'),
  temporaryPassword: z.string().min(8).max(72).optional(),
});

export const adminStaffCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().regex(/^[+]?[\d\s()-]{8,16}$/, 'Valid phone number required'),
  password: z.string().min(8).max(72),
  role: z.enum(['super_admin', 'admin', 'staff', 'trainer']),
  permissions: z.array(z.enum(ALL_PERMISSIONS)).optional().default([]),
  trainerProfileId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
});

export const adminStaffUpdateSchema = z
  .object({
    role: z.enum(['super_admin', 'admin', 'staff', 'trainer', 'member']).optional(),
    permissions: z.array(z.enum(ALL_PERMISSIONS)).optional(),
    isActive: z.boolean().optional(),
    trainerProfileId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update.' });

export const adminMembershipCreateSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Valid member ID required'),
  planId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Valid plan ID required'),
  amountPaid: z.coerce.number().min(0).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'bank_transfer', 'complimentary', 'other']).optional().default('cash'),
  manualReference: z.string().trim().max(120).optional().default(''),
  adminNotes: z.string().trim().max(500).optional().default(''),
});

export const adminMembershipExtendSchema = z
  .object({
    extendDays: z.coerce.number().int().min(1).max(365).optional(),
    extendMonths: z.coerce.number().int().min(1).max(24).optional(),
    customEndDate: z.string().optional(),
    reason: z.string().trim().max(300).optional().default(''),
  })
  .refine((d) => Boolean(d.extendDays || d.extendMonths || d.customEndDate), {
    message: 'Specify extendDays, extendMonths, or customEndDate.',
  });

export const adminMembershipStatusActionSchema = z.object({
  reason: z.string().trim().max(300).optional().default(''),
});

export const adminMembershipChangePlanSchema = z.object({
  planId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Valid plan ID required'),
  adminNotes: z.string().trim().max(300).optional().default(''),
});

export const adminManualPaymentSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Valid member ID required'),
  planId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Valid plan ID required'),
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(['cash', 'upi', 'bank_transfer', 'card', 'other']).default('cash'),
  manualReference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(400).optional().default(''),
  activateMembership: z.boolean().optional().default(true),
});

export const adminPaymentRefundSchema = z.object({
  amount: z.coerce.number().positive().optional(),
  reason: z.string().trim().min(2).max(300).default('Admin processed refund'),
});

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  isActive: z.enum(['true', 'false']).optional(),
  role: z.string().trim().optional(),
  membershipStatus: z.enum(MEMBERSHIP_STATUSES).optional(),
  plan: z.string().trim().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const adminMembershipsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(MEMBERSHIP_STATUSES).optional(),
  plan: z.string().trim().optional(),
});

export const adminPaymentsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(PAYMENT_STATUSES).optional(),
  method: z.string().trim().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const adminMessagesQuerySchema = paginationQuerySchema.extend({
  status: z.enum(CONTACT_STATUSES).optional(),
  formType: z.enum(CONTACT_FORM_TYPES).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const adminAuditLogsQuerySchema = paginationQuerySchema.extend({
  action: z.string().trim().max(80).optional(),
  targetType: z.string().trim().max(80).optional(),
});

export const adminEmailLogsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['queued', 'sent', 'failed']).optional(),
  templateKey: z.string().trim().max(80).optional(),
});

export const adminTestEmailSchema = z.object({
  to: z.string().trim().email('Valid recipient email is required'),
});

export const adminReportsQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  range: z.enum(['7d', '30d', 'month', 'ytd', 'all']).optional().default('30d'),
});

const serviceSchema = z.object({
  id: z.string().trim().max(80).optional().default(''),
  category: z.string().trim().max(60).default('Training'),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).optional().default(''),
  image: z.string().trim().optional().default(''),
  trainingType: z.string().trim().max(80).optional().default(''),
  duration: z.string().trim().max(80).optional().default(''),
  schedule: z.string().trim().max(120).optional().default(''),
  priceLabel: z.string().trim().max(60).optional().default(''),
  benefits: z.array(z.string().trim()).optional().default([]),
  protocol: z.string().trim().max(300).optional().default(''),
  isFeatured: z.boolean().optional().default(false),
  isVisible: z.boolean().optional().default(true),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
});

export const websiteSettingsUpdateSchema = z.object({
  gymName: z.string().trim().min(1).max(100).optional(),
  logo: z.string().trim().optional(),
  heroBadgeText: z.string().trim().max(160).optional(),
  heroTitle: z.string().trim().max(200).optional(),
  heroSubtitle: z.string().trim().max(600).optional(),
  heroDescription: z.string().trim().max(1000).optional(),
  heroImages: z.array(z.string().trim()).optional(),
  heroVideoUrl: z.string().trim().max(400).optional(),
  ctaText: z.string().trim().max(80).optional(),
  ctaLink: z.string().trim().max(200).optional(),
  secondaryCtaText: z.string().trim().max(80).optional(),
  secondaryCtaLink: z.string().trim().max(200).optional(),
  aboutHeading: z.string().trim().max(200).optional(),
  aboutContent: z.string().trim().max(4000).optional(),
  aboutStory: z.string().trim().max(4000).optional(),
  aboutMission: z.string().trim().max(2000).optional(),
  aboutVision: z.string().trim().max(2000).optional(),
  aboutPhilosophy: z.string().trim().max(2000).optional(),
  aboutImages: z.array(z.string().trim()).optional(),
  achievements: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(60),
        detail: z.string().trim().max(160).optional().default(''),
      })
    )
    .optional(),
  facilities: z.array(z.string().trim()).optional(),
  trainingPrograms: z.array(serviceSchema).optional(),
  services: z.array(serviceSchema).optional(),
  whyChooseItems: z
    .array(
      z.object({
        id: z.string().trim().max(80).optional().default(''),
        title: z.string().trim().min(2).max(120),
        description: z.string().trim().max(600),
        tag: z.string().trim().max(60).optional().default(''),
      })
    )
    .optional(),
  faqItems: z
    .array(
      z.object({
        category: z.string().trim().min(1).max(60),
        question: z.string().trim().min(3).max(300),
        answer: z.string().trim().min(3).max(2000),
        isEnabled: z.boolean().optional().default(true),
        displayOrder: z.coerce.number().int().min(0).optional().default(0),
      })
    )
    .optional(),
  testimonials: z
    .array(
      z.object({
        quote: z.string().trim().min(3).max(1000),
        author: z.string().trim().min(2).max(80),
        meta: z.string().trim().max(80).optional().default(''),
        avatar: z.string().trim().optional().default(''),
        rating: z.coerce.number().int().min(1).max(5).optional().default(5),
        isApproved: z.boolean().optional().default(true),
        isPublished: z.boolean().optional().default(true),
        featured: z.boolean().optional().default(false),
        displayOrder: z.coerce.number().int().min(0).optional().default(0),
      })
    )
    .optional(),
  announcementBanner: z
    .object({
      enabled: z.boolean().optional(),
      text: z.string().trim().max(240).optional(),
      linkText: z.string().trim().max(60).optional(),
      linkUrl: z.string().trim().max(200).optional(),
      variant: z.enum(['accent', 'info', 'warning']).optional(),
      expiresAt: z.string().nullable().optional(),
    })
    .optional(),
  finalCta: z
    .object({
      title: z.string().trim().max(200).optional(),
      description: z.string().trim().max(500).optional(),
      primaryText: z.string().trim().max(60).optional(),
      primaryLink: z.string().trim().max(200).optional(),
      secondaryText: z.string().trim().max(60).optional(),
      secondaryLink: z.string().trim().max(200).optional(),
    })
    .optional(),
  contactPage: z
    .object({
      heading: z.string().trim().max(160).optional(),
      subtitle: z.string().trim().max(500).optional(),
      mapLink: z.string().trim().max(400).optional(),
    })
    .optional(),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().or(z.literal('')).optional(),
  openingHours: z.string().trim().max(200).optional(),
  socialLinks: z
    .object({
      instagram: z.string().trim().optional(),
      youtube: z.string().trim().optional(),
      facebook: z.string().trim().optional(),
      whatsapp: z.string().trim().optional(),
      twitter: z.string().trim().optional(),
    })
    .optional(),
  footerContent: z.string().trim().max(500).optional(),
  seo: z
    .object({
      defaultTitle: z.string().trim().max(160).optional(),
      defaultDescription: z.string().trim().max(320).optional(),
      keywords: z.string().trim().max(300).optional(),
      ogImage: z.string().trim().max(400).optional(),
      canonicalBaseUrl: z.string().trim().max(200).optional(),
      pageOverrides: z
        .array(
          z.object({
            path: z.string().trim().min(1).max(120),
            title: z.string().trim().max(160).optional().default(''),
            description: z.string().trim().max(320).optional().default(''),
            noIndex: z.boolean().optional().default(false),
          })
        )
        .optional(),
    })
    .optional(),
  theme: z
    .object({
      siteTitle: z.string().trim().max(120).optional(),
      siteDescription: z.string().trim().max(320).optional(),
      faviconUrl: z.string().trim().max(400).optional(),
      accentColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      secondaryColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      maintenanceMode: z.boolean().optional(),
      maintenanceMessage: z.string().trim().max(300).optional(),
    })
    .optional(),
  sectionVisibility: z
    .object({
      showAnnouncement: z.boolean().optional(),
      showHero: z.boolean().optional(),
      showStats: z.boolean().optional(),
      showAbout: z.boolean().optional(),
      showPrograms: z.boolean().optional(),
      showWhyChoose: z.boolean().optional(),
      showTrainers: z.boolean().optional(),
      showGallery: z.boolean().optional(),
      showPlans: z.boolean().optional(),
      showTestimonials: z.boolean().optional(),
      showFaq: z.boolean().optional(),
      showFinalCta: z.boolean().optional(),
    })
    .optional(),
  sectionOrder: z.array(z.string().trim().max(40)).optional(),
  smtpSettings: z
    .object({
      enabled: z.boolean().optional(),
      host: z.string().trim().max(160).optional(),
      port: z.coerce.number().int().min(1).max(65535).optional(),
      secure: z.boolean().optional(),
      user: z.string().trim().max(160).optional(),
      password: z.string().max(300).optional(), // encrypted server-side; never returned
      fromName: z.string().trim().max(100).optional(),
      fromEmail: z.string().trim().email().or(z.literal('')).optional(),
      replyTo: z.string().trim().email().or(z.literal('')).optional(),
    })
    .optional(),
  notificationSettings: z
    .object({
      contactRecipientEmail: z.string().trim().email().or(z.literal('')).optional(),
      additionalRecipientEmails: z.array(z.string().trim().email()).optional(),
      sendContactAlerts: z.boolean().optional(),
      sendInquiryAutoReply: z.boolean().optional(),
      sendWelcomeEmails: z.boolean().optional(),
      sendPasswordResetEmails: z.boolean().optional(),
      sendPaymentConfirmations: z.boolean().optional(),
      sendPaymentFailedAlerts: z.boolean().optional(),
      sendRefundAlerts: z.boolean().optional(),
      sendExpiryReminders: z.boolean().optional(),
      sendCancellationAlerts: z.boolean().optional(),
      sendAccountStatusAlerts: z.boolean().optional(),
      templates: z
        .array(
          z.object({
            key: z.string().trim().min(2).max(60),
            label: z.string().trim().max(80).optional().default(''),
            subject: z.string().trim().min(2).max(200),
            textBody: z.string().trim().max(4000).optional().default(''),
            htmlBody: z.string().trim().max(6000).optional().default(''),
            isEnabled: z.boolean().optional().default(true),
          })
        )
        .optional(),
    })
    .optional(),
  securitySettings: z
    .object({
      emailVerificationRequired: z.boolean().optional(),
      allowSelfRegistration: z.boolean().optional(),
      sessionTimeoutLabel: z.string().trim().max(40).optional(),
    })
    .optional(),
  trainingSettings: z
    .object({
      requireEnrollmentApproval: z.boolean().optional(),
      autoAssignTrainerEnabled: z.boolean().optional(),
      allowGuestEnrollment: z.boolean().optional(),
      allowMemberReschedule: z.boolean().optional(),
      cancellationNoticeHours: z.coerce.number().int().min(0).max(168).optional(),
      bookingWindowDays: z.coerce.number().int().min(1).max(180).optional(),
    })
    .optional(),
  floatingActions: z
    .object({
      enabled: z.boolean().optional(),
      showOnPublic: z.boolean().optional(),
      desktopVisible: z.boolean().optional(),
      mobileVisible: z.boolean().optional(),
      scrollThreshold: z.coerce.number().int().min(50).max(2000).optional(),
      backToTopEnabled: z.boolean().optional(),
      backToTopStyle: z.enum(['dark', 'accent', 'glass']).optional(),
      whatsappEnabled: z.boolean().optional(),
      whatsappNumber: z
        .string()
        .trim()
        .max(40)
        .refine(
          (val) => {
            if (!val) return true;
            if (!/^[+\d\s().-]+$/.test(val)) return false;
            const digits = val.replace(/\D/g, '');
            return digits.length >= 8 && digits.length <= 15;
          },
          { message: 'WhatsApp number must contain 8 to 15 digits (e.g. +91 98000 00000).' }
        )
        .optional(),
      whatsappMessage: z.string().trim().max(500).optional(),
      callEnabled: z.boolean().optional(),
      callNumber: z
        .string()
        .trim()
        .max(40)
        .refine(
          (val) => {
            if (!val) return true;
            if (!/^[+\d\s().-]+$/.test(val)) return false;
            const digits = val.replace(/\D/g, '');
            return digits.length >= 8 && digits.length <= 15;
          },
          { message: 'Phone number must contain 8 to 15 digits (e.g. +91 98000 00000).' }
        )
        .optional(),
      position: z.enum(['right', 'left']).optional(),
      bottomOffset: z.coerce.number().int().min(8).max(120).optional(),
      buttonSize: z.coerce.number().int().min(40).max(64).optional(),
      buttonGap: z.coerce.number().int().min(6).max(28).optional(),
    })
    .optional(),
});

export const createOrderSchema = z
  .object({
    planId: z.string().trim().min(1).max(100).optional(),
    planSlug: z.string().trim().toLowerCase().min(1).max(80).optional(),
  })
  .refine((data) => Boolean(data.planId || data.planSlug), {
    message: 'A valid membership plan must be selected.',
    path: ['planId'],
  });

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(4, 'Order ID is required').max(120),
  razorpay_payment_id: z.string().trim().min(4, 'Payment ID is required').max(120),
  razorpay_signature: z.string().trim().min(16, 'Signature is required').max(256),
});

export const markPaymentFailedSchema = z.object({
  razorpay_order_id: z.string().trim().min(4, 'Order ID is required').max(120),
  razorpay_payment_id: z.string().trim().max(120).optional(),
  reason: z.string().trim().max(300).optional(),
});

export const orderIdParamSchema = z.object({
  orderId: z.string().trim().min(4, 'Invalid order reference').max(120),
});
