import type { AnnouncementItem } from "@/features/announcements/types";
import type { ResidentLedgerData } from "@/features/payments/types";
import { apiFetch } from "@/lib/api-client";
import type { CreateComplaintInput, ReopenComplaintInput } from "@/schemas/complaints";
import type { PortalComplaintItem, PortalStayData } from "./types";

export async function fetchMyStay() {
  return apiFetch<PortalStayData>("/api/v1/me/stay", { propertyId: null });
}

export async function fetchMyLedger() {
  return apiFetch<ResidentLedgerData>("/api/v1/me/ledger", { propertyId: null });
}

export async function fetchMyComplaints() {
  return apiFetch<PortalComplaintItem[]>("/api/v1/me/complaints", { propertyId: null });
}

export async function fetchMyAnnouncements() {
  return apiFetch<AnnouncementItem[]>("/api/v1/me/announcements", { propertyId: null });
}

export async function createMyComplaintApi(input: CreateComplaintInput) {
  return apiFetch("/api/v1/me/complaints", { method: "POST", body: input, propertyId: null });
}

export async function reopenMyComplaintApi(id: string, input: ReopenComplaintInput) {
  return apiFetch(`/api/v1/me/complaints/${id}/reopen`, {
    method: "POST",
    body: input,
    propertyId: null,
  });
}
