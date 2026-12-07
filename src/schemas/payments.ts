import { z } from "zod";
import { MAX_BACKDATE_DAYS, MAX_PAYMENT_PAISE, boundedDateSchema } from "./common";

export const recordPaymentSchema = z.object({
  residentId: z.string().trim().min(1, "Resident is required."),
  amount: z.coerce
    .number()
    .int("Payment amount must be an integer in paise.")
    .positive("Payment amount must be greater than 0.")
    .max(MAX_PAYMENT_PAISE, "Payment amount cannot exceed ₹10,00,000."),
  method: z.enum(["CASH", "UPI", "BANK_TRANSFER"]),
  reference: z.string().trim().max(100).optional(),
  receivedOn: boundedDateSchema({
    minDaysOffset: -MAX_BACKDATE_DAYS,
    maxDaysOffset: 0,
    label: "Payment date",
  }),
  invoiceId: z.string().trim().optional(),
});

export const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  residentId: z.string().trim().optional(),
  method: z.enum(["CASH", "UPI", "BANK_TRANSFER", "DEPOSIT_ADJUSTMENT"]).optional(),
  q: z.string().trim().optional(),
});

export const reversePaymentSchema = z.object({
  reason: z.string().trim().min(3, "Reversal reason is required.").max(200),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
export type ReversePaymentInput = z.infer<typeof reversePaymentSchema>;
