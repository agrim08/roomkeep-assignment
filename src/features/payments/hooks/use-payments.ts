"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { RecordPaymentInput, ReversePaymentInput } from "@/schemas/payments";
import {
  fetchPaymentReceipt,
  fetchPayments,
  fetchResidentLedger,
  recordPaymentApi,
  reversePaymentApi,
} from "../api";
import type { PaymentsFilters } from "../types";

export function usePaymentsList(filters: PaymentsFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.payments.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchPayments(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function usePaymentReceipt(paymentId: string, isResident = false) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: [...queryKeys.payments.detail(paymentId), propertyId, isResident],
    queryFn: () => fetchPaymentReceipt(paymentId, isResident),
    enabled: Boolean(paymentId) && (isResident || Boolean(propertyId)),
  });
}

export function useResidentLedger(residentId: string) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.residents.ledger(propertyId, residentId),
    queryFn: () => fetchResidentLedger(residentId),
    enabled: Boolean(propertyId && residentId),
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({
      input,
      idempotencyKey,
    }: {
      input: RecordPaymentInput;
      idempotencyKey: string;
    }) => recordPaymentApi(input, idempotencyKey),
    onSuccess: () => {
      toast.success("Payment recorded");
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not record payment.");
    },
  });
}

export function useReversePayment() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({ paymentId, input }: { paymentId: string; input: ReversePaymentInput }) =>
      reversePaymentApi(paymentId, input),
    onSuccess: () => {
      toast.success("Payment reversed");
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not reverse payment.");
    },
  });
}
