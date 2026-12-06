"use client";

import { useQuery } from "@tanstack/react-query";
import { useProperty } from "@/components/providers/AppProviders";
import { queryKeys } from "@/lib/query-keys";
import { fetchDashboardSummary } from "../api";

export function useDashboardSummary() {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.dashboard.summary(propertyId),
    queryFn: fetchDashboardSummary,
    enabled: Boolean(propertyId),
  });
}
