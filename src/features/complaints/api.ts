import { apiFetch, apiFetchList } from "@/lib/api-client";
import type {
  AddComplaintCommentInput,
  AssignComplaintInput,
  UpdateComplaintStatusInput,
} from "@/schemas/complaints";
import type {
  ComplaintAssignee,
  ComplaintDetailData,
  ComplaintListItem,
  ComplaintsFilters,
} from "./types";

export async function fetchComplaints(filters: ComplaintsFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  const qs = params.toString();
  return apiFetchList<ComplaintListItem>(`/api/v1/complaints${qs ? `?${qs}` : ""}`);
}

export async function fetchComplaintDetail(id: string) {
  return apiFetch<ComplaintDetailData>(`/api/v1/complaints/${id}`);
}

export async function fetchComplaintAssignees(q?: string) {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  return apiFetch<ComplaintAssignee[]>(`/api/v1/complaints/assignees${qs}`);
}

export async function assignComplaintApi(id: string, input: AssignComplaintInput) {
  return apiFetch(`/api/v1/complaints/${id}/assign`, { method: "POST", body: input });
}

export async function updateComplaintStatusApi(id: string, input: UpdateComplaintStatusInput) {
  return apiFetch(`/api/v1/complaints/${id}/status`, { method: "POST", body: input });
}

export async function addComplaintCommentApi(id: string, input: AddComplaintCommentInput) {
  return apiFetch(`/api/v1/complaints/${id}/comments`, { method: "POST", body: input });
}
