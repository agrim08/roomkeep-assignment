import { apiFetch, apiFetchList } from "@/lib/api-client";
import type { AdjustInvoiceInput, VoidInvoiceInput } from "@/schemas/billing";
import type { InvoiceDetailData, InvoiceListItem, InvoicesFilters } from "./types";

export async function fetchInvoices(filters: InvoicesFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.period) params.set("period", filters.period);
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  const qs = params.toString();
  return apiFetchList<InvoiceListItem>(`/api/v1/invoices${qs ? `?${qs}` : ""}`);
}

export async function fetchInvoiceDetail(id: string) {
  return apiFetch<InvoiceDetailData>(`/api/v1/invoices/${id}`);
}

export async function runBillingApi(period: string) {
  return apiFetch<{ period: string; created: number; skipped: number }>("/api/v1/billing/runs", {
    method: "POST",
    body: { period },
  });
}

export async function addAdjustmentApi(invoiceId: string, input: AdjustInvoiceInput) {
  return apiFetch(`/api/v1/invoices/${invoiceId}/adjustments`, {
    method: "POST",
    body: input,
  });
}

export async function voidInvoiceApi(invoiceId: string, input: VoidInvoiceInput) {
  return apiFetch(`/api/v1/invoices/${invoiceId}/void`, {
    method: "POST",
    body: input,
  });
}
