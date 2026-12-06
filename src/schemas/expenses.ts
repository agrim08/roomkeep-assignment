import { z } from "zod";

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
  amount: z.coerce.number().int().positive("Amount must be greater than zero."),
  spentOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."),
  note: z.string().trim().max(300).optional(),
});

export const listExpensesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  category: z.string().trim().optional(),
  period: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
  q: z.string().trim().optional(),
});

export const expenseSummaryQuerySchema = z.object({
  period: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ListExpensesQuery = z.infer<typeof listExpensesQuerySchema>;
export type ExpenseSummaryQuery = z.infer<typeof expenseSummaryQuerySchema>;
