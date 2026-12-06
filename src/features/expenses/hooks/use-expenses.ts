"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { CreateExpenseInput } from "@/schemas/expenses";
import { createExpenseApi, deleteExpenseApi, fetchExpenseSummary, fetchExpenses } from "../api";
import type { ExpensesFilters } from "../types";

export function useExpensesList(filters: ExpensesFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.expenses.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchExpenses(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useExpenseSummary(period?: string, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.expenses.summary(propertyId, period),
    queryFn: () => fetchExpenseSummary(period),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: CreateExpenseInput) => createExpenseApi(input),
    onSuccess: () => {
      toast.success("Expense recorded");
      void queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not record expense.");
    },
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (id: string) => deleteExpenseApi(id),
    onSuccess: () => {
      toast.success("Expense deleted");
      void queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not delete expense.");
    },
  });
}
