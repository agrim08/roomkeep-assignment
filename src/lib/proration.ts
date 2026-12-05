import {
  daysInMonth,
  diffDaysInclusive,
  firstDayOfMonth,
  lastDayOfMonth,
  parseDateOnly,
} from "./dates";

export interface ProrateInput {
  monthlyRent: number; // integer paise
  startDate: string; // YYYY-MM-DD
  endDate?: string | null; // YYYY-MM-DD | null
  period: string; // YYYY-MM or YYYY-MM-DD
}

export interface ProrateResult {
  days: number;
  daysInPeriod: number;
  amount: number; // integer paise
}

/**
 * Prorates a stay segment for a given billing period (YYYY-MM) in integer paise.
 * Formula (PRD 5.1):
 *   days = min(L, endDate ?? L) - max(F, startDate) + 1
 *   amount = round(monthlyRent * days / daysInMonth(P))  // half up
 */
export function prorateStaySegment(input: ProrateInput): ProrateResult {
  if (!Number.isSafeInteger(input.monthlyRent) || input.monthlyRent < 0) {
    throw new Error(`monthlyRent must be a non-negative integer in paise, got ${input.monthlyRent}`);
  }

  const firstDay = firstDayOfMonth(input.period);
  const lastDay = lastDayOfMonth(input.period);
  const { year, month } = parseDateOnly(firstDay);
  const totalDays = daysInMonth(year, month);

  parseDateOnly(input.startDate);
  if (input.endDate) {
    parseDateOnly(input.endDate);
  }

  const effectiveStart = input.startDate > firstDay ? input.startDate : firstDay;
  const effectiveEnd =
    input.endDate && input.endDate < lastDay ? input.endDate : lastDay;

  if (effectiveStart > effectiveEnd) {
    return { days: 0, daysInPeriod: totalDays, amount: 0 };
  }

  const days = diffDaysInclusive(effectiveStart, effectiveEnd);
  const amount = Math.round((input.monthlyRent * days) / totalDays);

  return {
    days,
    daysInPeriod: totalDays,
    amount,
  };
}
