import { apiFetch, apiFetchList } from "@/lib/api-client";
import type { InviteStaffInput, UpdateStaffInput } from "@/schemas/staff";
import type { StaffFilters, StaffMemberItem } from "./types";

export async function fetchStaff(filters: StaffFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  if (filters.role) params.set("role", filters.role);
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  const qs = params.toString();
  return apiFetchList<StaffMemberItem>(`/api/v1/staff${qs ? `?${qs}` : ""}`);
}

export async function inviteStaffApi(input: InviteStaffInput): Promise<StaffMemberItem> {
  return apiFetch<StaffMemberItem>("/api/v1/staff", {
    method: "POST",
    body: input,
  });
}

export async function updateStaffApi(
  staffId: string,
  input: UpdateStaffInput
): Promise<StaffMemberItem> {
  return apiFetch<StaffMemberItem>(`/api/v1/staff/${staffId}`, {
    method: "PATCH",
    body: input,
  });
}
