import { apiFetch, apiFetchList } from "@/lib/api-client";
import type {
  CheckInInput,
  CreateResidentInput,
  NoticeStayInput,
  TransferStayInput,
  UpdateResidentInput,
} from "@/schemas/residents";
import type {
  FreeBedOption,
  ResidentDetailData,
  ResidentListItem,
  ResidentsFilters,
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

export async function fetchFreeBeds() {
  return apiFetchList<FreeBedOption>("/api/v1/beds?occupancy=FREE&pageSize=100");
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
