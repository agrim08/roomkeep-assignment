"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ConfirmDialog, ErrorState, Money } from "@/components/common";
import { useProperty } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { todayIST } from "@/lib/dates";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import {
  useFinalizeSettlement,
  useSaveSettlementDraft,
  useSettlement,
} from "../hooks/use-residents";

interface DeductionDraftRow {
  label: string;
  amountRupees: string;
  reason: string;
}

interface SettlementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stayId: string;
}

export function SettlementDialog({ open, onOpenChange, stayId }: SettlementDialogProps) {
  const { userRole } = useProperty();
  const canFinalize = userRole === "OWNER" || userRole === "ACCOUNTANT";

  const { data, isLoading, isError, error, refetch } = useSettlement(stayId, open);
  const saveDraft = useSaveSettlementDraft(stayId);
  const finalize = useFinalizeSettlement(stayId);

  const [draftLines, setDraftLines] = useState<DeductionDraftRow[] | null>(null);
  const [draftAdjustDues, setDraftAdjustDues] = useState<boolean | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [endDate, setEndDate] = useState(() => todayIST());
  const [refundMethod, setRefundMethod] = useState<"CASH" | "UPI" | "BANK_TRANSFER">(
    "BANK_TRANSFER"
  );

  const lines: DeductionDraftRow[] =
    draftLines ??
    data?.settlement?.lines.map((l) => ({
      label: l.label,
      amountRupees: String(paiseToRupees(l.amount)),
      reason: l.reason,
    })) ??
    [];

  const adjustDues = draftAdjustDues ?? (data?.settlement?.duesAdjusted ?? 0) > 0;

  function updateLines(updater: (prev: DeductionDraftRow[]) => DeductionDraftRow[]) {
    setDraftLines(updater(lines));
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDraftLines(null);
      setDraftAdjustDues(null);
    }
    onOpenChange(nextOpen);
  }

  const totalDeductionsPaise = lines.reduce((sum, row) => {
    const val = Number(row.amountRupees);
    return Number.isFinite(val) && val > 0 ? sum + rupeesToPaise(val) : sum;
  }, 0);

  const depositHeld = data?.depositHeld ?? 0;
  const outstandingDues = data?.outstandingDues ?? 0;
  const maxAdjustable = Math.max(0, depositHeld - totalDeductionsPaise);
  const duesAdjustedPaise = adjustDues ? Math.min(outstandingDues, maxAdjustable) : 0;
  const refundablePaise = depositHeld - totalDeductionsPaise - duesAdjustedPaise;
  const remainingUnpaidDues = outstandingDues - duesAdjustedPaise;

  const hasDraftChanges = draftLines !== null || draftAdjustDues !== null;

  function buildDraftPayload() {
    const payloadLines = lines
      .filter((l) => l.label.trim() && l.reason.trim() && Number(l.amountRupees) > 0)
      .map((l) => ({
        label: l.label.trim(),
        amount: rupeesToPaise(Number(l.amountRupees)),
        reason: l.reason.trim(),
      }));

    return {
      lines: payloadLines,
      adjustDuesAgainstDeposit: adjustDues,
    };
  }

  async function handleSaveDraft() {
    try {
      await saveDraft.mutateAsync(buildDraftPayload());
    } catch {
      // Handled by toast
    }
  }

  async function handleConfirmFinalize() {
    try {
      if (hasDraftChanges) {
        await saveDraft.mutateAsync(buildDraftPayload());
      }
      await finalize.mutateAsync({
        endDate,
        refundMethod,
      });
      setConfirmOpen(false);
      handleDialogOpenChange(false);
    } catch {
      // Handled by toast
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="rounded-[8px] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading">Checkout and settlement</DialogTitle>
            <DialogDescription>
              Prepare deductions, optionally adjust open dues against the deposit, and finalize
              checkout.
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-20 w-full rounded-[4px]" />
              <Skeleton className="h-28 w-full rounded-[4px]" />
            </div>
          ) : isError || !data ? (
            <ErrorState
              message={error instanceof Error ? error.message : "Could not load settlement."}
              onRetry={() => void refetch()}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-[4px] border border-border bg-background/60 p-3 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Deposit held</p>
                  <Money paise={depositHeld} className="font-semibold" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Outstanding dues</p>
                  <Money
                    paise={outstandingDues}
                    className={
                      outstandingDues > 0 ? "font-semibold text-status-danger" : "font-semibold"
                    }
                  />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Deductions</p>
                  <Money paise={totalDeductionsPaise} className="font-semibold" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Refundable</p>
                  <Money
                    paise={refundablePaise}
                    className={
                      refundablePaise < 0
                        ? "font-semibold text-status-danger"
                        : "font-semibold text-status-success"
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Itemised deductions
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="rounded-[4px]"
                    onClick={() =>
                      updateLines((prev) => [...prev, { label: "", amountRupees: "", reason: "" }])
                    }
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add deduction
                  </Button>
                </div>

                {lines.length === 0 ? (
                  <p className="rounded-[4px] border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                    No deductions added. Full deposit is refundable if no dues remain.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {lines.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <Input
                          placeholder="Label (e.g. Painting)"
                          className="col-span-4 h-8 rounded-[4px] text-xs"
                          value={row.label}
                          onChange={(e) =>
                            updateLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              )
                            )
                          }
                        />
                        <Input
                          type="number"
                          min="1"
                          placeholder="INR"
                          className="tabular-nums-data col-span-3 h-8 rounded-[4px] text-xs"
                          value={row.amountRupees}
                          onChange={(e) =>
                            updateLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, amountRupees: e.target.value } : item
                              )
                            )
                          }
                        />
                        <Input
                          placeholder="Reason"
                          className="col-span-4 h-8 rounded-[4px] text-xs"
                          value={row.reason}
                          onChange={(e) =>
                            updateLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, reason: e.target.value } : item
                              )
                            )
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="col-span-1 h-8 w-8 rounded-[4px] text-muted-foreground hover:text-status-danger"
                          aria-label="Remove deduction"
                          onClick={() => updateLines((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {outstandingDues > 0 ? (
                <label className="flex items-center gap-2 rounded-[4px] border border-border bg-surface px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={adjustDues}
                    onChange={(e) => setDraftAdjustDues(e.target.checked)}
                    className="h-4 w-4 rounded-[4px]"
                  />
                  <span>
                    Adjust outstanding dues (<Money paise={duesAdjustedPaise} />) against deposit
                  </span>
                </label>
              ) : null}

              {refundablePaise < 0 ? (
                <p className="text-xs text-status-danger">
                  Deductions exceed deposit held. Reduce deductions to continue.
                </p>
              ) : remainingUnpaidDues > 0 ? (
                <p className="text-xs text-status-warning">
                  Remaining unpaid dues ({formatINR(remainingUnpaidDues)}) must be paid or adjusted
                  before finalizing.
                </p>
              ) : null}

              <DialogFooter className="flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[4px]"
                  onClick={() => handleDialogOpenChange(false)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[4px]"
                  disabled={saveDraft.isPending || refundablePaise < 0}
                  onClick={() => void handleSaveDraft()}
                >
                  {saveDraft.isPending ? "Saving..." : "Save draft"}
                </Button>
                {canFinalize ? (
                  <Button
                    type="button"
                    className="rounded-[4px]"
                    disabled={
                      refundablePaise < 0 ||
                      remainingUnpaidDues > 0 ||
                      data.settlement?.status === "FINALIZED"
                    }
                    onClick={() => setConfirmOpen(true)}
                  >
                    Finalize settlement
                  </Button>
                ) : null}
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Finalize settlement"
        description={`This will end ${data?.resident.fullName ?? "the resident"}'s stay, release bed ${data?.bedLabel ?? ""}, mark them Former, and record a refund of ${formatINR(Math.max(0, refundablePaise))}.`}
        confirmLabel="Finalize settlement"
        isPending={saveDraft.isPending || finalize.isPending}
        onConfirm={handleConfirmFinalize}
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="settle-end">Checkout date</Label>
            <Input
              id="settle-end"
              type="date"
              className="tabular-nums-data rounded-[4px]"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Refund method</Label>
            <Select
              value={refundMethod}
              onValueChange={(v) => setRefundMethod(v as "CASH" | "UPI" | "BANK_TRANSFER")}
            >
              <SelectTrigger className="w-full rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[8px]">
                <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="CASH">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </ConfirmDialog>
    </>
  );
}
