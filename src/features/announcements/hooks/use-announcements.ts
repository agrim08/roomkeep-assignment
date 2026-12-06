"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProperty } from "@/components/providers/AppProviders";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { CreateAnnouncementInput } from "@/schemas/announcements";
import {
  createAnnouncementApi,
  deleteAnnouncementApi,
  fetchAnnouncements,
} from "../api";
import type { AnnouncementsFilters } from "../types";

export function useAnnouncementsList(filters: AnnouncementsFilters, enabled = true) {
  const { propertyId } = useProperty();
  return useQuery({
    queryKey: queryKeys.announcements.list(propertyId, filters as Record<string, unknown>),
    queryFn: () => fetchAnnouncements(filters),
    enabled: Boolean(propertyId) && enabled,
  });
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (input: CreateAnnouncementInput) => createAnnouncementApi(input),
    onSuccess: () => {
      toast.success("Announcement posted");
      void queryClient.invalidateQueries({ queryKey: queryKeys.announcements.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.portal.announcements });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not post announcement.");
    },
  });
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient();
  const { propertyId } = useProperty();
  return useMutation({
    mutationFn: (id: string) => deleteAnnouncementApi(id),
    onSuccess: () => {
      toast.success("Announcement deleted");
      void queryClient.invalidateQueries({ queryKey: queryKeys.announcements.all(propertyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.portal.announcements });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Could not delete announcement.");
    },
  });
}
