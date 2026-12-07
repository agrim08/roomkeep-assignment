"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Eye, History, Lock } from "lucide-react";
import { EmptyState, ErrorState, StatusBadge } from "@/components/common";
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
import { useAuditLogsList } from "../hooks/use-audit-logs";
import type { AuditLogFilters, AuditLogItem } from "../types";
import { AuditLogDetailDialog } from "./AuditLogDetailDialog";

const COMMON_ACTIONS = [
  "STAFF_INVITE",
  "STAFF_UPDATE",
  "STAFF_REVOKE",
  "STAFF_REACTIVATE",
  "BILLING_RUN",
  "INVOICE_ADJUST",
  "INVOICE_VOID",
  "PAYMENT_RECORD",
  "PAYMENT_REVERSE",
  "STAY_CHECK_IN",
  "STAY_TRANSFER",
  "STAY_NOTICE",
  "SETTLEMENT_DRAFT",
  "SETTLEMENT_FINALIZE",
  "EXPENSE_CREATED",
  "EXPENSE_DELETED",
  "ANNOUNCEMENT_CREATED",
  "ANNOUNCEMENT_DELETED",
  "PROPERTY_CREATE",
  "PROPERTY_UPDATE",
  "PROPERTY_ARCHIVE",
] as const;

const istTimestampFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

function actionVariant(action: string): "success" | "danger" | "warning" | "info" | "neutral" {
  if (
    action.includes("VOID") ||
    action.includes("REVERSE") ||
    action.includes("REVOKE") ||
    action.includes("DELETE")
  ) {
    return "danger";
  }
  if (action.includes("FINALIZE") || action.includes("PAYMENT") || action.includes("REACTIVATE")) {
    return "success";
  }
  if (action.includes("ADJUST") || action.includes("DRAFT")) {
    return "warning";
  }
  if (action.includes("STAFF") || action.includes("BILLING")) {
    return "info";
  }
  return "neutral";
}

export function AuditLogView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { userRole, properties } = useProperty();
  const isOwner = userRole === "OWNER";

  const [selectedEntry, setSelectedEntry] = useState<AuditLogItem | null>(null);

  const filters: AuditLogFilters = {
    page: Number(searchParams.get("page") || "1"),
    action: searchParams.get("action") || undefined,
    propertyId: searchParams.get("propertyId") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    q: searchParams.get("q") || undefined,
  };

  const { data, isLoading, isError, error, refetch } = useAuditLogsList(filters, isOwner);

  const [searchInput, setSearchInput] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 400);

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
        title="Audit log"
        description="Immutable ledger of billing, payment, staff, settlement, and property actions."
      />

      {!isOwner ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Owner access required"
          description="Only the organization Owner can view the audit trail."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-border bg-surface p-3">
            <Input
              placeholder="Search actor, entity ID, reason..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-60 rounded-[4px]"
            />

            <Select
              value={filters.action ?? "ALL"}
              onValueChange={(v) => updateParams({ action: v, page: "1" })}
            >
              <SelectTrigger className="w-48 rounded-[4px]">
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All actions</SelectItem>
                {COMMON_ACTIONS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.propertyId ?? "ALL"}
              onValueChange={(v) => updateParams({ propertyId: v, page: "1" })}
            >
              <SelectTrigger className="w-48 rounded-[4px]">
                <SelectValue placeholder="All properties" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All properties</SelectItem>
                {properties.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              aria-label="From date"
              value={filters.from ?? ""}
              onChange={(e) => updateParams({ from: e.target.value || null, page: "1" })}
              className="w-40 rounded-[4px]"
            />

            <Input
              type="date"
              aria-label="To date"
              value={filters.to ?? ""}
              onChange={(e) => updateParams({ to: e.target.value || null, page: "1" })}
              className="w-40 rounded-[4px]"
            />
          </div>

          {isLoading ? (
            <div className="space-y-3 rounded-[8px] border border-border bg-surface p-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : "Could not load audit log."}
              onRetry={() => void refetch()}
            />
          ) : !data || data.data.length === 0 ? (
            <EmptyState
              icon={<History className="h-5 w-5" />}
              title="No audit events match filters"
              description="Try clearing filters or perform an action to generate audit entries."
            />
          ) : (
            <div className="rounded-[8px] border border-border bg-surface">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-surface">
                    <TableRow>
                      <TableHead>Time (IST)</TableHead>
                      <TableHead>Actor</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead className="text-right">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.data.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="whitespace-nowrap tabular-nums-data text-xs text-muted-foreground">
                          {istTimestampFormatter.format(new Date(entry.createdAt))}
                        </TableCell>
                        <TableCell>
                          <p className="text-sm font-medium text-foreground">{entry.actor.name}</p>
                          <p className="text-xs text-muted-foreground">{entry.actor.role}</p>
                        </TableCell>
                        <TableCell>
                          <StatusBadge label={entry.action} variant={actionVariant(entry.action)} />
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium text-foreground">{entry.entityType}</span>
                          <p className="font-mono text-muted-foreground">{entry.entityId}</p>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {entry.property ? entry.property.code : "Org-wide"}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                          {entry.reason ?? "None"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="rounded-[4px]"
                            onClick={() => setSelectedEntry(entry)}
                          >
                            <Eye className="mr-1 h-3 w-3" />
                            Inspect
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
                <span>
                  Showing {data.data.length} of {data.meta.total} events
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
                    disabled={data.meta.page * data.meta.pageSize >= data.meta.total}
                    onClick={() => updateParams({ page: String(data.meta.page + 1) })}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <AuditLogDetailDialog
        entry={selectedEntry}
        onOpenChange={(open) => !open && setSelectedEntry(null)}
      />
    </div>
  );
}
