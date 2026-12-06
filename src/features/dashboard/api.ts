import { apiFetch } from "@/lib/api-client";
import type { DashboardSummary } from "./types";

export async function fetchDashboardSummary() {
  return apiFetch<DashboardSummary>("/api/v1/dashboard");
}
