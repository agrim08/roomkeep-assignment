import { z } from "zod";
import { addDays, addMonths, parseDateOnly, todayIST } from "@/lib/dates";

// Money upper bounds in integer paise (well below PostgreSQL INT4 max 2,147,483,647)
export const MAX_RENT_PAISE = 10_000_000; // ₹1,00,000 / month
export const MAX_DEPOSIT_PAISE = 100_000_000; // ₹10,00,000
export const MAX_PAYMENT_PAISE = 100_000_000; // ₹10,00,000
export const MAX_ADJUSTMENT_PAISE = 50_000_000; // ±₹5,00,000
export const MAX_EXPENSE_PAISE = 100_000_000; // ₹10,00,000
export const MAX_DEDUCTION_PAISE = 100_000_000; // ₹10,00,000

export const MAX_BACKDATE_DAYS = 90;
export const MAX_BACKDATE_GRACE_DAYS = 7;

export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
  .refine((val) => {
    try {
      parseDateOnly(val);
      return true;
    } catch {
      return false;
    }
  }, "Invalid calendar date.");

export function boundedDateSchema(options: {
  minDaysOffset: number;
  maxDaysOffset: number;
  label: string;
}) {
  return dateOnlySchema.superRefine((val, ctx) => {
    const today = todayIST();
    const minDate = addDays(today, options.minDaysOffset);
    const maxDate = addDays(today, options.maxDaysOffset);
    if (val < minDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${options.label} cannot be earlier than ${minDate}.`,
      });
    } else if (val > maxDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${options.label} cannot be later than ${maxDate}.`,
      });
    }
  });
}

export const periodFormatSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Period must be in YYYY-MM format.");

export const billingRunPeriodSchema = periodFormatSchema.superRefine((val, ctx) => {
  const currentMonth = todayIST().slice(0, 7);
  const minPeriod = addMonths(currentMonth, -12);
  const maxPeriod = addMonths(currentMonth, 1);
  if (val < minPeriod || val > maxPeriod) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Billing period must be between ${minPeriod} and ${maxPeriod}.`,
    });
  }
});

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(?=(?:.*\d){8,15})[0-9+\-\s]{8,20}$/, "Enter a valid phone number (8–15 digits).");
