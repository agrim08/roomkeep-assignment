import { z } from "zod";
import { MAX_ADJUSTMENT_PAISE, billingRunPeriodSchema, periodFormatSchema } from "./common";

export const periodSchema = periodFormatSchema;

export const runBillingSchema = z.object({
  period: billingRunPeriodSchema,
});

export const listInvoicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  period: periodFormatSchema.optional(),
  residentId: z.string().trim().optional(),
  status: z.enum(["ISSUED", "PARTIALLY_PAID", "PAID", "VOID", "OVERDUE"]).optional(),
  q: z.string().trim().optional(),
});

export const adjustInvoiceSchema = z.object({
  description: z.string().trim().min(3, "Description is required.").max(200),
  amount: z.coerce
    .number()
    .int("Adjustment amount must be an integer in paise.")
    .min(-MAX_ADJUSTMENT_PAISE, "Adjustment cannot be less than -₹5,00,000.")
    .max(MAX_ADJUSTMENT_PAISE, "Adjustment cannot exceed ₹5,00,000.")
    .refine((n) => n !== 0, "Adjustment amount cannot be zero."),
});

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(3, "Void reason is required.").max(200),
});

export type RunBillingInput = z.infer<typeof runBillingSchema>;
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
export type AdjustInvoiceInput = z.infer<typeof adjustInvoiceSchema>;
export type VoidInvoiceInput = z.infer<typeof voidInvoiceSchema>;
