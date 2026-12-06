"use client";

import { useState } from "react";
import { SearchableSelect, StatusBadge, type StatusVariant } from "@/components/common";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import {
  useAddComplaintComment,
  useAssignComplaint,
  useComplaintAssignees,
  useComplaintDetail,
  useUpdateComplaintStatus,
} from "../hooks/use-complaints";
import type { ComplaintStatus } from "../types";

const STATUS_META: Record<ComplaintStatus, { label: string; variant: StatusVariant }> = {
  OPEN: { label: "Open", variant: "warning" },
  IN_PROGRESS: { label: "In progress", variant: "info" },
  RESOLVED: { label: "Resolved", variant: "success" },
  CLOSED: { label: "Closed", variant: "neutral" },
  REOPENED: { label: "Reopened", variant: "danger" },
};

interface ComplaintDetailDialogProps {
  complaintId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function ComplaintDetailDialog({
  complaintId,
  onOpenChange,
}: ComplaintDetailDialogProps) {
  const { userRole } = useProperty();
  const canAssign = userRole === "OWNER" || userRole === "ADMIN";

  const [assigneeSearch, setAssigneeSearch] = useState("");
  const debouncedAssigneeSearch = useDebouncedValue(assigneeSearch.trim(), 250);
  const [cachedAssigneeLabel, setCachedAssigneeLabel] = useState<string | undefined>(undefined);

  const { data: complaint, isLoading } = useComplaintDetail(complaintId);
  const { data: assignees, isFetching: assigneesLoading } = useComplaintAssignees(
    Boolean(complaintId) && canAssign,
    debouncedAssigneeSearch || undefined
  );
  const assignMutation = useAssignComplaint(complaintId ?? "");
  const statusMutation = useUpdateComplaintStatus(complaintId ?? "");
  const commentMutation = useAddComplaintComment(complaintId ?? "");

  const [assigneeId, setAssigneeId] = useState("");
  const [nextStatus, setNextStatus] = useState<"IN_PROGRESS" | "RESOLVED" | "CLOSED">(
    "IN_PROGRESS"
  );
  const [statusNote, setStatusNote] = useState("");
  const [comment, setComment] = useState("");

  const effectiveAssigneeId = assigneeId || complaint?.assignedTo?.id || assignees?.[0]?.id || "";
  const selectedAssignee = assignees?.find((a) => a.id === effectiveAssigneeId);
  const selectedAssigneeLabel = selectedAssignee
    ? `${selectedAssignee.name} (${selectedAssignee.role})`
    : cachedAssigneeLabel ??
      (complaint?.assignedTo
        ? `${complaint.assignedTo.name} (${complaint.assignedTo.role})`
        : undefined);

  async function handleAssign() {
    if (!effectiveAssigneeId) return;
    try {
      await assignMutation.mutateAsync({ assignedToId: effectiveAssigneeId });
    } catch {
      // toast handled
    }
  }

  async function handleStatusUpdate() {
    if (statusNote.trim().length < 2) return;
    try {
      await statusMutation.mutateAsync({ status: nextStatus, note: statusNote.trim() });
      setStatusNote("");
    } catch {
      // toast handled
    }
  }

  async function handleComment() {
    if (comment.trim().length < 2) return;
    try {
      await commentMutation.mutateAsync({ note: comment.trim() });
      setComment("");
    } catch {
      // toast handled
    }
  }

  return (
    <Dialog open={Boolean(complaintId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[8px] sm:max-w-xl">
        {isLoading || !complaint ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center justify-between gap-2 pr-6">
                <DialogTitle className="font-heading">{complaint.title}</DialogTitle>
                <StatusBadge
                  label={STATUS_META[complaint.status].label}
                  variant={STATUS_META[complaint.status].variant}
                />
              </div>
              <DialogDescription>
                {complaint.resident.fullName} ({complaint.resident.phone})
                {complaint.room ? ` — Room ${complaint.room.name}` : ""} — {complaint.category} (
                {complaint.priority})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <p className="rounded-[4px] border border-border bg-background/60 p-3 text-sm text-foreground">
                {complaint.description}
              </p>

              {canAssign && (assigneesLoading || (assignees && assignees.length > 0) || assigneeSearch) ? (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-[200px] flex-1 space-y-1">
                    <Label className="text-xs">Assign staff</Label>
                    <SearchableSelect
                      value={effectiveAssigneeId}
                      selectedLabel={selectedAssigneeLabel}
                      onValueChange={(val, opt) => {
                        setAssigneeId(val);
                        setCachedAssigneeLabel(opt.label);
                      }}
                      options={(assignees ?? []).map((a) => ({
                        value: a.id,
                        label: `${a.name} (${a.role})`,
                      }))}
                      placeholder={assigneesLoading ? "Loading staff..." : "Select staff"}
                      searchPlaceholder="Search staff name..."
                      searchValue={assigneeSearch}
                      onSearchChange={setAssigneeSearch}
                      isLoading={assigneesLoading}
                      emptyText="No matching staff."
                      className="h-8 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-[4px]"
                    disabled={assignMutation.isPending || !effectiveAssigneeId}
                    onClick={() => void handleAssign()}
                  >
                    Assign ticket
                  </Button>
                </div>
              ) : null}

              <div className="space-y-2 rounded-[4px] border border-border p-3">
                <Label className="text-xs font-medium text-muted-foreground">Update status</Label>
                <div className="flex flex-wrap gap-2">
                  <Select
                    value={nextStatus}
                    onValueChange={(v) =>
                      setNextStatus(v as "IN_PROGRESS" | "RESOLVED" | "CLOSED")
                    }
                  >
                    <SelectTrigger className="h-8 w-40 rounded-[4px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-[8px]">
                      <SelectItem value="IN_PROGRESS">In progress</SelectItem>
                      <SelectItem value="RESOLVED">Resolved</SelectItem>
                      <SelectItem value="CLOSED">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Resolution or progress note"
                    className="h-8 min-w-[180px] flex-1 rounded-[4px]"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 rounded-[4px]"
                    disabled={statusMutation.isPending || statusNote.trim().length < 2}
                    onClick={() => void handleStatusUpdate()}
                  >
                    Update status
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">Timeline</Label>
                <div className="divide-y divide-border rounded-[4px] border border-border">
                  {complaint.events.map((ev) => (
                    <div key={ev.id} className="px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {ev.actor.name} ({ev.actor.role})
                        </span>
                        <span className="tabular-nums-data text-muted-foreground">
                          {new Date(ev.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-muted-foreground">
                        {ev.toStatus ? `[${ev.toStatus}] ` : ""}
                        {ev.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Textarea
                  placeholder="Add an internal note or update..."
                  rows={2}
                  className="rounded-[4px]"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="self-end rounded-[4px]"
                  disabled={commentMutation.isPending || comment.trim().length < 2}
                  onClick={() => void handleComment()}
                >
                  Add comment
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
