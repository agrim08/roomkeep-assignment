export type AnnouncementAudience = "ALL" | "RESIDENTS" | "STAFF";

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  createdBy: { id: string; name: string };
  createdAt: string;
}

export interface AnnouncementsFilters {
  page?: number;
  pageSize?: number;
  audience?: AnnouncementAudience;
}
