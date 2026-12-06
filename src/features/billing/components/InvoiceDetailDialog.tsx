"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog, Money, StatusBadge, type StatusVariant } from "@/components/common";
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
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly } from "@/lib/dates";
import { rupeesToPaise } from "@/lib/money";
import { useAddAdjustment, useInvoiceDetail, useVoidInvoice } from "../hooks/use-billing";
import type { InvoiceStatus } from "../types";

const STATUS_META: Record<InvoiceStatus, { label: string; variant: StatusVariant }> = {
  ISSUED: { label: "Issued", variant: "info" },
  PARTIALLY_PAID: { label: "Partially paid", variant: "warning" },
  PAID: { label: "Paid", variant: "success" },
  VOID: { label: "Void", variant: "neutral" },
};

const adjustFormSchema = z.object({
  description: z.string().trim().min(3, "Description is required."),
  amountRupees: z.coerce
    .number()
    .refine((n) => Number.isFinite(n) && n !== 0, "Enter a non-zero amount."),
});

type AdjustFormValues = z.input<typeof adjustFormSchema>;

interface InvoiceDetailDialogProps {
  invoiceId: string | null;
  onOpenChange: (open: boolean) => void;
  isOwner?: boolean;
}

export function InvoiceDetailDialog({
  invoiceId,
  onOpenChange,
  isOwner = false,
}: InvoiceDetailDialogProps) {
  const { data: invoice, isLoading } = useInvoiceDetail(invoiceId);
  const addAdjustment = useAddAdjustment(invoiceId ?? "");
  const voidInvoice = useVoidInvoice(invoiceId ?? "");

  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdjustFormValues>({
    resolver: zodResolver(adjustFormSchema),
    defaultValues: { description: "", amountRupees: 0 },
  });

  async function onAdjustSubmit(raw: AdjustFormValues) {
    const parsed = adjustFormSchema.parse(raw);
    await addAdjustment.mutateAsync({
      description: parsed.description,
      amount: rupeesToPaise(parsed.amountRupees),
    });
    reset({ description: "", amountRupees: 0 });
  }

  async function onConfirmVoid() {
    if (voidReason.trim().length < 3) return;
    await voidInvoice.mutateAsync({ reason: voidReason.trim() });
    setVoidOpen(false);
    setVoidReason("");
  }

  return (
    <>
      <Dialog open={Boolean(invoiceId)} onOpenChange={onOpenChange}>
        <DialogContent className="rounded-[8px] sm:max-w-xl">
          {isLoading || !invoice ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="font-heading">{invoice.number}</DialogTitle>
                  <StatusBadge
                    label={
                      invoice.isOverdue
                        ? "Overdue"
                        : STATUS_META[invoice.status].label
                    }
                    variant={invoice.isOverdue ? "danger" : STATUS_META[invoice.status].variant}
                  />
                </div>
                <DialogDescription>
                  {invoice.resident.fullName} · Period {invoice.period} · Due{" "}
                  {formatDateOnly(invoice.dueDate)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-[4px] border border-border">
                  <div className="border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
                    Line items
                  </div>
                  <div className="divide-y divide-border">
                    {invoice.lines.map((line) => (
                      <div
                        key={line.id}
                        className="flex items-center justify-between gap-4 px-3 py-2 text-sm"
                      >
                        <div>
                          <span className="font-medium text-foreground">{line.description}</span>
                          {line.kind === "ADJUSTMENT" ? (
                            <span className="ml-2 text-xs text-brass">(Adjustment)</span>
                          ) : null}
                        </div>
                        <Money paise={line.amount} className="shrink-0 font-medium" />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-border bg-muted/30 px-3 py-2 text-sm font-semibold">
                    <span>Total / Balance due</span>
                    <span>
                      <Money paise={invoice.totalAmount} /> /{" "}
                      <Money paise={invoice.balanceDue} className="text-status-danger" />
                    </span>
                  </div>
                </div>

                {invoice.allocations.length > 0 ? (
                  <div className="rounded-[4px] border border-border">
                    <div className="border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
                      Allocated payments
                    </div>
                    <div className="divide-y divide-border">
                      {invoice.allocations.map((alloc) => (
                        <div
                          key={alloc.id}
                          className="flex items-center justify-between gap-4 px-3 py-2 text-sm"
                        >
                          <div>
                            <Link
                              href={`/receipts/${alloc.paymentId}`}
                              className="font-medium text-foreground underline underline-offset-4"
                            >
                              {alloc.receiptNumber}
                            </Link>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {alloc.method} · {formatDateOnly(alloc.receivedOn)}
                              {alloc.reversedAt ? " (Reversed)" : ""}
                            </span>
                          </div>
                          <Money paise={alloc.amount} />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {isOwner && !invoice.voidedAt ? (
                  <div className="space-y-3 border-t border-border pt-3">
                    <form onSubmit={handleSubmit(onAdjustSubmit)} className="flex flex-wrap gap-2">
                      <div className="min-w-[180px] flex-1 space-y-1">
                        <Label htmlFor="adj-desc" className="text-xs">
                          Adjustment description
                        </Label>
                        <Input
                          id="adj-desc"
                          placeholder="Mid-month exit credit"
                          className="h-8 rounded-[4px]"
                          {...register("description")}
                        />
                        {errors.description ? (
                          <p className="text-xs text-status-danger">{errors.description.message}</p>
                        ) : null}
                      </div>
                      <div className="w-32 space-y-1">
                        <Label htmlFor="adj-amt" className="text-xs">
                          Amount (INR)
                        </Label>
                        <Input
                          id="adj-amt"
                          type="number"
                          step="0.01"
                          className="tabular-nums-data h-8 rounded-[4px]"
                          {...register("amountRupees")}
                        />
                        {errors.amountRupees ? (
                          <p className="text-xs text-status-danger">
                            {errors.amountRupees.message}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-[4px]"
                          disabled={addAdjustment.isPending}
                        >
                          Add adjustment
                        </Button>
                      </div>
                    </form>

                    {invoice.paidAmount === 0 ? (
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          className="rounded-[4px]"
                          onClick={() => setVoidOpen(true)}
                        >
                          Void invoice
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {invoice.voidedAt ? (
                  <p className="text-xs text-status-danger">
                    Voided: {invoice.voidReason ?? "No reason provided"}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Void invoice"
        description="Voiding marks this invoice as cancelled and removes it from dues."
        confirmLabel="Void invoice"
        variant="destructive"
        isPending={voidInvoice.isPending}
        confirmDisabled={voidReason.trim().length < 3}
        onConfirm={onConfirmVoid}
      >
        <div className="space-y-1.5">
          <Label htmlFor="void-reason">Reason</Label>
          <Input
            id="void-reason"
            placeholder="Duplicate invoice / resident did not move in"
            className="rounded-[4px]"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </>
  );
}
