"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Download, Lock, Plus, Printer, RotateCcw } from "lucide-react";
import { ConfirmDialog, EmptyState, ErrorState, Money, StatusBadge } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { formatINR } from "@/lib/money";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import { usePaymentsList, useReversePayment } from "../hooks/use-payments";
import { useProperty } from "@/components/providers/AppProviders";
import type { PaymentListItem, PaymentMethod, PaymentsFilters } from "../types";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

export function PaymentsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [recordOpen, setRecordOpen] = useState(false);
  const [reversing, setReversing] = useState<PaymentListItem | null>(null);
  const [reverseReason, setReverseReason] = useState("");

  const filters: PaymentsFilters = {
    page: Number(searchParams.get("page") || "1"),
    method: (searchParams.get("method") as PaymentMethod) || undefined,
    q: searchParams.get("q") || undefined,
  };

  const { userRole } = useProperty();
  const canAccessPayments =
    userRole === "OWNER" || userRole === "ADMIN" || userRole === "ACCOUNTANT";
  const { data, isLoading, isError, error, refetch } = usePaymentsList(
    filters,
    canAccessPayments
  );
  const reversePayment = useReversePayment();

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

  async function handleConfirmReverse() {
    if (!reversing || reverseReason.trim().length < 3) return;
    await reversePayment.mutateAsync({
      paymentId: reversing.id,
      input: { reason: reverseReason.trim() },
    });
    setReversing(null);
    setReverseReason("");
  }

  function handleExportCsv() {
    if (!data || data.data.length === 0) return;
    downloadCsv(
      "payments.csv",
      ["Receipt #", "Date", "Resident", "Method", "Reference", "Amount (INR)", "Status"],
      data.data.map((p) => [
        p.receiptNumber,
        formatDateOnly(p.receivedOn),
        p.resident.fullName,
        p.method,
        p.reference ?? "",
        (p.amount / 100).toFixed(2),
        p.reversedAt ? "Reversed" : "Recorded",
      ])
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        description="Record offline collections, view receipts, and manage reversals."
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              disabled={!canAccessPayments || !data || data.data.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              type="button"
              className="rounded-[4px]"
              disabled={!canAccessPayments}
              onClick={() => setRecordOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Record payment
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          placeholder="Search receipt #, ref, or resident"
          className="rounded-[4px] bg-surface sm:max-w-xs"
          disabled={!canAccessPayments}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Select
          value={filters.method ?? "ALL"}
          disabled={!canAccessPayments}
          onValueChange={(val) => updateParams({ method: val, page: "1" })}
        >
          <SelectTrigger className="w-full rounded-[4px] bg-surface sm:w-48">
            <SelectValue placeholder="Method" />
          </SelectTrigger>
          <SelectContent className="rounded-[8px]">
            <SelectItem value="ALL">All methods</SelectItem>
            <SelectItem value="UPI">UPI</SelectItem>
            <SelectItem value="CASH">Cash</SelectItem>
            <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
            <SelectItem value="DEPOSIT_ADJUSTMENT">Deposit adjustment</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!canAccessPayments ? (
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Not allowed"
          description="Only Owner, Admin, and Accountant roles can view or record payments."
        />
      ) : isLoading ? (
        <div className="space-y-3 rounded-[8px] border border-border bg-surface p-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load payments."}
          onRetry={() => void refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-5 w-5" />}
          title="No payments found"
          description="Record a cash, UPI, or bank transfer payment against open invoices."
          action={
            <Button type="button" className="rounded-[4px]" onClick={() => setRecordOpen(true)}>
              Record payment
            </Button>
          }
        />
      ) : (
        <div className="rounded-[8px] border border-border bg-surface">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-surface">
                <TableRow>
                  <TableHead>Receipt #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Resident</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="tabular-nums-data font-medium">
                      {p.receiptNumber}
                    </TableCell>
                    <TableCell className="tabular-nums-data text-muted-foreground">
                      {formatDateOnly(p.receivedOn)}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/residents/${p.resident.id}`}
                        className="font-medium hover:underline"
                      >
                        {p.resident.fullName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.method}
                      {p.reference ? ` (${p.reference})` : ""}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <Money paise={p.amount} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={p.reversedAt ? "Reversed" : "Recorded"}
                        variant={p.reversedAt ? "danger" : "success"}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/receipts/${p.id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "xs" }),
                            "rounded-[4px]"
                          )}
                        >
                          <Printer className="mr-1 h-3 w-3" />
                          Receipt
                        </Link>
                        {userRole === "OWNER" &&
                        !p.reversedAt &&
                        p.method !== "DEPOSIT_ADJUSTMENT" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="rounded-[4px] text-status-danger hover:text-status-danger"
                            onClick={() => setReversing(p)}
                          >
                            <RotateCcw className="mr-1 h-3 w-3" />
                            Reverse
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums-data">
              Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} payments)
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

      <RecordPaymentDialog open={recordOpen} onOpenChange={setRecordOpen} />

      <ConfirmDialog
        open={Boolean(reversing)}
        onOpenChange={(open) => {
          if (!open) {
            setReversing(null);
            setReverseReason("");
          }
        }}
        title="Reverse payment"
        description={
          reversing
            ? `Reversing ${reversing.receiptNumber} (${formatINR(reversing.amount)}) will restore the dues on the allocated invoices.`
            : ""
        }
        confirmLabel="Reverse payment"
        variant="destructive"
        isPending={reversePayment.isPending}
        confirmDisabled={reverseReason.trim().length < 3}
        onConfirm={handleConfirmReverse}
      >
        <div className="space-y-1.5">
          <Label htmlFor="rev-reason">Reversal reason</Label>
          <Input
            id="rev-reason"
            placeholder="Cheque bounced / wrong resident"
            className="rounded-[4px]"
            value={reverseReason}
            onChange={(e) => setReverseReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
