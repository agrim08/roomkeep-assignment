"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import { ErrorState, Money, StatusBadge } from "@/components/common";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RecordPaymentDialog, useResidentLedger } from "@/features/payments";
import { formatDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface ResidentLedgerSectionProps {
  residentId: string;
}

export function ResidentLedgerSection({ residentId }: ResidentLedgerSectionProps) {
  const { data: ledger, isLoading, isError, error, refetch } = useResidentLedger(residentId);
  const [payOpen, setPayOpen] = useState(false);

  if (isLoading) {
    return <Skeleton className="h-48 w-full rounded-[8px]" />;
  }

  if (isError || !ledger) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : "Could not load resident ledger."}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <section className="rounded-[8px] border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">
            Ledger and invoices
          </h2>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span>
              Billed:{" "}
              <Money paise={ledger.summary.totalBilled} className="font-medium text-foreground" />
            </span>
            <span>
              Paid:{" "}
              <Money paise={ledger.summary.totalPaid} className="font-medium text-status-success" />
            </span>
            <span>
              Balance due:{" "}
              <Money
                paise={ledger.summary.balanceDue}
                className={cn(
                  "font-semibold",
                  ledger.summary.balanceDue > 0 ? "text-status-danger" : "text-foreground"
                )}
              />
            </span>
            <span>
              Deposit held:{" "}
              <Money paise={ledger.summary.depositHeld} className="font-medium text-foreground" />
            </span>
            {ledger.summary.creditBalance > 0 ? (
              <span>
                Advance credit:{" "}
                <Money
                  paise={ledger.summary.creditBalance}
                  className="font-semibold text-status-success"
                />
              </span>
            ) : null}
          </div>
        </div>

        <Button type="button" size="sm" className="rounded-[4px]" onClick={() => setPayOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Record payment
        </Button>
      </div>

      {ledger.invoices.length === 0 ? (
        <p className="px-4 py-5 text-sm text-muted-foreground">No invoices issued yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="tabular-nums-data font-medium">{inv.number}</TableCell>
                  <TableCell className="tabular-nums-data">{inv.period}</TableCell>
                  <TableCell className="tabular-nums-data text-muted-foreground">
                    {formatDateOnly(inv.dueDate)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Money paise={inv.totalAmount} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Money paise={inv.paidAmount} />
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    <Money paise={inv.balanceDue} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      label={inv.isOverdue ? "Overdue" : inv.status.replace("_", " ")}
                      variant={
                        inv.status === "PAID"
                          ? "success"
                          : inv.isOverdue
                            ? "danger"
                            : inv.status === "VOID"
                              ? "neutral"
                              : "warning"
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {ledger.payments.length > 0 ? (
        <div className="border-t border-border px-4 py-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Recent payments</p>
          <div className="space-y-1.5">
            {ledger.payments.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="tabular-nums-data font-medium">{p.receiptNumber}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateOnly(p.receivedOn)} · {p.method}
                    {p.reversedAt ? " (Reversed)" : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Money paise={p.amount} className="font-medium" />
                  <Link
                    href={`/receipts/${p.id}`}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "xs" }),
                      "rounded-[4px]"
                    )}
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <RecordPaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        defaultResidentId={residentId}
      />
    </section>
  );
}
