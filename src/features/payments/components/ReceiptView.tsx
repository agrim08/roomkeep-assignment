"use client";

import Link from "next/link";
import { Printer } from "lucide-react";
import { ErrorState, Money, StatusBadge } from "@/components/common";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { usePaymentReceipt } from "../hooks/use-payments";

interface ReceiptViewProps {
  paymentId: string;
  isResident?: boolean;
}

export function ReceiptView({ paymentId, isResident = false }: ReceiptViewProps) {
  const {
    data: receipt,
    isLoading,
    isError,
    error,
    refetch,
  } = usePaymentReceipt(paymentId, isResident);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <Skeleton className="h-80 w-full rounded-[8px]" />
      </div>
    );
  }

  if (isError || !receipt) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load receipt."}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-xl items-center justify-between print:hidden">
        <Link
          href={isResident ? "/portal" : "/payments"}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-[4px]")}
        >
          {isResident ? "Back to portal" : "Back to payments"}
        </Link>
        <Button type="button" size="sm" className="rounded-[4px]" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" />
          Print receipt
        </Button>
      </div>

      <article className="mx-auto max-w-xl rounded-[8px] border border-border bg-surface p-6 print:border-0 print:p-4">
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <h1 className="font-heading text-xl font-semibold text-foreground">
              {receipt.property.name}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">{receipt.property.address}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Payment receipt</p>
            <p className="tabular-nums-data font-heading text-sm font-semibold">
              {receipt.receiptNumber}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Received from</p>
            <p className="font-medium text-foreground">{receipt.resident.fullName}</p>
            <p className="tabular-nums-data text-xs text-muted-foreground">
              {receipt.resident.phone}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Date</p>
            <p className="tabular-nums-data font-medium">{formatDateOnly(receipt.receivedOn)}</p>
            <div className="mt-1">
              <StatusBadge
                label={receipt.reversedAt ? "Reversed" : "Paid"}
                variant={receipt.reversedAt ? "danger" : "success"}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-[4px] border border-border bg-background/60 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Amount received</span>
            <Money paise={receipt.amount} className="text-lg font-semibold text-foreground" />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Method: {receipt.method}</span>
            <span>{receipt.reference ? `Ref: ${receipt.reference}` : "No reference"}</span>
          </div>
        </div>

        {receipt.allocations.length > 0 || (receipt.advanceCredit ?? 0) > 0 ? (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Invoice allocations</p>
            <div className="divide-y divide-border rounded-[4px] border border-border">
              {receipt.allocations.map((alloc) => (
                <div
                  key={alloc.invoiceId}
                  className="flex items-center justify-between px-3 py-2 text-sm"
                >
                  <span className="tabular-nums-data">
                    {alloc.invoiceNumber} ({alloc.period})
                  </span>
                  <Money paise={alloc.amount} className="font-medium" />
                </div>
              ))}
              {(receipt.advanceCredit ?? 0) > 0 ? (
                <div className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Advance credit (future invoices)</span>
                  <Money
                    paise={receipt.advanceCredit ?? 0}
                    className="font-medium text-status-success"
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {receipt.reversedAt ? (
          <p className="mt-4 text-xs text-status-danger">
            Reversed: {receipt.reverseReason ?? "No reason provided"}
          </p>
        ) : null}

        <div className="mt-6 border-t border-border pt-3 text-xs text-muted-foreground">
          Recorded by {receipt.recordedBy.name}
        </div>
      </article>
    </div>
  );
}
