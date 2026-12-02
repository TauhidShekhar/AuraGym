import nodemailer from 'nodemailer';
import mongoose from 'mongoose';
import env from '../config/env.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import EmailLog from '../models/EmailLog.js';
import { decryptSecret } from '../utils/cryptoHelper.js';
import { createAdminNotification } from './notificationService.js';

function interpolateTemplate(str = '', vars = {}) {
  return String(str).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
    const val = vars[key];
    return val === undefined || val === null ? '' : String(val);
  });
}

async function resolveSmtpRuntimeConfig() {
  let settings = null;
  if (mongoose.connection.readyState === 1) {
    settings = await WebsiteSettings.findOne({ singletonKey: 'default' })
      .select('+smtpSettings.encryptedPassword')
      .lean()
      .catch(() => null);
  }

  const dbSmtp = settings?.smtpSettings;
  const dbPass = dbSmtp?.encryptedPassword ? decryptSecret(dbSmtp.encryptedPassword) : '';
  const hasDbSmtp = Boolean(dbSmtp?.enabled && dbSmtp?.host && dbSmtp?.user && dbPass);

  if (hasDbSmtp) {
    const port = Number(dbSmtp.port || 587);
    const fromName = (dbSmtp.fromName || settings?.gymName || 'Aura Gym').trim();
    const fromEmail = (dbSmtp.fromEmail || dbSmtp.user).trim();
    return {
      source: 'database',
      configured: true,
      host: dbSmtp.host.trim(),
      port,
      secure: Boolean(dbSmtp.secure || port === 465),
      user: dbSmtp.user.trim(),
      pass: dbPass,
      from: fromName ? `"${fromName.replace(/"/g, '')}" <${fromEmail}>` : fromEmail,
      replyTo: dbSmtp.replyTo || '',
      settings,
    };
  }

  const hasEnvSmtp = Boolean(env.EMAIL_HOST && env.EMAIL_USER && env.EMAIL_PASSWORD);
  if (hasEnvSmtp) {
    const port = Number(env.EMAIL_PORT || 587);
    return {
      source: 'env',
      configured: true,
      host: env.EMAIL_HOST,
      port,
      secure: port === 465,
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASSWORD,
      from: env.EMAIL_FROM || env.EMAIL_USER,
      replyTo: settings?.email || '',
      settings,
    };
  }

  return {
    source: 'none',
    configured: false,
    host: '',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    from: env.EMAIL_FROM || '',
    replyTo: '',
    settings,
  };
}

export function isEmailConfigured() {
  return Boolean(env.EMAIL_HOST && env.EMAIL_USER && env.EMAIL_PASSWORD);
}

export async function getSmtpPublicStatus() {
  const cfg = await resolveSmtpRuntimeConfig();
  return {
    configured: cfg.configured,
    source: cfg.source,
    host: cfg.configured ? cfg.host : '',
    port: cfg.port,
    from: cfg.from,
  };
}

function buildTransporter(cfg) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function resolveTemplateContent(settings, templateKey, defaults, vars = {}) {
  const customList = Array.isArray(settings?.notificationSettings?.templates)
    ? settings.notificationSettings.templates
    : [];
  const custom = customList.find((t) => t.key === templateKey);
  if (custom && custom.isEnabled === false) {
    return { disabled: true };
  }
  const subject = interpolateTemplate(custom?.subject || defaults.subject, vars);
  const text = interpolateTemplate(custom?.textBody || defaults.text, vars);
  const html = interpolateTemplate(custom?.htmlBody || defaults.html, vars);
  return { disabled: false, subject, text, html };
}

