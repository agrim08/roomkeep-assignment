import { apiFetch, apiFetchList } from "@/lib/api-client";
import type { CreateExpenseInput } from "@/schemas/expenses";
import type { ExpenseListItem, ExpenseSummaryData, ExpensesFilters } from "./types";

export async function fetchExpenses(filters: ExpensesFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  if (filters.category) params.set("category", filters.category);
  if (filters.period) params.set("period", filters.period);
  if (filters.q) params.set("q", filters.q);
  const qs = params.toString();
  return apiFetchList<ExpenseListItem>(`/api/v1/expenses${qs ? `?${qs}` : ""}`);
}

export async function fetchExpenseSummary(period?: string): Promise<ExpenseSummaryData> {
  const qs = period ? `?period=${encodeURIComponent(period)}` : "";
  return apiFetch<ExpenseSummaryData>(`/api/v1/expenses/summary${qs}`);
}

export async function createExpenseApi(input: CreateExpenseInput): Promise<ExpenseListItem> {
  return apiFetch<ExpenseListItem>("/api/v1/expenses", { method: "POST", body: input });
}

export async function deleteExpenseApi(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/expenses/${id}`, { method: "DELETE" });
}
