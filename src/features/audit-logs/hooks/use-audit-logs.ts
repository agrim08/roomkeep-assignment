"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { fetchAuditLogs } from "../api";
import type { AuditLogFilters } from "../types";

export function useAuditLogsList(filters: AuditLogFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.auditLogs.list(filters as Record<string, unknown>),
    queryFn: () => fetchAuditLogs(filters),
    enabled,
  });
}