export async function sendEmail({
  to,
  cc = [],
  replyTo = '',
  subject,
  text,
  html,
  templateKey = 'custom',
  relatedModel = '',
  relatedId = '',
  triggeredBy = null,
  existingLogId = null,
}) {
  if (!to) {
    return {
      configured: false,
      delivered: false,
      reason: 'Recipient email address is missing.',
    };
  }

  const cfg = await resolveSmtpRuntimeConfig();
  let logDoc = null;

  if (mongoose.connection.readyState === 1) {
    if (existingLogId) {
      logDoc = await EmailLog.findById(existingLogId).catch(() => null);
    }
    if (!logDoc) {
      logDoc = await EmailLog.create({
        to,
        cc: Array.isArray(cc) ? cc.filter(Boolean) : [],
        from: cfg.from,
        replyTo: replyTo || cfg.replyTo || '',
        subject,
        templateKey,
        textBody: text || '',
        htmlBody: html || '',
        status: 'queued',
        attempts: 0,
        relatedModel,
        relatedId: relatedId ? String(relatedId) : '',
        triggeredBy: triggeredBy || null,
      }).catch(() => null);
    }
  }

  if (!cfg.configured) {
    if (logDoc) {
      logDoc.status = 'failed';
      logDoc.attempts += 1;
      logDoc.lastError = 'SMTP email service is not configured.';
      logDoc.nextRetryAt = null;
      await logDoc.save().catch(() => {});
    }
    return {
      configured: false,
      delivered: false,
      logId: logDoc?._id || null,
      reason: 'SMTP email service is not configured.',
    };
  }

  try {
    const transporter = buildTransporter(cfg);
    const info = await transporter.sendMail({
      from: cfg.from,
      to,
      cc: Array.isArray(cc) && cc.length > 0 ? cc : undefined,
      replyTo: replyTo || cfg.replyTo || undefined,
      subject,
      text,
      html,
    });

    if (logDoc) {
      logDoc.status = 'sent';
      logDoc.attempts += 1;
      logDoc.messageId = info.messageId || '';
      logDoc.lastError = '';
      logDoc.nextRetryAt = null;
      await logDoc.save().catch(() => {});
    }

    return {
      configured: true,
      delivered: true,
      messageId: info.messageId,
      logId: logDoc?._id || null,
    };
  } catch (err) {
    const errMsg = err?.message || 'SMTP delivery failed.';
    if (logDoc) {
      logDoc.status = 'failed';
      logDoc.attempts += 1;
      logDoc.lastError = errMsg.slice(0, 580);
      if (logDoc.attempts < logDoc.maxAttempts) {
        const delayMin = Math.pow(2, logDoc.attempts) * 5;
        logDoc.nextRetryAt = new Date(Date.now() + delayMin * 60 * 1000);
      } else {
        logDoc.nextRetryAt = null;
      }
      await logDoc.save().catch(() => {});
    }

    await createAdminNotification({
      type: 'email_failed',
      title: 'Email Delivery Failed',
      message: `Failed sending "${subject}" to ${to}: ${errMsg}`,
      severity: 'warning',
      link: '/admin/email-notifications',
      metadata: { to, templateKey, logId: logDoc?._id || null },
    });

    return {
      configured: true,
      delivered: false,
      logId: logDoc?._id || null,
      reason: errMsg,
    };
  }
}

export async function sendTestEmail({ to, triggeredBy = null }) {
  const cfg = await resolveSmtpRuntimeConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      delivered: false,
      source: cfg.source,
      reason: 'SMTP host, username, and password must be configured first.',
    };
  }

  const transporter = buildTransporter(cfg);
  await transporter.verify();

  const res = await sendEmail({
    to,
    subject: 'Aura Gym SMTP Test Email',
    text: `Your Aura Gym SMTP email configuration (${cfg.source}) is verified and working cleanly.`,
    html: `<p><strong>Aura Gym SMTP Verified</strong></p><p>Source: ${cfg.source}<br/>Host: ${cfg.host}:${cfg.port}</p>`,
    templateKey: 'smtp_test',
    triggeredBy,
  });

  return {
    ...res,
    source: cfg.source,
    host: cfg.host,
    port: cfg.port,
  };
}

export async function retryEmailLogById(emailLogId) {
  const log = await EmailLog.findById(emailLogId);
  if (!log) return null;
  if (log.status === 'sent') {
    return { alreadySent: true, delivered: true, log };
  }
  const result = await sendEmail({
    to: log.to,
    cc: log.cc,
    replyTo: log.replyTo,
    subject: log.subject,
    text: log.textBody,
    html: log.htmlBody,
    templateKey: log.templateKey,
    relatedModel: log.relatedModel,
    relatedId: log.relatedId,
    existingLogId: log._id,
  });
  const refreshed = await EmailLog.findById(log._id).lean();
  return { ...result, log: refreshed };
}

export async function retryPendingEmails(limit = 10) {
  if (mongoose.connection.readyState !== 1) return { processed: 0, sent: 0 };
  const now = new Date();
  const dueLogs = await EmailLog.find({
    status: 'failed',
    nextRetryAt: { $lte: now },
    $expr: { $lt: ['$attempts', '$maxAttempts'] },
  })
    .sort({ nextRetryAt: 1 })
    .limit(limit);

  let sent = 0;
  for (const log of dueLogs) {
    const res = await retryEmailLogById(log._id);
    if (res?.delivered) sent += 1;
  }
  return { processed: dueLogs.length, sent };
}

