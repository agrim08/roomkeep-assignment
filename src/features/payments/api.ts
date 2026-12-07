import { apiFetch, apiFetchList } from "@/lib/api-client";
import type { RecordPaymentInput, ReversePaymentInput } from "@/schemas/payments";
import type {
  PaymentListItem,
  PaymentReceiptData,
  PaymentsFilters,
  ResidentLedgerData,
} from "./types";

export async function fetchPayments(filters: PaymentsFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.method) params.set("method", filters.method);
  if (filters.q) params.set("q", filters.q);
  const qs = params.toString();
  return apiFetchList<PaymentListItem>(`/api/v1/payments${qs ? `?${qs}` : ""}`);
}

export async function fetchPaymentReceipt(id: string, isResident = false) {
  const path = isResident ? `/api/v1/me/payments/${id}` : `/api/v1/payments/${id}`;
  return apiFetch<PaymentReceiptData>(path, isResident ? { propertyId: null } : {});
}

export async function fetchResidentLedger(residentId: string) {
  return apiFetch<ResidentLedgerData>(`/api/v1/residents/${residentId}/ledger`);
}

export async function recordPaymentApi(input: RecordPaymentInput, idempotencyKey: string) {
  return apiFetch<{ id: string }>("/api/v1/payments", {
    method: "POST",
    body: input,
    idempotencyKey,
  });
}

export async function reversePaymentApi(paymentId: string, input: ReversePaymentInput) {
  return apiFetch(`/api/v1/payments/${paymentId}/reverse`, {
    method: "POST",
    body: input,
  });
}
