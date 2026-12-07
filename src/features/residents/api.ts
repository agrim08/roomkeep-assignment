import { apiFetch, apiFetchList } from "@/lib/api-client";
import type {
  CheckInInput,
  CreateResidentInput,
  ImportResidentsInput,
  NoticeStayInput,
  TransferStayInput,
  UpdateResidentInput,
} from "@/schemas/residents";
import type { FinalizeSettlementInput, UpsertSettlementDraftInput } from "@/schemas/settlements";
import type {
  FreeBedOption,
  ResidentDetailData,
  ResidentImportResponse,
  ResidentListItem,
  ResidentsFilters,
  SettlementDetailsResponse,
} from "./types";

export async function fetchResidents(filters: ResidentsFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  const qs = params.toString();
  return apiFetchList<ResidentListItem>(`/api/v1/residents${qs ? `?${qs}` : ""}`);
}

export async function fetchResidentDetail(id: string) {
  return apiFetch<ResidentDetailData>(`/api/v1/residents/${id}`);
}

export async function fetchFreeBeds(q?: string) {
  const params = new URLSearchParams({ occupancy: "FREE", pageSize: "50" });
  if (q) params.set("q", q);
  return apiFetchList<FreeBedOption>(`/api/v1/beds?${params.toString()}`);
}

export async function createResidentApi(input: CreateResidentInput) {
  return apiFetch<{ id: string }>("/api/v1/residents", { method: "POST", body: input });
}

export async function updateResidentApi(id: string, input: UpdateResidentInput) {
  return apiFetch(`/api/v1/residents/${id}`, { method: "PATCH", body: input });
}

export async function checkInApi(input: CheckInInput) {
  return apiFetch("/api/v1/stays", { method: "POST", body: input });
}

export async function transferStayApi(stayId: string, input: TransferStayInput) {
  return apiFetch(`/api/v1/stays/${stayId}/transfer`, { method: "POST", body: input });
}

export async function recordNoticeApi(stayId: string, input: NoticeStayInput) {
  return apiFetch(`/api/v1/stays/${stayId}/notice`, { method: "POST", body: input });
}

export async function fetchSettlementApi(stayId: string) {
  return apiFetch<SettlementDetailsResponse>(`/api/v1/stays/${stayId}/settlement`);
}

export async function saveSettlementDraftApi(stayId: string, input: UpsertSettlementDraftInput) {
  return apiFetch(`/api/v1/stays/${stayId}/settlement`, { method: "PUT", body: input });
}

export async function finalizeSettlementApi(stayId: string, input: FinalizeSettlementInput) {
  return apiFetch(`/api/v1/stays/${stayId}/settlement/finalize`, {
    method: "POST",
    body: input,
  });
}

export async function importResidentsApi(
  input: ImportResidentsInput
): Promise<ResidentImportResponse> {
  return apiFetch<ResidentImportResponse>("/api/v1/residents/import", {
    method: "POST",
    body: input,
  });
}