export async function sendVerificationEmail({ to, name, rawToken }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const verifyUrl = `${env.CLIENT_URL}/verify-email/${rawToken}`;
  const content = resolveTemplateContent(
    cfg.settings,
    'verification',
    {
      subject: 'Verify your Aura Gym email address',
      text: `Hi ${name},\n\nVerify your Aura Gym account by visiting: ${verifyUrl}\n\nThis link expires in 24 hours.`,
      html: `<p>Hi ${name},</p><p>Verify your Aura Gym email address by clicking below:</p><p><a href="${verifyUrl}">Verify Email Address</a></p><p>This link expires in 24 hours.</p>`,
    },
    { name, verifyUrl }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'verification', relatedModel: 'User' });
}

export async function sendPasswordResetEmail({ to, name, rawToken }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const resetUrl = `${env.CLIENT_URL}/reset-password/${rawToken}`;
  const content = resolveTemplateContent(
    cfg.settings,
    'password_reset',
    {
      subject: 'Aura Gym Password Reset Request',
      text: `Hi ${name},\n\nReset your password using this single-use link (valid for 30 minutes): ${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: `<p>Hi ${name},</p><p>You requested a password reset for your Aura Gym account.</p><p><a href="${resetUrl}">Reset Password</a></p><p>This single-use link expires in 30 minutes.</p>`,
    },
    { name, resetUrl }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'password_reset', relatedModel: 'User' });
}

export async function sendContactNotificationEmail({ to, cc = [], inquiry }) {
  const cfg = await resolveSmtpRuntimeConfig();
  if (!to) {
    return {
      configured: cfg.configured,
      delivered: false,
      reason: 'Notification recipient email is not configured.',
    };
  }
  const formLabel = inquiry.formType ? `[${inquiry.formType.toUpperCase()}] ` : '';
  const content = resolveTemplateContent(
    cfg.settings,
    'contact_alert',
    {
      subject: `[Aura Gym Inquiry] ${formLabel}${inquiry.subject}`,
      text: `New ${inquiry.formType || 'contact'} submission from ${inquiry.name} (${inquiry.email}, ${inquiry.phone || 'No phone'}):\n\n${inquiry.message}`,
      html: `<p><strong>Form Type:</strong> ${inquiry.formType || 'contact'}</p><p><strong>From:</strong> ${inquiry.name} (${inquiry.email})</p><p><strong>Phone:</strong> ${inquiry.phone || '—'}</p><p><strong>Subject:</strong> ${inquiry.subject}</p><p>${inquiry.message}</p>`,
    },
    {
      name: inquiry.name,
      email: inquiry.email,
      phone: inquiry.phone || '—',
      subject: inquiry.subject,
      message: inquiry.message,
      formType: inquiry.formType || 'contact',
    }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({
    to,
    cc,
    replyTo: inquiry.email,
    ...content,
    templateKey: 'contact_alert',
    relatedModel: 'ContactMessage',
    relatedId: inquiry._id,
  });
}

export async function sendInquiryAutoReplyEmail({ to, name, subject, formType }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const gymName = cfg.settings?.gymName || 'Aura Gym';
  const content = resolveTemplateContent(
    cfg.settings,
    'inquiry_autoreply',
    {
      subject: `We received your inquiry — ${gymName}`,
      text: `Hi ${name},\n\nThank you for contacting ${gymName}. Our team received your ${formType || 'contact'} submission ("${subject}") and will reply shortly.`,
      html: `<p>Hi ${name},</p><p>Thank you for contacting <strong>${gymName}</strong>. Our team has received your inquiry (<em>${subject}</em>) and will follow up soon.</p>`,
    },
    { name, subject, gymName, formType: formType || 'contact' }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'inquiry_autoreply', relatedModel: 'ContactMessage' });
}

export async function sendDirectReplyEmail({ to, subject, message, relatedId, triggeredBy }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const gymName = cfg.settings?.gymName || 'Aura Gym';
  return sendEmail({
    to,
    subject: subject || `Response from ${gymName}`,
    text: message,
    html: `<p>${String(message || '').replace(/\n/g, '<br/>')}</p>`,
    templateKey: 'admin_reply',
    relatedModel: 'ContactMessage',
    relatedId,
    triggeredBy,
  });
}

export async function sendPaymentConfirmationEmail({ to, name, planName, amount, orderId, paymentId }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const content = resolveTemplateContent(
    cfg.settings,
    'payment_receipt',
    {
      subject: `Aura Gym Payment Receipt — ${planName}`,
      text: `Hi ${name},\n\nYour payment of INR ${amount} for ${planName} is confirmed.\nOrder ID: ${orderId}\nPayment ID: ${paymentId}`,
      html: `<p>Hi ${name},</p><p>Your payment of <strong>₹${amount}</strong> for <strong>${planName}</strong> is verified.</p><p>Order ID: ${orderId}<br/>Payment ID: ${paymentId}</p>`,
    },
    { name, planName, amount, orderId, paymentId }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'payment_receipt', relatedModel: 'Payment' });
}

export async function sendMembershipActivationEmail({ to, name, membershipId, planName, startDate, endDate }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const content = resolveTemplateContent(
    cfg.settings,
    'membership_activation',
    {
      subject: `Aura Gym Membership Activated — ${planName}`,
      text: `Hi ${name},\n\nYour ${planName} (${membershipId}) is active from ${startDate} to ${endDate}.`,
      html: `<p>Hi ${name},</p><p>Your <strong>${planName}</strong> (${membershipId}) is now active.</p><p>Start: ${startDate}<br/>Expiry: ${endDate}</p>`,
    },
    { name, membershipId, planName, startDate, endDate }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'membership_activation', relatedModel: 'Membership' });
}

export async function sendPaymentFailedEmail({ to, name, planName, amount, orderId, reason }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const content = resolveTemplateContent(
    cfg.settings,
    'payment_failed',
    {
      subject: `Aura Gym Payment Attempt Incomplete — ${planName}`,
      text: `Hi ${name},\n\nYour payment attempt of INR ${amount} for ${planName} (Order ID: ${orderId}) was not completed (${reason || 'Payment declined or cancelled'}). No membership was activated.`,
      html: `<p>Hi ${name},</p><p>Your payment attempt of <strong>₹${amount}</strong> for <strong>${planName}</strong> was not completed.</p><p>Order ID: ${orderId}<br/>Reason: ${reason || 'Payment declined or cancelled'}</p>`,
    },
    { name, planName, amount, orderId, reason }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'payment_failed', relatedModel: 'Payment' });
}

export async function sendRefundConfirmationEmail({
  to,
  name,
  planName,
  refundAmount,
  totalAmount,
  refundId,
  orderId,
  isFullRefund,
}) {
  const cfg = await resolveSmtpRuntimeConfig();
  const refundKind = isFullRefund ? 'Full Refund' : 'Partial Refund';
  const membershipNote = isFullRefund
    ? 'As per Aura Gym policy, the linked membership has been cancelled.'
    : 'Your active membership remains active following this partial refund.';
  const content = resolveTemplateContent(
    cfg.settings,
    'refund_processed',
    {
      subject: `Aura Gym ${refundKind} Processed — ${planName}`,
      text: `Hi ${name},\n\nA ${refundKind.toLowerCase()} of INR ${refundAmount} (original amount: INR ${totalAmount}) for ${planName} has been recorded.\nRefund ID: ${refundId || 'Recorded'}\nOrder ID: ${orderId}\n\n${membershipNote}`,
      html: `<p>Hi ${name},</p><p>A <strong>${refundKind}</strong> of <strong>₹${refundAmount}</strong> (original amount: ₹${totalAmount}) for <strong>${planName}</strong> has been processed.</p><p>Refund ID: ${refundId || 'Recorded'}<br/>Order ID: ${orderId}</p><p>${membershipNote}</p>`,
    },
    { name, planName, refundAmount, totalAmount, refundId, orderId, membershipNote }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'refund_processed', relatedModel: 'Payment' });
}

export async function sendExpiryReminderEmail({ to, name, planName, endDate, daysRemaining }) {
  const cfg = await resolveSmtpRuntimeConfig();
  const content = resolveTemplateContent(
    cfg.settings,
    'expiry_reminder',
    {
      subject: `Aura Gym Membership Expiring in ${daysRemaining} Day(s)`,
      text: `Hi ${name},\n\nYour ${planName} membership expires on ${endDate} (${daysRemaining} day(s) remaining). Renew anytime in your Member Dashboard.`,
      html: `<p>Hi ${name},</p><p>Your <strong>${planName}</strong> membership expires on <strong>${endDate}</strong> (${daysRemaining} day(s) remaining).</p>`,
    },
    { name, planName, endDate, daysRemaining }
  );
  if (content.disabled) return { configured: cfg.configured, delivered: false, reason: 'Template disabled' };
  return sendEmail({ to, ...content, templateKey: 'expiry_reminder', relatedModel: 'Membership' });
}
