import { apiFetchList } from "@/lib/api-client";
import type { AuditLogFilters, AuditLogItem } from "./types";

export async function fetchAuditLogs(filters: AuditLogFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  if (filters.action) params.set("action", filters.action);
  if (filters.entityType) params.set("entityType", filters.entityType);
  if (filters.propertyId) params.set("propertyId", filters.propertyId);
  if (filters.q) params.set("q", filters.q);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  const qs = params.toString();
  return apiFetchList<AuditLogItem>(`/api/v1/audit-logs${qs ? `?${qs}` : ""}`);
}
