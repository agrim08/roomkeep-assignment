"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog, EmptyState, ErrorState, StatusBadge } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly } from "@/lib/dates";
import { useAnnouncementsList, useDeleteAnnouncement } from "../hooks/use-announcements";
import type {
  AnnouncementAudience,
  AnnouncementItem,
  AnnouncementsFilters,
} from "../types";
import { PostAnnouncementDialog } from "./PostAnnouncementDialog";

const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = {
  ALL: "Everyone",
  RESIDENTS: "Residents",
  STAFF: "Staff",
};

export function AnnouncementsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [postOpen, setPostOpen] = useState(false);
  const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);

  const filters: AnnouncementsFilters = {
    page: Number(searchParams.get("page") || "1"),
    audience: (searchParams.get("audience") as AnnouncementAudience) || undefined,
  };

  const { userRole } = useProperty();
  const canPost = userRole === "OWNER" || userRole === "ADMIN";

  const { data, isLoading, isError, error, refetch } = useAnnouncementsList(filters);
  const deleteAnnouncement = useDeleteAnnouncement();

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "ALL_FILTER") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    await deleteAnnouncement.mutateAsync(deleting.id);
    setDeleting(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Announcements"
        description="Broadcast property notices, maintenance schedules, and rent reminders."
        actions={
          <Button
            type="button"
            className="rounded-[4px]"
            disabled={!canPost}
            onClick={() => setPostOpen(true)}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Post notice
          </Button>
        }
      />

      <div className="flex items-center gap-3">
        <Select
          value={filters.audience ?? "ALL_FILTER"}
          onValueChange={(val) => updateParams({ audience: val, page: "1" })}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-48">
            <SelectValue placeholder="Audience">
              {filters.audience ? AUDIENCE_LABEL[filters.audience] : "All audiences"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL_FILTER">All audiences</SelectItem>
            <SelectItem value="ALL">Everyone</SelectItem>
            <SelectItem value="RESIDENTS">Residents</SelectItem>
            <SelectItem value="STAFF">Staff</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-[8px]" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load announcements."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="No announcements yet"
          description="Post property notices here so residents and staff stay informed."
          action={
            canPost ? (
              <Button type="button" className="rounded-[4px]" onClick={() => setPostOpen(true)}>
                Post notice
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((item) => (
            <article
              key={item.id}
              className="rounded-[8px] border border-border bg-surface p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-foreground">
                      {item.title}
                    </h2>
                    <StatusBadge
                      label={AUDIENCE_LABEL[item.audience]}
                      variant={
                        item.audience === "RESIDENTS"
                          ? "info"
                          : item.audience === "STAFF"
                            ? "warning"
                            : "neutral"
                      }
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Posted by {item.createdBy.name} on {formatDateOnly(item.createdAt.slice(0, 10))}
                  </p>
                </div>

                {canPost ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="rounded-[4px] text-status-danger hover:text-status-danger"
                    onClick={() => setDeleting(item)}
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Delete
                  </Button>
                ) : null}
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm text-foreground/90">{item.body}</p>
            </article>
          ))}
        </div>
      )}

      <PostAnnouncementDialog open={postOpen} onOpenChange={setPostOpen} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(v) => {
          if (!v) setDeleting(null);
        }}
        title="Delete announcement"
        description={deleting ? `Remove "${deleting.title}" from the notice board?` : ""}
        confirmLabel="Delete"
        variant="destructive"
        isPending={deleteAnnouncement.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
