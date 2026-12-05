import { z } from "zod";

export const periodSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Period must be in YYYY-MM format.");

export const runBillingSchema = z.object({
  period: periodSchema,
});

export const listInvoicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  period: periodSchema.optional(),
  residentId: z.string().trim().optional(),
  status: z.enum(["ISSUED", "PARTIALLY_PAID", "PAID", "VOID", "OVERDUE"]).optional(),
  q: z.string().trim().optional(),
});

export const adjustInvoiceSchema = z.object({
  description: z.string().trim().min(3, "Description is required.").max(200),
  amount: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, "Adjustment amount cannot be zero."),
});

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(3, "Void reason is required.").max(200),
});

export type RunBillingInput = z.infer<typeof runBillingSchema>;
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
export type AdjustInvoiceInput = z.infer<typeof adjustInvoiceSchema>;
export type VoidInvoiceInput = z.infer<typeof voidInvoiceSchema>;
