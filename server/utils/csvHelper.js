import WebsiteSettings from '../models/WebsiteSettings.js';

export function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function toCsvDocument(headers = [], rowArrays = []) {
  return [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rowArrays.map((cols) => cols.map((c) => escapeCsvCell(c)).join(',')),
  ].join('\n');
}

export function parseDateRangeFilter(startDate, endDate) {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) range.$gte = start;
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      if (String(endDate).length <= 10) {
        end.setUTCHours(23, 59, 59, 999);
      }
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
}

export async function bumpWebsiteSettingsVersion() {
  try {
    await WebsiteSettings.findOneAndUpdate(
      { singletonKey: 'default' },
      { $inc: { version: 1 } },
      { upsert: true }
    );
  } catch {
    // Non-blocking cache version bump
  }
}
