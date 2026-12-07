import { z } from "zod";
import { MAX_EXPENSE_PAISE, boundedDateSchema, periodFormatSchema } from "./common";

export const EXPENSE_CATEGORIES = [
  "Utilities",
  "Maintenance",
  "Staff",
  "Supplies",
  "Food & Mess",
  "Other",
] as const;

export const createExpenseSchema = z.object({
  category: z.string().trim().min(2, "Category is required.").max(40),
  vendor: z.string().trim().max(80).optional(),
  amount: z.coerce
    .number()
    .int("Amount must be an integer in paise.")
    .positive("Amount must be greater than zero.")
    .max(MAX_EXPENSE_PAISE, "Expense amount cannot exceed ₹10,00,000."),
  spentOn: boundedDateSchema({
    minDaysOffset: -365,
    maxDaysOffset: 0,
    label: "Expense date",
  }),
  note: z.string().trim().max(300).optional(),
});

export const listExpensesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  category: z.string().trim().optional(),
  period: periodFormatSchema.optional(),
  q: z.string().trim().optional(),
});

export const expenseSummaryQuerySchema = z.object({
  period: periodFormatSchema.optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ListExpensesQuery = z.infer<typeof listExpensesQuerySchema>;
export type ExpenseSummaryQuery = z.infer<typeof expenseSummaryQuerySchema>;
