"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { InviteStaffInput, UpdateStaffInput } from "@/schemas/staff";
import { fetchStaff, inviteStaffApi, updateStaffApi } from "../api";
import type { StaffFilters } from "../types";

export function useStaffList(filters: StaffFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.staff.list(filters as Record<string, unknown>),
    queryFn: () => fetchStaff(filters),
    enabled,
  });
}

export function useInviteStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteStaffInput) => inviteStaffApi(input),
    onSuccess: (created) => {
      toast.success(`Invited ${created.name}`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.staff.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not invite staff member.");
    },
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ staffId, input }: { staffId: string; input: UpdateStaffInput }) =>
      updateStaffApi(staffId, input),
    onSuccess: (updated) => {
      const label = updated.isActive ? "Staff access updated" : "Staff access revoked";
      toast.success(label);
      void queryClient.invalidateQueries({ queryKey: queryKeys.staff.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not update staff member.");
    },
  });
}
