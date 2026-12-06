"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type {
  BlockBedInput,
  CreateBedInput,
  CreateRoomInput,
  UpdateRoomInput,
} from "@/schemas/inventory";
import {
  blockBedApi,
  createBedApi,
  createRoomApi,
  fetchRoomsBoard,
  unblockBedApi,
  updateRoomApi,
} from "../api";
import type { RoomsFilters } from "../types";

export function useRoomsBoard(filters: RoomsFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.rooms.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchRoomsBoard(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useCreateRoom() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: CreateRoomInput) => createRoomApi(input),
    onSuccess: () => {
      toast.success("Room added");
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not add room.");
    },
  });
}

export function useUpdateRoom() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({ roomId, input }: { roomId: string; input: UpdateRoomInput }) =>
      updateRoomApi(roomId, input),
    onSuccess: () => {
      toast.success("Room updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not update room.");
    },
  });
}

export function useCreateBed() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({ roomId, input }: { roomId: string; input: CreateBedInput }) =>
      createBedApi(roomId, input),
    onSuccess: () => {
      toast.success("Bed added");
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not add bed.");
    },
  });
}

export function useBlockBed() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: ({ bedId, input }: { bedId: string; input: BlockBedInput }) =>
      blockBedApi(bedId, input),
    onSuccess: () => {
      toast.success("Bed blocked");
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not block bed.");
    },
  });
}

export function useUnblockBed() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (bedId: string) => unblockBedApi(bedId),
    onSuccess: () => {
      toast.success("Bed unblocked");
      void queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all(propertyId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not unblock bed.");
    },
  });
}
