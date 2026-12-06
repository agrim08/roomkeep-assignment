"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock, Wrench } from "lucide-react";
import { EmptyState, ErrorState, StatusBadge, type StatusVariant } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useComplaintsList } from "../hooks/use-complaints";
import type { ComplaintsFilters, ComplaintStatus } from "../types";
import { ComplaintDetailDialog } from "./ComplaintDetailDialog";

const STATUS_META: Record<ComplaintStatus, { label: string; variant: StatusVariant }> = {
  OPEN: { label: "Open", variant: "warning" },
  IN_PROGRESS: { label: "In progress", variant: "info" },
  RESOLVED: { label: "Resolved", variant: "success" },
  CLOSED: { label: "Closed", variant: "neutral" },
  REOPENED: { label: "Reopened", variant: "danger" },
};

export function ComplaintsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filters: ComplaintsFilters = {
    page: Number(searchParams.get("page") || "1"),
    status: (searchParams.get("status") as ComplaintStatus) || undefined,
    q: searchParams.get("q") || undefined,
  };

  const { userRole } = useProperty();
  const canAccessComplaints =
    userRole === "OWNER" || userRole === "ADMIN" || userRole === "MAINTENANCE";

  const { data, isLoading, isError, error, refetch } = useComplaintsList(
    filters,
    canAccessComplaints
  );

  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 450);

  useEffect(() => {
    const currentQ = searchParams.get("q") ?? "";
    const nextQ = debouncedSearch.trim();
    if (currentQ === nextQ) return;
    const next = new URLSearchParams(searchParams.toString());
    if (nextQ) next.set("q", nextQ);
    else next.delete("q");
    next.set("page", "1");
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [debouncedSearch, pathname, searchParams]);

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "ALL") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Complaints"
        description="Assign maintenance tickets, track resolution progress, and preserve the timeline."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          placeholder="Search title, category, or resident"
          className="rounded-[4px] bg-surface sm:max-w-xs"
          disabled={!canAccessComplaints}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Select
          value={filters.status ?? "ALL"}
          disabled={!canAccessComplaints}
          onValueChange={(val) => updateParams({ status: val, page: "1" })}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="IN_PROGRESS">In progress</SelectItem>
            <SelectItem value="RESOLVED">Resolved</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
            <SelectItem value="REOPENED">Reopened</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!canAccessComplaints ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Not allowed"
          description="Only Owner, Admin, and Maintenance roles can view or manage complaints."
        />
      ) : isLoading ? (
        <div className="space-y-3 rounded-[8px] border border-border bg-surface p-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load complaints."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-5 w-5" />}
          title="No complaints found"
          description="Tickets filed by residents in the portal appear here for assignment and tracking."
        />
      ) : (
        <div className="rounded-[8px] border border-border bg-surface">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-surface">
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Resident</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Assigned to</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((c) => {
                  const meta = STATUS_META[c.status];
                  return (
                    <TableRow
                      key={c.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedId(c.id)}
                    >
                      <TableCell className="font-medium text-foreground">{c.title}</TableCell>
                      <TableCell>{c.resident.fullName}</TableCell>
                      <TableCell className="text-muted-foreground">{c.category}</TableCell>
                      <TableCell className="text-xs font-medium">{c.priority}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {c.assignedTo ? c.assignedTo.name : "Unassigned"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge label={meta.label} variant={meta.variant} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums-data">
              Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} tickets)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="rounded-[4px]"
                disabled={data.meta.page <= 1}
                onClick={() => updateParams({ page: String(data.meta.page - 1) })}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="rounded-[4px]"
                disabled={data.meta.page >= data.meta.totalPages}
                onClick={() => updateParams({ page: String(data.meta.page + 1) })}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <ComplaintDetailDialog
        complaintId={selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </div>
  );
}
