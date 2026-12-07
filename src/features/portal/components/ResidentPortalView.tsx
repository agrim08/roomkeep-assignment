"use client";

import { useState } from "react";
import Link from "next/link";
import { Megaphone, Plus, Printer, RotateCcw } from "lucide-react";
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Money,
  StatusBadge,
  type StatusVariant,
} from "@/components/common";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  useMyAnnouncements,
  useMyComplaints,
  useMyLedger,
  useMyStay,
  useReopenMyComplaint,
} from "../hooks/use-portal";
import { FileComplaintDialog } from "./FileComplaintDialog";

const COMPLAINT_META: Record<string, { label: string; variant: StatusVariant }> = {
  OPEN: { label: "Open", variant: "warning" },
  IN_PROGRESS: { label: "In progress", variant: "info" },
  RESOLVED: { label: "Resolved", variant: "success" },
  CLOSED: { label: "Closed", variant: "neutral" },
  REOPENED: { label: "Reopened", variant: "danger" },
};

export function ResidentPortalView() {
  const stayQuery = useMyStay();
  const ledgerQuery = useMyLedger();
  const complaintsQuery = useMyComplaints();
  const announcementsQuery = useMyAnnouncements();
  const reopenComplaint = useReopenMyComplaint();

  const [fileOpen, setFileOpen] = useState(false);
  const [reopeningId, setReopeningId] = useState<string | null>(null);
  const [reopenNote, setReopenNote] = useState("");

  async function handleConfirmReopen() {
    if (!reopeningId || reopenNote.trim().length < 3) return;
    try {
      await reopenComplaint.mutateAsync({
        id: reopeningId,
        input: { note: reopenNote.trim() },
      });
      setReopeningId(null);
      setReopenNote("");
    } catch {
      // toast handled
    }
  }

  return (
    <div className="space-y-6">
      <section aria-label="My stay">
        {stayQuery.isLoading ? (
          <Skeleton className="h-32 w-full rounded-[8px]" />
        ) : stayQuery.isError || !stayQuery.data ? (
          <ErrorState
            message="Could not load your stay details."
            onRetry={() => void stayQuery.refetch()}
          />
        ) : (
          <div className="rounded-[8px] border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">{stayQuery.data.property.name}</p>
                <h1 className="font-heading text-xl font-semibold text-foreground">
                  {stayQuery.data.resident.fullName}
                </h1>
              </div>
              <StatusBadge
                label={stayQuery.data.resident.status}
                variant={stayQuery.data.resident.status === "ACTIVE" ? "success" : "neutral"}
              />
            </div>

            {stayQuery.data.activeStay ? (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Bed</p>
                  <p className="font-semibold text-foreground">
                    {stayQuery.data.activeStay.bedLabel}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Monthly rent</p>
                  <Money paise={stayQuery.data.activeStay.monthlyRent} className="font-semibold" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Deposit held</p>
                  <Money
                    paise={stayQuery.data.activeStay.depositAmount}
                    className="font-semibold"
                  />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Check-in</p>
                  <p className="tabular-nums-data font-medium">
                    {formatDateOnly(stayQuery.data.activeStay.startDate)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No active bed assignment.</p>
            )}
          </div>
        )}
      </section>

      <section aria-label="Balance and invoices">
        {ledgerQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-[8px]" />
        ) : ledgerQuery.isError || !ledgerQuery.data ? (
          <ErrorState
            message="Could not load your ledger."
            onRetry={() => void ledgerQuery.refetch()}
          />
        ) : (
          <div className="rounded-[8px] border border-border bg-surface p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Balance due</p>
                <Money
                  paise={ledgerQuery.data.summary.balanceDue}
                  className={cn(
                    "font-heading text-2xl font-semibold",
                    ledgerQuery.data.summary.balanceDue > 0
                      ? "text-status-danger"
                      : "text-status-success"
                  )}
                />
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>
                  Billed: <Money paise={ledgerQuery.data.summary.totalBilled} />
                </p>
                <p>
                  Paid: <Money paise={ledgerQuery.data.summary.totalPaid} />
                </p>
                {ledgerQuery.data.summary.creditBalance > 0 ? (
                  <p className="text-status-success">
                    Advance credit: <Money paise={ledgerQuery.data.summary.creditBalance} />
                  </p>
                ) : null}
              </div>
            </div>

            {ledgerQuery.data.invoices.length > 0 ? (
              <div className="divide-y divide-border rounded-[4px] border border-border">
                {ledgerQuery.data.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="tabular-nums-data font-medium">{inv.number}</p>
                      <p className="text-xs text-muted-foreground">
                        {inv.period} · Due {formatDateOnly(inv.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <Money paise={inv.balanceDue} className="block font-semibold" />
                      <StatusBadge
                        label={inv.isOverdue ? "Overdue" : inv.status.replace("_", " ")}
                        variant={inv.status === "PAID" ? "success" : "warning"}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {ledgerQuery.data.payments.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Payment receipts</p>
                <div className="divide-y divide-border rounded-[4px] border border-border">
                  {ledgerQuery.data.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="tabular-nums-data font-medium">{p.receiptNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateOnly(p.receivedOn)} · {p.method}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Money paise={p.amount} className="font-medium" />
                        <Link
                          href={`/receipts/${p.id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-10 rounded-[4px]"
                          )}
                        >
                          <Printer className="mr-1.5 h-3.5 w-3.5" />
                          Receipt
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>

      <section aria-label="My complaints" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold text-foreground">My complaints</h2>
          <Button type="button" className="h-10 rounded-[4px]" onClick={() => setFileOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            File complaint
          </Button>
        </div>

        {complaintsQuery.isLoading ? (
          <Skeleton className="h-32 w-full rounded-[8px]" />
        ) : complaintsQuery.isError ? (
          <ErrorState
            message="Could not load your complaints."
            onRetry={() => void complaintsQuery.refetch()}
          />
        ) : !complaintsQuery.data || complaintsQuery.data.length === 0 ? (
          <EmptyState
            title="No complaints filed"
            description="Need a repair or help in your room? File a ticket anytime."
          />
        ) : (
          <div className="space-y-3">
            {complaintsQuery.data.map((c) => {
              const meta = COMPLAINT_META[c.status] ?? {
                label: c.status,
                variant: "neutral" as const,
              };
              const canReopen = c.status === "RESOLVED" || c.status === "CLOSED";
              return (
                <div
                  key={c.id}
                  className="rounded-[8px] border border-border bg-surface p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-foreground">{c.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.category} · {c.priority}
                        {c.assignedTo ? ` · Assigned to ${c.assignedTo.name}` : ""}
                      </p>
                    </div>
                    <StatusBadge label={meta.label} variant={meta.variant} />
                  </div>
                  <p className="text-sm text-muted-foreground">{c.description}</p>
                  {canReopen ? (
                    <div className="pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 w-full rounded-[4px]"
                        onClick={() => setReopeningId(c.id)}
                      >
                        <RotateCcw className="mr-1.5 h-4 w-4" />
                        Reopen complaint
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <FileComplaintDialog open={fileOpen} onOpenChange={setFileOpen} />

      {announcementsQuery.data && announcementsQuery.data.length > 0 ? (
        <section aria-label="Notices" className="space-y-3">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brass" />
            <h2 className="font-heading text-base font-semibold text-foreground">Notices</h2>
          </div>
          <div className="space-y-2.5">
            {announcementsQuery.data.slice(0, 3).map((notice) => (
              <div key={notice.id} className="rounded-[8px] border border-border bg-surface p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium text-foreground">{notice.title}</p>
                  <span className="text-xs text-muted-foreground">
                    {formatDateOnly(notice.createdAt.slice(0, 10))}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {notice.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(reopeningId)}
        onOpenChange={(open) => {
          if (!open) {
            setReopeningId(null);
            setReopenNote("");
          }
        }}
        title="Reopen complaint"
        description="Let the hostel team know why this issue still needs attention."
        confirmLabel="Reopen complaint"
        isPending={reopenComplaint.isPending}
        confirmDisabled={reopenNote.trim().length < 3}
        onConfirm={handleConfirmReopen}
      >
        <div className="space-y-1.5">
          <Label htmlFor="reopen-note">Reason</Label>
          <Input
            id="reopen-note"
            placeholder="Tap is still leaking after repair"
            className="h-10 rounded-[4px]"
            value={reopenNote}
            onChange={(e) => setReopenNote(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
