import type { Metadata } from "next";
import { CheckCircle2, KeyRound, Lock } from "lucide-react";
import { EmptyState, Money, StatusBadge } from "@/components/common";
import { PageHeader } from "@/components/layout";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Daily bed occupancy, dues, arrivals, departures, and open tickets."
      />

      <EmptyState
        icon={<KeyRound className="h-5 w-5" />}
        title="No property data yet"
        description="The Roomkeep shell is ready. Database models, authentication, rooms, and beds will be wired in Phases 1 and 2."
      />

      <section
        aria-label="Design system preview"
        className="rounded-[8px] border border-border bg-surface p-4"
      >
        <h2 className="font-heading text-base font-semibold text-foreground">
          Key-board tag preview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sample bed tags, status badges, and tabular INR formatting.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[4px] border border-border border-l-2 border-l-brass bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-sm font-semibold">A-101 / 1</span>
              <StatusBadge
                label="Available"
                variant="success"
                icon={<CheckCircle2 className="h-3 w-3" />}
              />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Free</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Rent: <Money paise={850000} className="font-medium text-foreground" />
            </p>
          </div>

          <div className="rounded-[4px] border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-sm font-semibold">A-101 / 2</span>
              <StatusBadge label="Occupied" variant="info" />
            </div>
            <p className="mt-2 text-sm font-medium text-foreground">Aarav Sharma</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Rent: <Money paise={850000} className="font-medium text-foreground" />
            </p>
          </div>

          <div className="bed-hatch rounded-[4px] border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-sm font-semibold">A-102 / 1</span>
              <StatusBadge label="Blocked" variant="warning" icon={<Lock className="h-3 w-3" />} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Plumbing repair</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Rent: <Money paise={900000} className="font-medium text-foreground" />
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
