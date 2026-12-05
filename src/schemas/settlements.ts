import { z } from "zod";
import { parseDateOnly } from "@/lib/dates";

const dateOnlySchema = z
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

export const settlementLineSchema = z.object({
  label: z.string().trim().min(2, "Label is required.").max(80),
  amount: z.coerce.number().int().positive("Deduction amount must be greater than 0."),
  reason: z.string().trim().min(2, "Reason is required.").max(200),
});

export const upsertSettlementDraftSchema = z.object({
  lines: z.array(settlementLineSchema).default([]),
  adjustDuesAgainstDeposit: z.boolean().default(false),
});

export const finalizeSettlementSchema = z.object({
  endDate: dateOnlySchema,
  refundMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER"]).default("BANK_TRANSFER"),
});

export type SettlementLineInput = z.infer<typeof settlementLineSchema>;
export type UpsertSettlementDraftInput = z.infer<typeof upsertSettlementDraftSchema>;
export type FinalizeSettlementInput = z.infer<typeof finalizeSettlementSchema>;
