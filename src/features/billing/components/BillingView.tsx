"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download, FileText, Lock, Play } from "lucide-react";
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Money,
  StatusBadge,
  type StatusVariant,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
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
import { formatDateOnly, todayIST } from "@/lib/dates";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useInvoicesList, useRunBilling } from "../hooks/use-billing";
import { useProperty } from "@/components/providers/AppProviders";
import type { InvoicesFilters, InvoiceStatus } from "../types";
import { InvoiceDetailDialog } from "./InvoiceDetailDialog";

const STATUS_META: Record<InvoiceStatus, { label: string; variant: StatusVariant }> = {
  ISSUED: { label: "Issued", variant: "info" },
  PARTIALLY_PAID: { label: "Partially paid", variant: "warning" },
  PAID: { label: "Paid", variant: "success" },
  VOID: { label: "Void", variant: "neutral" },
};

export function BillingView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const defaultPeriod = todayIST().slice(0, 7);
  const [runPeriod, setRunPeriod] = useState(defaultPeriod);
  const [confirmRunOpen, setConfirmRunOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  const filters: InvoicesFilters = {
    page: Number(searchParams.get("page") || "1"),
    period: searchParams.get("period") || undefined,
    status: (searchParams.get("status") as InvoicesFilters["status"]) || undefined,
    q: searchParams.get("q") || undefined,
  };

  const { userRole } = useProperty();
  const canAccessBilling =
    userRole === "OWNER" || userRole === "ADMIN" || userRole === "ACCOUNTANT";
  const { data, isLoading, isError, error, refetch } = useInvoicesList(
    filters,
    canAccessBilling
  );
  const runBilling = useRunBilling();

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

  async function handleConfirmRun() {
    await runBilling.mutateAsync(runPeriod);
    setConfirmRunOpen(false);
  }

  function handleExportCsv() {
    if (!data || data.data.length === 0) return;
    downloadCsv(
      "invoices.csv",
      ["Invoice #", "Resident", "Period", "Due date", "Total (INR)", "Balance due (INR)", "Status"],
      data.data.map((inv) => [
        inv.number,
        inv.resident.fullName,
        inv.period,
        formatDateOnly(inv.dueDate),
        (inv.totalAmount / 100).toFixed(2),
        (inv.balanceDue / 100).toFixed(2),
        inv.isOverdue ? "OVERDUE" : inv.status,
      ])
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing"
        description="Generate prorated monthly invoices and track open balances."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              disabled={!canAccessBilling || !data || data.data.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Export CSV
            </Button>
            <Input
              type="month"
              value={runPeriod}
              disabled={!canAccessBilling}
              onChange={(e) => setRunPeriod(e.target.value)}
              aria-label="Billing period"
              className="tabular-nums-data h-9 w-40 rounded-[4px] bg-surface"
            />
            <Button
              type="button"
              className="rounded-[4px]"
              disabled={!canAccessBilling || !runPeriod || runBilling.isPending}
              onClick={() => setConfirmRunOpen(true)}
            >
              <Play className="mr-1.5 h-4 w-4" />
              Run billing
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          placeholder="Search invoice # or resident"
          className="rounded-[4px] bg-surface sm:max-w-xs"
          disabled={!canAccessBilling}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Input
          type="month"
          aria-label="Filter by period"
          className="tabular-nums-data w-full rounded-[4px] bg-surface sm:w-44"
          disabled={!canAccessBilling}
          value={filters.period ?? ""}
          onChange={(e) => updateParams({ period: e.target.value || null, page: "1" })}
        />

        <Select
          value={filters.status ?? "ALL"}
          disabled={!canAccessBilling}
          onValueChange={(val) => updateParams({ status: val, page: "1" })}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="ISSUED">Issued</SelectItem>
            <SelectItem value="PARTIALLY_PAID">Partially paid</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="OVERDUE">Overdue</SelectItem>
            <SelectItem value="VOID">Void</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!canAccessBilling ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Not allowed"
          description="Only Owner, Admin, and Accountant roles can view or run billing."
        />
      ) : isLoading ? (
        <div className="space-y-3 rounded-[8px] border border-border bg-surface p-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load invoices."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No invoices found"
          description="Run monthly billing for the selected period to generate prorated rent invoices."
          action={
            <Button
              type="button"
              className="rounded-[4px]"
              onClick={() => setConfirmRunOpen(true)}
            >
              Run billing for {runPeriod}
            </Button>
          }
        />
      ) : (
        <div className="rounded-[8px] border border-border bg-surface">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-surface">
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Resident</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Balance due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((inv) => {
                  const meta = inv.isOverdue
                    ? { label: "Overdue", variant: "danger" as const }
                    : STATUS_META[inv.status];
                  return (
                    <TableRow
                      key={inv.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedInvoiceId(inv.id)}
                    >
                      <TableCell className="tabular-nums-data font-medium">{inv.number}</TableCell>
                      <TableCell>{inv.resident.fullName}</TableCell>
                      <TableCell className="tabular-nums-data text-muted-foreground">
                        {inv.period}
                      </TableCell>
                      <TableCell className="tabular-nums-data text-muted-foreground">
                        {formatDateOnly(inv.dueDate)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Money paise={inv.totalAmount} />
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        <Money paise={inv.balanceDue} />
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
              Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} invoices)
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

      <ConfirmDialog
        open={confirmRunOpen}
        onOpenChange={setConfirmRunOpen}
        title={`Run billing for ${runPeriod}`}
        description={`This will generate prorated rent invoices for all active/overlapping stays in ${runPeriod}. Residents who already have an invoice for ${runPeriod} will be skipped.`}
        confirmLabel="Run billing"
        isPending={runBilling.isPending}
        onConfirm={handleConfirmRun}
      />

      <InvoiceDetailDialog
        invoiceId={selectedInvoiceId}
        onOpenChange={(open) => {
          if (!open) setSelectedInvoiceId(null);
        }}
        isOwner={userRole === "OWNER"}
      />
    </div>
  );
}
