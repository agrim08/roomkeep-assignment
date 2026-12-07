"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download, Lock, Plus, Upload, Users } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Money,
  StatusBadge,
  type StatusVariant,
} from "@/components/common";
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
import { downloadCsv } from "@/lib/csv";
import { formatDateOnly } from "@/lib/dates";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useResidentsList } from "../hooks/use-residents";
import type { ResidentsFilters, ResidentStatus } from "../types";
import { ImportResidentsDialog } from "./ImportResidentsDialog";
import { ResidentDialog } from "./ResidentDialog";

const STATUS_VARIANTS: Record<ResidentStatus, { label: string; variant: StatusVariant }> = {
  ACTIVE: { label: "Active", variant: "success" },
  PENDING: { label: "Pending", variant: "warning" },
  FORMER: { label: "Former", variant: "neutral" },
};

export function ResidentsList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const filters: ResidentsFilters = {
    page: Number(searchParams.get("page") || "1"),
    q: searchParams.get("q") || undefined,
    status: (searchParams.get("status") as ResidentStatus) || undefined,
  };

  const { userRole } = useProperty();
  const canAccessResidents = userRole === "OWNER" || userRole === "ADMIN";

  const { data, isLoading, isError, error, refetch } = useResidentsList(
    filters,
    canAccessResidents
  );

  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 450);

  useEffect(() => {
    const currentQ = searchParams.get("q") ?? "";
    const nextQ = debouncedSearch.trim();
    if (currentQ === nextQ) return;
    const next = new URLSearchParams(searchParams.toString());
    if (nextQ) {
      next.set("q", nextQ);
    } else {
      next.delete("q");
    }
    next.set("page", "1");
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [debouncedSearch, pathname, searchParams]);

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "ALL") {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleExportCsv() {
    if (!data || data.data.length === 0) return;
    downloadCsv(
      "residents.csv",
      ["Full name", "Phone", "Email", "Status", "ID", "Bed", "Monthly rent (INR)", "Check-in"],
      data.data.map((r) => [
        r.fullName,
        r.phone,
        r.email ?? "",
        r.status,
        `${r.idType} ****${r.idLast4}`,
        r.activeStay?.bedLabel ?? "",
        r.activeStay ? (r.activeStay.monthlyRent / 100).toFixed(2) : "",
        r.activeStay ? formatDateOnly(r.activeStay.startDate) : "",
      ])
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Residents"
        description="Manage resident profiles, active stays, check-ins, and bed transfers."
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              disabled={!canAccessResidents}
              onClick={() => setImportOpen(true)}
            >
              <Upload className="mr-1.5 h-4 w-4" />
              Import CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              disabled={!canAccessResidents || !data || data.data.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              type="button"
              className="rounded-[4px]"
              disabled={!canAccessResidents}
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add resident
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          placeholder="Search by name or phone"
          className="rounded-[4px] bg-surface sm:max-w-xs"
          disabled={!canAccessResidents}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Select
          value={filters.status ?? "ALL"}
          disabled={!canAccessResidents}
          onValueChange={(val) => updateParams({ status: val, page: "1" })}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="FORMER">Former</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!canAccessResidents ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Not allowed"
          description="Only Owner and Admin roles can view or manage residents."
        />
      ) : isLoading ? (
        <div className="rounded-[8px] border border-border bg-surface p-4 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load residents."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No residents found"
          description="Add a resident profile to start assigning beds and recording payments."
          action={
            <Button type="button" className="rounded-[4px]" onClick={() => setDialogOpen(true)}>
              Add resident
            </Button>
          }
        />
      ) : (
        <div className="rounded-[8px] border border-border bg-surface">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-surface">
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Bed</TableHead>
                  <TableHead className="text-right">Monthly rent</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((resident) => {
                  const statusMeta = STATUS_VARIANTS[resident.status];
                  return (
                    <TableRow
                      key={resident.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => router.push(`/residents/${resident.id}`)}
                    >
                      <TableCell className="font-medium text-foreground">
                        {resident.fullName}
                      </TableCell>
                      <TableCell className="tabular-nums-data text-muted-foreground">
                        {resident.phone}
                      </TableCell>
                      <TableCell className="font-medium">
                        {resident.activeStay ? resident.activeStay.bedLabel : "Unassigned"}
                      </TableCell>
                      <TableCell className="text-right">
                        {resident.activeStay ? (
                          <Money paise={resident.activeStay.monthlyRent} />
                        ) : (
                          "N/A"
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge label={statusMeta.label} variant={statusMeta.variant} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums-data">
              Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} residents)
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

      <ResidentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <ImportResidentsDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}
