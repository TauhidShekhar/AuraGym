import Trainer from '../models/Trainer.js';
import Gallery from '../models/Gallery.js';
import ContactMessage from '../models/ContactMessage.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected } from '../utils/dbHelpers.js';
import {
  sendContactNotificationEmail,
  sendInquiryAutoReplyEmail,
} from '../services/emailService.js';
import { createAdminNotification } from '../services/notificationService.js';

export const getPublicTrainers = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const trainers = await Trainer.find({ isActive: true })
    .sort({ featured: -1, displayOrder: 1, createdAt: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Trainers retrieved.', trainers));
});

export const getPublicGallery = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const gallery = await Gallery.find({ isPublished: true })
    .sort({ featured: -1, displayOrder: 1, createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Gallery items retrieved.', gallery));
});

export const submitContact = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { name, email, phone, subject, message, website, formType, sourcePage, metadata } = req.body;

  if (website && website.trim().length > 0) {
    throw new ApiError(400, 'Submission rejected by spam protection.');
  }

  const inquiry = await ContactMessage.create({
    name,
    email,
    phone: phone || '',
    formType: formType || 'contact',
    sourcePage: sourcePage || '/contact',
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
    subject,
    message,
    status: 'New',
    emailDeliveryStatus: 'pending',
  });

  await createAdminNotification({
    type: 'inquiry',
    title: `New ${inquiry.formType || 'contact'} submission`,
    message: `${inquiry.name} submitted "${inquiry.subject}"`,
    severity: 'info',
    link: '/admin/messages',
    metadata: { inquiryId: String(inquiry._id), formType: inquiry.formType },
  });

  let emailNotificationSent = false;
  try {
    const settings = await WebsiteSettings.findOne({ singletonKey: 'default' }).lean();
    if (settings?.notificationSettings?.sendContactAlerts === false) {
      inquiry.emailDeliveryStatus = 'disabled';
      await inquiry.save();
    } else {
      const recipient = settings?.notificationSettings?.contactRecipientEmail || settings?.email || '';
      const cc = Array.isArray(settings?.notificationSettings?.additionalRecipientEmails)
        ? settings.notificationSettings.additionalRecipientEmails
        : [];
      const emailRes = await sendContactNotificationEmail({ to: recipient, cc, inquiry });
      emailNotificationSent = Boolean(emailRes?.delivered);
      inquiry.emailDeliveryStatus = emailNotificationSent
        ? 'sent'
        : emailRes?.configured === false
        ? 'disabled'
        : 'failed';
      inquiry.emailError = emailRes?.delivered ? '' : emailRes?.reason || '';
      inquiry.emailLogId = emailRes?.logId || null;
      if (emailNotificationSent) {
        inquiry.lastNotifiedAt = new Date();
      }
      await inquiry.save();

      if (settings?.notificationSettings?.sendInquiryAutoReply !== false && email) {
        await sendInquiryAutoReplyEmail({
          to: email,
          name,
          subject,
          formType: inquiry.formType,
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.error('Contact inquiry notification failed:', err.message);
    inquiry.emailDeliveryStatus = 'failed';
    inquiry.emailError = err.message || 'SMTP delivery error';
    await inquiry.save().catch(() => {});
  }

  res.status(201).json(
    new ApiResponse(201, 'Your inquiry has been submitted successfully.', {
      inquiry: {
        id: inquiry._id,
        formType: inquiry.formType,
        status: inquiry.status,
        emailDeliveryStatus: inquiry.emailDeliveryStatus,
        createdAt: inquiry.createdAt,
      },
      emailNotificationSent,
    })
  );
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' })
    .select('-notificationSettings -smtpSettings -securitySettings -singletonKey')
    .lean();

  if (settings) {
    if (Array.isArray(settings.services)) {
      settings.services = settings.services
        .filter((s) => s.isVisible !== false)
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    }
    if (Array.isArray(settings.trainingPrograms)) {
      settings.trainingPrograms = settings.trainingPrograms
        .filter((p) => p.isVisible !== false)
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    }
    if (Array.isArray(settings.testimonials)) {
      settings.testimonials = settings.testimonials
        .filter((t) => t.isPublished !== false && t.isApproved !== false)
        .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.displayOrder || 0) - (b.displayOrder || 0));
    }
    if (Array.isArray(settings.faqItems)) {
      settings.faqItems = settings.faqItems
        .filter((f) => f.isEnabled !== false)
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(new ApiResponse(200, 'Public website settings retrieved.', settings || null));
});

export const getPublicSettingsVersion = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' })
    .select('version updatedAt')
    .lean();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(
    new ApiResponse(200, 'Website version retrieved.', {
      version: settings?.version || 1,
      updatedAt: settings?.updatedAt || null,
    })
  );
});
