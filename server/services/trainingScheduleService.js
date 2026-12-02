import mongoose from 'mongoose';
import Trainer from '../models/Trainer.js';
import TrainerAvailability, { DEFAULT_WEEKLY_SCHEDULE } from '../models/TrainerAvailability.js';
import TrainingBooking, { ACTIVE_OCCUPYING_BOOKING_STATUSES } from '../models/TrainingBooking.js';
import { ApiError } from '../utils/ApiError.js';
import { fromISTDateParts, getISTDateParts } from '../utils/dateIST.js';

export function parseTimeToMinutes(timeStr = '') {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(timeStr).trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function minutesToTimeStr(totalMinutes) {
  const mins = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function parseISTDateTime(dateStr, timeStr) {
  const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).trim());
  const mins = parseTimeToMinutes(timeStr);
  if (!dMatch || mins === null) {
    throw new ApiError(400, 'Invalid date (YYYY-MM-DD) or time (HH:MM) format.');
  }
  const year = Number(dMatch[1]);
  const month = Number(dMatch[2]);
  const day = Number(dMatch[3]);
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  const dateObj = fromISTDateParts({ year, month, day, hours, minutes, seconds: 0, ms: 0 });
  // Ensure date did not roll over invalid calendar day (e.g., 2026-02-31)
  const check = getISTDateParts(dateObj);
  if (check.year !== year || check.month !== month || check.day !== day) {
    throw new ApiError(400, 'Invalid calendar date.');
  }
  const dayOfWeek = new Date(dateObj.getTime() + 330 * 60 * 1000).getUTCDay();
  return { dateObj, dayOfWeek, startMinutes: mins };
}

