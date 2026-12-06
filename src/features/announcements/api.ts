import { apiFetch, apiFetchList } from "@/lib/api-client";
import type { CreateAnnouncementInput } from "@/schemas/announcements";
import type { AnnouncementItem, AnnouncementsFilters } from "./types";

export async function fetchAnnouncements(filters: AnnouncementsFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  if (filters.audience) params.set("audience", filters.audience);
  const qs = params.toString();
  return apiFetchList<AnnouncementItem>(`/api/v1/announcements${qs ? `?${qs}` : ""}`);
}

export async function createAnnouncementApi(
  input: CreateAnnouncementInput
): Promise<AnnouncementItem> {
  return apiFetch<AnnouncementItem>("/api/v1/announcements", { method: "POST", body: input });
}

export async function deleteAnnouncementApi(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/announcements/${id}`, { method: "DELETE" });
}
