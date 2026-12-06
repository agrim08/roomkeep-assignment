"use client";

import Link from "next/link";
import { BedDouble, CalendarClock, FileText, Wrench } from "lucide-react";
import { ErrorState, Money } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useProperty } from "@/components/providers/AppProviders";
import { buttonVariants } from "@/components/ui/button";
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
import { useDashboardSummary } from "../hooks/use-dashboard";

export function DashboardView() {
  const { activeProperty } = useProperty();
  const { data, isLoading, isError, error, refetch } = useDashboardSummary();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={
          activeProperty
            ? `Daily overview for ${activeProperty.name}.`
            : "Daily bed occupancy, dues, departures, and open tickets."
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-[8px]" />
          ))}
        </div>
      ) : isError || !data ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Could not load dashboard."}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col justify-between rounded-[8px] border border-border bg-surface p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Occupancy</span>
                  <BedDouble className="h-4 w-4 text-brass" />
                </div>
                <p className="tabular-nums-data mt-2 font-heading text-2xl font-semibold text-foreground">
                  {data.occupancy.occupiedBeds} / {data.occupancy.sellableBeds}
                </p>
                <p className="tabular-nums-data mt-1 text-xs text-muted-foreground">
                  {data.occupancy.freeBeds} free, {data.occupancy.blockedBeds} blocked (
                  {data.occupancy.physicalBeds} total)
                </p>
              </div>
              <Link
                href="/rooms?occupancy=FREE"
                className={cn(
                  buttonVariants({ variant: "outline", size: "xs" }),
                  "mt-3 w-fit rounded-[4px]"
                )}
              >
                View free beds
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-[8px] border border-border bg-surface p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Outstanding dues</span>
                  <FileText className="h-4 w-4 text-brass" />
                </div>
                <Money
                  paise={data.dues.totalOutstandingPaise}
                  className="mt-2 block font-heading text-2xl font-semibold text-foreground"
                />
                <p className="tabular-nums-data mt-1 text-xs text-muted-foreground">
                  {data.dues.openInvoicesCount} open ({data.dues.overdueInvoicesCount} overdue)
                </p>
              </div>
              <Link
                href="/billing?status=ISSUED"
                className={cn(
                  buttonVariants({ variant: "outline", size: "xs" }),
                  "mt-3 w-fit rounded-[4px]"
                )}
              >
                View open invoices
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-[8px] border border-border bg-surface p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Upcoming departures</span>
                  <CalendarClock className="h-4 w-4 text-brass" />
                </div>
                <p className="tabular-nums-data mt-2 font-heading text-2xl font-semibold text-foreground">
                  {data.upcomingExits.length}
                </p>
                <p className="tabular-nums-data mt-1 text-xs text-muted-foreground">
                  Next 14 days · {data.recentArrivals.length} recent arrivals
                </p>
              </div>
              <Link
                href="/residents?status=ACTIVE"
                className={cn(
                  buttonVariants({ variant: "outline", size: "xs" }),
                  "mt-3 w-fit rounded-[4px]"
                )}
              >
                View residents
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-[8px] border border-border bg-surface p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Active complaints</span>
                  <Wrench className="h-4 w-4 text-brass" />
                </div>
                <p className="tabular-nums-data mt-2 font-heading text-2xl font-semibold text-foreground">
                  {data.complaints.totalActive}
                </p>
                <p className="tabular-nums-data mt-1 text-xs text-muted-foreground">
                  {data.complaints.openCount} open, {data.complaints.inProgressCount} in progress
                  {data.complaints.reopenedCount > 0
                    ? `, ${data.complaints.reopenedCount} reopened`
                    : ""}
                </p>
              </div>
              <Link
                href="/complaints"
                className={cn(
                  buttonVariants({ variant: "outline", size: "xs" }),
                  "mt-3 w-fit rounded-[4px]"
                )}
              >
                View complaints
              </Link>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-[8px] border border-border bg-surface">
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Upcoming departures (next 14 days)
                </h2>
              </div>
              {data.upcomingExits.length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted-foreground">
                  No scheduled checkouts in the next 14 days.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Resident</TableHead>
                        <TableHead>Bed</TableHead>
                        <TableHead>Expected exit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.upcomingExits.map((item) => (
                        <TableRow key={item.stayId}>
                          <TableCell>
                            <Link
                              href={`/residents/${item.residentId}`}
                              className="font-medium hover:underline"
                            >
                              {item.residentName}
                            </Link>
                          </TableCell>
                          <TableCell>{item.bedLabel}</TableCell>
                          <TableCell className="tabular-nums-data text-muted-foreground">
                            {formatDateOnly(item.expectedExitDate)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </section>

            <section className="rounded-[8px] border border-border bg-surface">
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Recent arrivals (last 7 days)
                </h2>
              </div>
              {data.recentArrivals.length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted-foreground">
                  No new check-ins in the last 7 days.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Resident</TableHead>
                        <TableHead>Bed</TableHead>
                        <TableHead>Check-in date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentArrivals.map((item) => (
                        <TableRow key={item.stayId}>
                          <TableCell>
                            <Link
                              href={`/residents/${item.residentId}`}
                              className="font-medium hover:underline"
                            >
                              {item.residentName}
                            </Link>
                          </TableCell>
                          <TableCell>{item.bedLabel}</TableCell>
                          <TableCell className="tabular-nums-data text-muted-foreground">
                            {formatDateOnly(item.startDate)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
