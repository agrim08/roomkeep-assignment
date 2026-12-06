"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, CalendarClock, KeyRound, LogOut, Pencil } from "lucide-react";
import { EmptyState, ErrorState, Money, StatusBadge, type StatusVariant } from "@/components/common";
import { PageHeader } from "@/components/layout";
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
import { formatDateOnly } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useResidentDetail } from "../hooks/use-residents";
import type { ResidentStatus } from "../types";
import { CheckInDialog } from "./CheckInDialog";
import { NoticeDialog } from "./NoticeDialog";
import { ResidentDialog } from "./ResidentDialog";
import { ResidentLedgerSection } from "./ResidentLedgerSection";
import { SettlementDialog } from "./SettlementDialog";
import { TransferDialog } from "./TransferDialog";

const STATUS_VARIANTS: Record<ResidentStatus, { label: string; variant: StatusVariant }> = {
  ACTIVE: { label: "Active", variant: "success" },
  PENDING: { label: "Pending", variant: "warning" },
  FORMER: { label: "Former", variant: "neutral" },
};

interface ResidentDetailProps {
  residentId: string;
}

export function ResidentDetail({ residentId }: ResidentDetailProps) {
  const { data: resident, isLoading, isError, error, refetch } = useResidentDetail(residentId);

  const [editOpen, setEditOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [settlementOpen, setSettlementOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-36 w-full rounded-[8px]" />
        <Skeleton className="h-48 w-full rounded-[8px]" />
      </div>
    );
  }

  if (isError || !resident) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : "Could not load resident details."}
        onRetry={() => void refetch()}
      />
    );
  }

  const statusMeta = STATUS_VARIANTS[resident.status];
  const activeStay = resident.stays.find((s) => s.status === "ACTIVE") ?? null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/residents"
          className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "mb-2 rounded-[4px] px-2")}
        >
          Back to residents
        </Link>

        <PageHeader
          title={resident.fullName}
          description={`Phone ${resident.phone} · Emergency: ${resident.emergencyName} (${resident.emergencyPhone}) · ID: ${resident.idType} ${resident.idLast4}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={statusMeta.label} variant={statusMeta.variant} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                Edit profile
              </Button>
            </div>
          }
        />
      </div>

      {activeStay ? (
        <section className="rounded-[8px] border border-border bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground">Current stay</h2>
              <div className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Bed</p>
                  <p className="font-medium text-foreground">{activeStay.bedLabel}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Monthly rent</p>
                  <p className="font-medium text-foreground">
                    <Money paise={activeStay.monthlyRent} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Deposit held</p>
                  <p className="font-medium text-foreground">
                    <Money paise={activeStay.depositAmount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Check-in date</p>
                  <p className="tabular-nums-data font-medium text-foreground">
                    {formatDateOnly(activeStay.startDate)}
                  </p>
                </div>
              </div>

              {activeStay.noticeDate ? (
                <p className="mt-3 text-xs text-status-warning">
                  Notice recorded on {formatDateOnly(activeStay.noticeDate)}
                  {activeStay.expectedExitDate
                    ? ` · expected exit ${formatDateOnly(activeStay.expectedExitDate)}`
                    : ""}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={() => setTransferOpen(true)}
              >
                <ArrowLeftRight className="mr-1.5 h-3.5 w-3.5" />
                Transfer bed
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={() => setNoticeOpen(true)}
              >
                <CalendarClock className="mr-1.5 h-3.5 w-3.5" />
                Record notice
              </Button>
              <Button
                type="button"
                size="sm"
                className="rounded-[4px]"
                onClick={() => setSettlementOpen(true)}
              >
                <LogOut className="mr-1.5 h-3.5 w-3.5" />
                Checkout
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={<KeyRound className="h-5 w-5" />}
          title="No active stay"
          description="Assign this resident to an available bed and collect their security deposit."
          action={
            <Button type="button" className="rounded-[4px]" onClick={() => setCheckInOpen(true)}>
              Check in resident
            </Button>
          }
        />
      )}

      <section className="rounded-[8px] border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-heading text-base font-semibold text-foreground">Stay history</h2>
        </div>

        {resident.stays.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">No stays recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bed</TableHead>
                  <TableHead>Start date</TableHead>
                  <TableHead>End date</TableHead>
                  <TableHead className="text-right">Monthly rent</TableHead>
                  <TableHead className="text-right">Deposit</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resident.stays.map((stay) => (
                  <TableRow key={stay.id}>
                    <TableCell className="font-medium">{stay.bedLabel}</TableCell>
                    <TableCell className="tabular-nums-data">
                      {formatDateOnly(stay.startDate)}
                    </TableCell>
                    <TableCell className="tabular-nums-data text-muted-foreground">
                      {stay.endDate ? formatDateOnly(stay.endDate) : "Ongoing"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Money paise={stay.monthlyRent} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money paise={stay.depositAmount} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={stay.status === "ACTIVE" ? "Active" : "Ended"}
                        variant={stay.status === "ACTIVE" ? "success" : "neutral"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <ResidentLedgerSection residentId={resident.id} />

      <ResidentDialog open={editOpen} onOpenChange={setEditOpen} resident={resident} />

      <CheckInDialog
        open={checkInOpen}
        onOpenChange={setCheckInOpen}
        residentId={resident.id}
        residentName={resident.fullName}
      />

      {activeStay ? (
        <>
          <TransferDialog
            open={transferOpen}
            onOpenChange={setTransferOpen}
            stayId={activeStay.id}
            currentBedLabel={activeStay.bedLabel}
          />
          <NoticeDialog
            open={noticeOpen}
            onOpenChange={setNoticeOpen}
            stayId={activeStay.id}
            initialNoticeDate={activeStay.noticeDate}
            initialExitDate={activeStay.expectedExitDate}
          />
          <SettlementDialog
            open={settlementOpen}
            onOpenChange={setSettlementOpen}
            stayId={activeStay.id}
          />
        </>
      ) : null}
    </div>
  );
}
