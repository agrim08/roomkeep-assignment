"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { AdjustInvoiceInput, VoidInvoiceInput } from "@/schemas/billing";
import {
  addAdjustmentApi,
  fetchInvoiceDetail,
  fetchInvoices,
  runBillingApi,
  voidInvoiceApi,
} from "../api";
import type { InvoicesFilters } from "../types";

export function useInvoicesList(filters: InvoicesFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.invoices.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchInvoices(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useInvoiceDetail(id: string | null) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.invoices.detail(propertyId, id ?? ""),
    queryFn: () => fetchInvoiceDetail(id!),
    enabled: Boolean(propertyId && id),
  });
}

export function useRunBilling() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (period: string) => runBillingApi(period),
    onSuccess: (res) => {
      toast.success(`Billing run complete: ${res.created} created, ${res.skipped} skipped`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not run billing.");
    },
  });
}

export function useAddAdjustment(invoiceId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: AdjustInvoiceInput) => addAdjustmentApi(invoiceId, input),
    onSuccess: () => {
      toast.success("Adjustment added");
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not add adjustment.");
    },
  });
}

export function useVoidInvoice(invoiceId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: VoidInvoiceInput) => voidInvoiceApi(invoiceId, input),
    onSuccess: () => {
      toast.success("Invoice voided");
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not void invoice.");
    },
  });
}
