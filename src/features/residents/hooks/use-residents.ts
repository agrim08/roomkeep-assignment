"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type {
  CheckInInput,
  CreateResidentInput,
  ImportResidentsInput,
  NoticeStayInput,
  TransferStayInput,
  UpdateResidentInput,
} from "@/schemas/residents";
import type { FinalizeSettlementInput, UpsertSettlementDraftInput } from "@/schemas/settlements";
import {
  checkInApi,
  createResidentApi,
  fetchFreeBeds,
  fetchResidentDetail,
  fetchResidents,
  fetchSettlementApi,
  finalizeSettlementApi,
  importResidentsApi,
  recordNoticeApi,
  saveSettlementDraftApi,
  transferStayApi,
  updateResidentApi,
} from "../api";
import type { ResidentsFilters } from "../types";

export function useResidentsList(filters: ResidentsFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.residents.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchResidents(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useResidentDetail(id: string) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.residents.detail(propertyId, id),
    queryFn: () => fetchResidentDetail(id),
    enabled: Boolean(propertyId && id),
  });
}

export function useFreeBeds(enabled: boolean, q?: string) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.beds.list(propertyId, { occupancy: "FREE", q: q ?? "" }),
    queryFn: () => fetchFreeBeds(q),
    enabled: Boolean(propertyId && enabled),
  });
}

export function useCreateResident() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: CreateResidentInput) => createResidentApi(input),
    onSuccess: () => {
      toast.success("Resident added");
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not add resident.");
    },
  });
}

export function useImportResidents() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: ImportResidentsInput) => importResidentsApi(input),
    onSuccess: (res) => {
      if (res.mode === "commit") {
        toast.success(`Imported ${res.createdCount} resident${res.createdCount === 1 ? "" : "s"}`);
        void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      }
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not import CSV.");
    },
  });
}

export function useUpdateResident(residentId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: UpdateResidentInput) => updateResidentApi(residentId, input),
    onSuccess: () => {
      toast.success("Resident updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not update resident.");
    },
  });
}

export function useCheckIn() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: CheckInInput) => checkInApi(input),
    onSuccess: () => {
      toast.success("Resident checked in");
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.beds.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Check-in failed.");
    },
  });
}

export function useTransferStay() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({ stayId, input }: { stayId: string; input: TransferStayInput }) =>
      transferStayApi(stayId, input),
    onSuccess: () => {
      toast.success("Bed transferred");
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.beds.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Transfer failed.");
    },
  });
}

export function useRecordNotice() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({ stayId, input }: { stayId: string; input: NoticeStayInput }) =>
      recordNoticeApi(stayId, input),
    onSuccess: () => {
      toast.success("Notice recorded");
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not record notice.");
    },
  });
}

export function useSettlement(stayId: string | null, enabled: boolean) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.stays.settlement(propertyId, stayId ?? ""),
    queryFn: () => fetchSettlementApi(stayId!),
    enabled: Boolean(propertyId && stayId && enabled),
  });
}

export function useSaveSettlementDraft(stayId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: UpsertSettlementDraftInput) => saveSettlementDraftApi(stayId, input),
    onSuccess: () => {
      toast.success("Settlement draft saved");
      void queryClient.invalidateQueries({
        queryKey: queryKeys.stays.settlement(propertyId, stayId),
      });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not save settlement draft.");
    },
  });
}

export function useFinalizeSettlement(stayId: string) {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: FinalizeSettlementInput) => finalizeSettlementApi(stayId, input),
    onSuccess: () => {
      toast.success("Settlement finalized");
      void queryClient.invalidateQueries({
        queryKey: queryKeys.stays.settlement(propertyId, stayId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.residents.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.beds.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not finalize settlement.");
    },
  });
}
