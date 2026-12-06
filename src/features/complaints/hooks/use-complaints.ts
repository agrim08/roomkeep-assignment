"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type {
  AddComplaintCommentInput,
  AssignComplaintInput,
  UpdateComplaintStatusInput,
} from "@/schemas/complaints";
import {
  addComplaintCommentApi,
  assignComplaintApi,
  fetchComplaintAssignees,
  fetchComplaintDetail,
  fetchComplaints,
  updateComplaintStatusApi,
} from "../api";
import type { ComplaintsFilters } from "../types";

export function useComplaintsList(filters: ComplaintsFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.complaints.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchComplaints(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useComplaintDetail(id: string | null) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.complaints.detail(propertyId, id ?? ""),
    queryFn: () => fetchComplaintDetail(id!),
    enabled: Boolean(propertyId && id),
  });
}

export function useComplaintAssignees(enabled: boolean, q?: string) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.complaints.assignees(propertyId, q),
    queryFn: () => fetchComplaintAssignees(q),
    enabled: Boolean(propertyId && enabled),
  });
}

export function useAssignComplaint(complaintId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: AssignComplaintInput) => assignComplaintApi(complaintId, input),
    onSuccess: () => {
      toast.success("Ticket assigned");
      void queryClient.invalidateQueries({ queryKey: queryKeys.complaints.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not assign ticket.");
    },
  });
}

export function useUpdateComplaintStatus(complaintId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: UpdateComplaintStatusInput) =>
      updateComplaintStatusApi(complaintId, input),
    onSuccess: () => {
      toast.success("Status updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.complaints.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not update status.");
    },
  });
}

export function useAddComplaintComment(complaintId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: AddComplaintCommentInput) =>
      addComplaintCommentApi(complaintId, input),
    onSuccess: () => {
      toast.success("Comment added");
      void queryClient.invalidateQueries({ queryKey: queryKeys.complaints.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not add comment.");
    },
  });
}