export function getISTTodayDateStr(now = new Date()) {
  const p = getISTDateParts(now);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

async function resolveAvailabilityDoc(trainerId) {
  const doc = await TrainerAvailability.findOne({ trainerId }).lean();
  if (doc) return doc;
  return {
    trainerId,
    weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    slotDurationMinutes: 60,
    unavailableDates: [],
    isAcceptingBookings: true,
    timezone: 'Asia/Kolkata',
  };
}

export async function validateTrainerSlot({
  trainerId,
  sessionDate,
  startTime,
  durationMinutes = 60,
  trainingType = 'One-to-One',
  maxCapacity = 1,
  excludeBookingId = null,
  now = new Date(),
}) {
  if (!mongoose.Types.ObjectId.isValid(String(trainerId))) {
    throw new ApiError(400, 'Valid trainer ID is required.');
  }
  const trainer = await Trainer.findById(trainerId).lean();
  if (!trainer || !trainer.isActive) {
    throw new ApiError(404, 'Selected trainer is currently unavailable.');
  }

  const { dateObj: startAt, dayOfWeek, startMinutes } = parseISTDateTime(sessionDate, startTime);
  const duration = Math.max(15, Math.min(240, Number(durationMinutes) || 60));
  const endMinutes = startMinutes + duration;
  if (endMinutes > 1440) {
    throw new ApiError(400, 'Session cannot extend past midnight IST.');
  }
  const endTime = minutesToTimeStr(endMinutes);
  const endAt = new Date(startAt.getTime() + duration * 60 * 1000);

  if (startAt.getTime() <= now.getTime() - 60 * 1000) {
    throw new ApiError(400, 'Cannot book or reschedule a session in the past.');
  }

  const avail = await resolveAvailabilityDoc(trainerId);
  if (avail.isAcceptingBookings === false) {
    throw new ApiError(409, 'This trainer is temporarily paused from accepting new bookings.');
  }

  const holiday = (avail.unavailableDates || []).find((u) => u.date === sessionDate);
  if (holiday) {
    throw new ApiError(409, `Trainer is unavailable on ${sessionDate} (${holiday.reason || 'Off day'}).`);
  }

  const dayCfg = (avail.weeklySchedule || []).find((d) => d.dayOfWeek === dayOfWeek);
  if (!dayCfg || !dayCfg.isWorking) {
    throw new ApiError(409, 'Trainer does not work on the selected day of week.');
  }

  const workStart = parseTimeToMinutes(dayCfg.startTime);
  const workEnd = parseTimeToMinutes(dayCfg.endTime);
  if (workStart === null || workEnd === null || startMinutes < workStart || endMinutes > workEnd) {
    throw new ApiError(
      409,
      `Requested time is outside trainer working hours (${dayCfg.startTime}–${dayCfg.endTime} IST).`
    );
  }

  if (dayCfg.breakStart && dayCfg.breakEnd) {
    const breakStart = parseTimeToMinutes(dayCfg.breakStart);
    const breakEnd = parseTimeToMinutes(dayCfg.breakEnd);
    if (breakStart !== null && breakEnd !== null && startMinutes < breakEnd && endMinutes > breakStart) {
      throw new ApiError(
        409,
        `Requested time overlaps trainer break window (${dayCfg.breakStart}–${dayCfg.breakEnd} IST).`
      );
    }
  }

  const overlapQuery = {
    trainerId,
    status: { $in: ACTIVE_OCCUPYING_BOOKING_STATUSES },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludeBookingId) {
    overlapQuery._id = { $ne: excludeBookingId };
  }

  const overlapping = await TrainingBooking.find(overlapQuery).lean();
  if (overlapping.length > 0) {
    const requestedCapacity = trainingType === 'One-to-One' ? 1 : Math.max(1, Number(maxCapacity) || 1);
    const hasExclusiveConflict =
      trainingType === 'One-to-One' || overlapping.some((b) => b.trainingType === 'One-to-One');

    if (hasExclusiveConflict) {
      throw new ApiError(409, 'Selected time slot is already booked with this trainer.');
    }
    if (overlapping.length >= requestedCapacity) {
      throw new ApiError(409, 'Group session capacity for this time slot is already full.');
    }
  }

  return {
    trainer,
    startAt,
    endAt,
    startTime,
    endTime,
    durationMinutes: duration,
    sessionDate,
  };
}

export async function getAvailableSlotsForTrainer({ trainerId, dateStr, durationMinutes = null, now = new Date() }) {
  if (!mongoose.Types.ObjectId.isValid(String(trainerId))) {
    throw new ApiError(400, 'Invalid trainer ID.');
  }
  const trainer = await Trainer.findById(trainerId).lean();
  if (!trainer || !trainer.isActive) {
    throw new ApiError(404, 'Trainer not found or inactive.');
  }

  const { dayOfWeek } = parseISTDateTime(dateStr, '00:00');
  const avail = await resolveAvailabilityDoc(trainerId);
  const slotDur = Math.max(15, Math.min(180, Number(durationMinutes || avail.slotDurationMinutes || 60)));

  if (avail.isAcceptingBookings === false) {
    return { date: dateStr, isWorking: false, reason: 'Bookings paused', slots: [] };
  }
  const holiday = (avail.unavailableDates || []).find((u) => u.date === dateStr);
  if (holiday) {
    return { date: dateStr, isWorking: false, reason: holiday.reason || 'Unavailable date', slots: [] };
  }
  const dayCfg = (avail.weeklySchedule || []).find((d) => d.dayOfWeek === dayOfWeek);
  if (!dayCfg || !dayCfg.isWorking) {
    return { date: dateStr, isWorking: false, reason: 'Non-working day', slots: [] };
  }

  const workStart = parseTimeToMinutes(dayCfg.startTime);
  const workEnd = parseTimeToMinutes(dayCfg.endTime);
  const breakStart = dayCfg.breakStart ? parseTimeToMinutes(dayCfg.breakStart) : null;
  const breakEnd = dayCfg.breakEnd ? parseTimeToMinutes(dayCfg.breakEnd) : null;

  const dayBookings = await TrainingBooking.find({
    trainerId,
    sessionDate: dateStr,
    status: { $in: ACTIVE_OCCUPYING_BOOKING_STATUSES },
  })
    .select('startAt endAt trainingType')
    .lean();

  const slots = [];
  for (let mins = workStart; mins + slotDur <= workEnd; mins += slotDur) {
    const endMins = mins + slotDur;
    if (breakStart !== null && breakEnd !== null && mins < breakEnd && endMins > breakStart) {
      continue;
    }
    const startTime = minutesToTimeStr(mins);
    const endTime = minutesToTimeStr(endMins);
    const { dateObj: slotStartAt } = parseISTDateTime(dateStr, startTime);
    const slotEndAt = new Date(slotStartAt.getTime() + slotDur * 60 * 1000);

    const isPast = slotStartAt.getTime() <= now.getTime();
    const overlapping = dayBookings.filter(
      (b) => new Date(b.startAt).getTime() < slotEndAt.getTime() && new Date(b.endAt).getTime() > slotStartAt.getTime()
    );
    const isBooked = overlapping.length > 0;

    slots.push({
      startTime,
      endTime,
      durationMinutes: slotDur,
      available: !isPast && !isBooked,
      bookedCount: overlapping.length,
      isPast,
    });
  }

  return {
    date: dateStr,
    isWorking: true,
    workingHours: `${dayCfg.startTime}–${dayCfg.endTime} IST`,
    breakWindow: dayCfg.breakStart && dayCfg.breakEnd ? `${dayCfg.breakStart}–${dayCfg.breakEnd} IST` : '',
    slots,
  };
}

export async function autoSelectTrainerForProgram(program, sessionDate = null, startTime = null, durationMinutes = 60) {
  const candidateIds = Array.isArray(program?.assignedTrainers) && program.assignedTrainers.length > 0
    ? program.assignedTrainers
    : null;

  const query = { isActive: true, autoAssignEnabled: { $ne: false } };
  if (candidateIds) query._id = { $in: candidateIds };

  const candidates = await Trainer.find(query).sort({ featured: -1, displayOrder: 1 }).lean();
  if (candidates.length === 0) return null;

  if (!sessionDate || !startTime) {
    return candidates[0];
  }

  for (const candidate of candidates) {
    try {
      await validateTrainerSlot({
        trainerId: candidate._id,
        sessionDate,
        startTime,
        durationMinutes,
        trainingType: 'One-to-One',
      });
      return candidate;
    } catch {
      // try next candidate
    }
  }
  return null;
}
