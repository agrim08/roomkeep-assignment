const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const PERIOD_REGEX = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

const istDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const displayDateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Returns the current business date in Asia/Kolkata as YYYY-MM-DD.
 */
export function todayIST(now: Date = new Date()): string {
  return istDateFormatter.format(now);
}

/**
 * Returns the number of calendar days in a given (year, month 1..12).
 */
export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid year/month: ${year}-${month}`);
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Parses and validates a YYYY-MM-DD business date string.
 */
export function parseDateOnly(value: string): { year: number; month: number; day: number } {
  const match = DATE_ONLY_REGEX.exec(value);
  if (!match) {
    throw new Error(`Invalid date-only string (expected YYYY-MM-DD): "${value}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month in date: "${value}"`);
  }
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new Error(`Invalid day in date: "${value}"`);
  }
  return { year, month, day };
}

/**
 * Formats a YYYY-MM-DD date string for UI display (e.g. "05 Dec 2026").
 */
export function formatDateOnly(value: string): string {
  const { year, month, day } = parseDateOnly(value);
  return displayDateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Returns YYYY-MM-01 for a YYYY-MM or YYYY-MM-DD period string.
 */
export function firstDayOfMonth(period: string): string {
  const match = PERIOD_REGEX.exec(period);
  if (!match) {
    throw new Error(`Invalid period string: "${period}"`);
  }
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month in period: "${period}"`);
  }
  if (match[3]) {
    parseDateOnly(period);
  }
  return `${match[1]}-${match[2]}-01`;
}

/**
 * Returns the last calendar date (YYYY-MM-DD) for a YYYY-MM or YYYY-MM-DD period string.
 */
export function lastDayOfMonth(period: string): string {
  const first = firstDayOfMonth(period);
  const { year, month } = parseDateOnly(first);
  const lastDay = daysInMonth(year, month);
  return `${year}-${pad2(month)}-${pad2(lastDay)}`;
}

/**
 * Adds a signed integer number of days to a YYYY-MM-DD business date.
 */
export function addDays(dateStr: string, days: number): string {
  if (!Number.isInteger(days)) {
    throw new Error(`Days offset must be an integer, received: ${days}`);
  }
  const { year, month, day } = parseDateOnly(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return `${utc.getUTCFullYear()}-${pad2(utc.getUTCMonth() + 1)}-${pad2(utc.getUTCDate())}`;
}

/**
 * Returns inclusive calendar day count between startStr and endStr (same day = 1).
 */
export function diffDaysInclusive(startStr: string, endStr: string): number {
  const start = parseDateOnly(startStr);
  const end = parseDateOnly(endStr);
  const startMs = Date.UTC(start.year, start.month - 1, start.day);
  const endMs = Date.UTC(end.year, end.month - 1, end.day);
  if (endMs < startMs) {
    throw new Error(`endDate (${endStr}) cannot be before startDate (${startStr})`);
  }
  return Math.round((endMs - startMs) / 86_400_000) + 1;
}

/**
 * Adds a signed integer number of calendar months to a YYYY-MM period string.
 */
export function addMonths(period: string, deltaMonths: number): string {
  if (!Number.isInteger(deltaMonths)) {
    throw new Error(`Months offset must be an integer, received: ${deltaMonths}`);
  }
  const first = firstDayOfMonth(period);
  const { year, month } = parseDateOnly(first);
  const utc = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  return `${utc.getUTCFullYear()}-${pad2(utc.getUTCMonth() + 1)}`;
}
