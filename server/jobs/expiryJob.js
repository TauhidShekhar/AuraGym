import mongoose from 'mongoose';
import env from '../config/env.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import { retryPendingEmails, sendExpiryReminderEmail } from '../services/emailService.js';
import { syncExpiredMemberships } from '../services/membershipService.js';
import { formatISTDate, getCalendarDaysUntilIST } from '../utils/dateIST.js';

const DEFAULT_THRESHOLDS = [7, 1];
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

let schedulerHandle = null;
let jobRunning = false;

/**
 * Transitions past-due Active memberships to Expired and dispatches deduplicated
 * IST expiry reminder emails for memberships approaching expiry.
 */
export async function runExpiryJob({
  now = new Date(),
  thresholds = DEFAULT_THRESHOLDS,
  emailSender = sendExpiryReminderEmail,
} = {}) {
  if (mongoose.connection.readyState !== 1) {
    return {
      skipped: true,
      reason: 'Database not connected',
      expiredCount: 0,
      remindersSent: 0,
      remindersSkipped: 0,
    };
  }

  const refNow = now instanceof Date ? now : new Date(now);
  const { expiredCount } = await syncExpiredMemberships({ now: refNow });

  const settings = await WebsiteSettings.findOne({ singletonKey: 'default' }).lean();
  if (settings?.notificationSettings?.sendExpiryReminders === false) {
    return {
      skipped: false,
      expiredCount,
      remindersDisabled: true,
      remindersSent: 0,
      remindersSkipped: 0,
    };
  }

  const sortedThresholds = [...thresholds]
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 0)
    .sort((a, b) => a - b);

  if (sortedThresholds.length === 0) {
    return {
      skipped: false,
      expiredCount,
      remindersSent: 0,
      remindersSkipped: 0,
    };
  }

  const maxThreshold = sortedThresholds[sortedThresholds.length - 1];
  const windowEnd = new Date(refNow.getTime() + (maxThreshold + 1) * 24 * 60 * 60 * 1000);

  const candidates = await Membership.find({
    status: 'Active',
    startDate: { $lte: refNow },
    endDate: { $gte: refNow, $lte: windowEnd },
  }).lean();

  let remindersSent = 0;
  let remindersSkipped = 0;

  for (const membership of candidates) {
    const daysLeft = getCalendarDaysUntilIST(membership.endDate, refNow);
    const matchingThreshold = sortedThresholds.find((t) => daysLeft <= t && daysLeft >= 0);

    if (matchingThreshold === undefined) {
      continue;
    }

    if (
      Array.isArray(membership.expiryRemindersSent) &&
      membership.expiryRemindersSent.includes(matchingThreshold)
    ) {
      remindersSkipped += 1;
      continue;
    }

    const hasQueuedRenewal = await Membership.exists({
      userId: membership.userId,
      status: 'Active',
      endDate: { $gt: membership.endDate },
    });

    if (hasQueuedRenewal) {
      remindersSkipped += 1;
      continue;
    }

    // Atomic deduplication claim across concurrent job workers
    const claimed = await Membership.findOneAndUpdate(
      {
        _id: membership._id,
        status: 'Active',
        expiryRemindersSent: { $ne: matchingThreshold },
      },
      { $addToSet: { expiryRemindersSent: matchingThreshold } },
      { new: true }
    );

    if (!claimed) {
      remindersSkipped += 1;
      continue;
    }

    const user = await User.findById(membership.userId).select('name email isActive').lean();
    if (!user || !user.email || user.isActive === false) {
      await Membership.updateOne(
        { _id: membership._id },
        { $pull: { expiryRemindersSent: matchingThreshold } }
      );
      remindersSkipped += 1;
      continue;
    }

    try {
      const emailRes = await emailSender({
        to: user.email,
        name: user.name || 'Member',
        planName: membership.planSnapshot?.name || 'Membership Plan',
        endDate: formatISTDate(membership.endDate),
        daysRemaining: Math.max(0, daysLeft),
      });

      if (emailRes?.delivered) {
        remindersSent += 1;
      } else {
        // Release claim if SMTP is unconfigured or delivery was not confirmed
        await Membership.updateOne(
          { _id: membership._id },
          { $pull: { expiryRemindersSent: matchingThreshold } }
        );
        remindersSkipped += 1;
      }
    } catch (err) {
      await Membership.updateOne(
        { _id: membership._id },
        { $pull: { expiryRemindersSent: matchingThreshold } }
      );
      console.error(`Failed expiry reminder for membership ${membership.membershipId}:`, err.message);
      remindersSkipped += 1;
    }
  }

  return {
    skipped: false,
    expiredCount,
    remindersSent,
    remindersSkipped,
  };
}

export function startExpiryScheduler({ intervalMs = SIX_HOURS_MS } = {}) {
  if (env.NODE_ENV === 'test' || schedulerHandle) {
    return schedulerHandle;
  }

  const execute = async () => {
    if (jobRunning) return;
    jobRunning = true;
    try {
      await runExpiryJob();
      await retryPendingEmails(10);
    } catch (err) {
      console.error('Expiry job execution failed:', err.message);
    } finally {
      jobRunning = false;
    }
  };

  // Run once shortly after startup, then periodically
  const startupTimer = setTimeout(execute, 5000);
  if (startupTimer.unref) startupTimer.unref();

  schedulerHandle = setInterval(execute, intervalMs);
  if (schedulerHandle.unref) schedulerHandle.unref();

  return schedulerHandle;
}

export function stopExpiryScheduler() {
  if (schedulerHandle) {
    clearInterval(schedulerHandle);
    schedulerHandle = null;
  }
}
