export const IST_TIMEZONE = 'Asia/Kolkata';
export const IST_OFFSET_MS = 330 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns wall-clock calendar components in Asia/Kolkata (+05:30).
 */
export function getISTDateParts(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError('Invalid date supplied to getISTDateParts');
  }

  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1, // 1..12
    day: shifted.getUTCDate(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
    seconds: shifted.getUTCSeconds(),
    ms: shifted.getUTCMilliseconds(),
  };
}

/**
 * Builds a UTC Date instance corresponding to an Asia/Kolkata wall-clock timestamp.
 */
export function fromISTDateParts({
  year,
  month,
  day,
  hours = 0,
  minutes = 0,
  seconds = 0,
  ms = 0,
}) {
  const utcMs = Date.UTC(year, month - 1, day, hours, minutes, seconds, ms) - IST_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Number of days in a Gregorian calendar month (month: 1..12).
 */
export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Calculates membership endDate in Asia/Kolkata by adding calendar months
 * (clamping month-end overflow such as Jan 31 -> Feb 28/29) and setting the
 * expiry boundary to 23:59:59.999 Asia/Kolkata on the resulting calendar day.
 */
export function addCalendarMonthsIST(startDate, durationMonths) {
  const months = Number(durationMonths);
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError('durationMonths must be a positive integer');
  }

  const { year, month, day } = getISTDateParts(startDate);
  const zeroBasedMonth = month - 1 + months;
  const targetYear = year + Math.floor(zeroBasedMonth / 12);
  const targetMonth = (zeroBasedMonth % 12) + 1;
  const maxDay = getDaysInMonth(targetYear, targetMonth);
  const targetDay = Math.min(day, maxDay);

  return fromISTDateParts({
    year: targetYear,
    month: targetMonth,
    day: targetDay,
    hours: 23,
    minutes: 59,
    seconds: 59,
    ms: 999,
  });
}

/**
 * Signed IST calendar day difference between targetDate's IST date and referenceDate's IST date.
 */
export function getCalendarDaysUntilIST(targetDate, referenceDate = new Date()) {
  const t = getISTDateParts(targetDate);
  const r = getISTDateParts(referenceDate);
  const targetDayMs = Date.UTC(t.year, t.month - 1, t.day);
  const refDayMs = Date.UTC(r.year, r.month - 1, r.day);
  return Math.round((targetDayMs - refDayMs) / MS_PER_DAY);
}

/**
 * Remaining active days in Asia/Kolkata (>= 1 while now <= endDate; 0 once expired).
 */
export function getRemainingDaysIST(endDate, now = new Date()) {
  const end = endDate instanceof Date ? endDate : new Date(endDate);
  const ref = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(end.getTime()) || end.getTime() < ref.getTime()) {
    return 0;
  }
  return Math.max(1, getCalendarDaysUntilIST(end, ref));
}

export function formatISTDate(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: IST_TIMEZONE,
  }).format(date);
}
