import { z } from "zod";
import { MAX_BACKDATE_DAYS, MAX_DEDUCTION_PAISE, boundedDateSchema } from "./common";

export const settlementLineSchema = z.object({
  label: z.string().trim().min(2, "Label is required.").max(80),
  amount: z.coerce
    .number()
    .int("Deduction amount must be an integer in paise.")
    .positive("Deduction amount must be greater than 0.")
    .max(MAX_DEDUCTION_PAISE, "Deduction amount cannot exceed ₹10,00,000."),
  reason: z.string().trim().min(2, "Reason is required.").max(200),
});

export const upsertSettlementDraftSchema = z.object({
  lines: z
    .array(settlementLineSchema)
    .max(20, "A settlement can have at most 20 deduction lines.")
    .default([]),
  adjustDuesAgainstDeposit: z.boolean().default(false),
});

export const finalizeSettlementSchema = z.object({
  endDate: boundedDateSchema({
    minDaysOffset: -MAX_BACKDATE_DAYS,
    maxDaysOffset: 30,
    label: "Checkout date",
  }),
  refundMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER"]).default("BANK_TRANSFER"),
});

export type SettlementLineInput = z.infer<typeof settlementLineSchema>;
export type UpsertSettlementDraftInput = z.infer<typeof upsertSettlementDraftSchema>;
export type FinalizeSettlementInput = z.infer<typeof finalizeSettlementSchema>;
