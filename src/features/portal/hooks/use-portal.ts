"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { CreateComplaintInput, ReopenComplaintInput } from "@/schemas/complaints";
import {
  createMyComplaintApi,
  fetchMyAnnouncements,
  fetchMyComplaints,
  fetchMyLedger,
  fetchMyStay,
  reopenMyComplaintApi,
} from "../api";

export function useMyStay() {
  return useQuery({
    queryKey: queryKeys.portal.stay,
    queryFn: fetchMyStay,
  });
}

export function useMyLedger() {
  return useQuery({
    queryKey: queryKeys.portal.ledger,
    queryFn: fetchMyLedger,
  });
}

export function useMyComplaints() {
  return useQuery({
    queryKey: queryKeys.portal.complaints,
    queryFn: fetchMyComplaints,
  });
}

export function useMyAnnouncements(enabled = true) {
  return useQuery({
    queryKey: queryKeys.portal.announcements,
    queryFn: fetchMyAnnouncements,
    enabled,
  });
}

export function useCreateMyComplaint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateComplaintInput) => createMyComplaintApi(input),
    onSuccess: () => {
      toast.success("Complaint filed");
      void queryClient.invalidateQueries({ queryKey: queryKeys.portal.complaints });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not file complaint.");
    },
  });
}

export function useReopenMyComplaint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ReopenComplaintInput }) =>
      reopenMyComplaintApi(id, input),
    onSuccess: () => {
      toast.success("Complaint reopened");
      void queryClient.invalidateQueries({ queryKey: queryKeys.portal.complaints });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not reopen complaint.");
    },
  });
}
