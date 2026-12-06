"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  KeyRound,
  Lock,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingPageProps {
  workspaceHref?: string | null;
}

type PreviewTab = "occupancy" | "billing" | "settlement";

const PREVIEW_TABS: { id: PreviewTab; label: string; route: string }[] = [
  { id: "occupancy", label: "Occupancy board", route: "/rooms" },
  { id: "billing", label: "Monthly billing", route: "/billing" },
  { id: "settlement", label: "Checkout settlement", route: "/residents/res_01" },
];

const ROLE_MATRICES = [
  {
    role: "Owner",
    email: "owner@roomkeep.in",
    scope: "All properties",
    description:
      "Complete portfolio authority including expense deletion, payment reversals, invoice voids, and audit trail inspection.",
    allowed: [
      "Rooms, beds & maintenance blocks",
      "Monthly billing runs, adjustments & void",
      "Payments, receipts & owner reversals",
      "Expenses, net cash flow & CSV exports",
      "Announcements & full complaint triage",
    ],
    restricted: [],
  },
  {
    role: "Admin",
    email: "admin@roomkeep.in",
    scope: "Assigned property",
    description:
      "Day-to-day property operations: check-ins, bed transfers, billing runs, payment collection, complaints, and notices.",
    allowed: [
      "Rooms, beds & resident check-ins",
      "Monthly billing runs & resident ledger",
      "Record payments & draft settlements",
      "Assign complaints & post announcements",
    ],
    restricted: ["Operating expenses", "Payment reversals & invoice void"],
  },
  {
    role: "Accountant",
    email: "accountant@roomkeep.in",
    scope: "Finance scope",
    description:
      "Focused financial console for billing cycles, collections, expense logging, settlement finalization, and CSV exports.",
    allowed: [
      "Monthly billing runs & CSV export",
      "Record payments & print receipts",
      "Expenses & net cash-flow reports",
      "Finalize checkout settlements",
    ],
    restricted: ["Room & bed mutations", "Resident onboarding & complaints"],
  },
  {
    role: "Maintenance",
    email: "maintenance@roomkeep.in",
    scope: "Operations scope",
    description:
      "Dedicated repair queue with status transitions and internal comments—zero access to resident KYC or financial records.",
    allowed: [
      "Operational dashboard summary",
      "Assigned complaints & resolution notes",
      "Staff & property-wide notices",
    ],
    restricted: ["Rooms, residents & KYC", "Billing, payments & expenses"],
  },
  {
    role: "Resident",
    email: "resident@roomkeep.in",
    scope: "Self-service (/portal)",
    description:
      "Mobile-first portal scoped strictly to the resident's own active stay, invoices, receipts, tickets, and notices.",
    allowed: [
      "Active bed & security deposit held",
      "Personal invoices & printable receipts",
      "File & reopen maintenance complaints",
      "Unread property notice bell",
    ],
    restricted: ["Staff routes (/dashboard, /rooms, /billing)", "Other residents' records"],
  },
] as const;

export function LandingPage({ workspaceHref }: LandingPageProps) {
  const [previewTab, setPreviewTab] = useState<PreviewTab>("occupancy");
  const [activeRoleIdx, setActiveRoleIdx] = useState(0);

  const currentTabMeta = PREVIEW_TABS.find((t) => t.id === previewTab) ?? PREVIEW_TABS[0];
  const activeRole = ROLE_MATRICES[activeRoleIdx];

  return (
    <div className="min-h-screen bg-surface text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-navy text-brass">
                <KeyRound className="h-3.5 w-3.5" />
              </div>
              <span className="font-heading text-base font-semibold tracking-[-0.02em] text-foreground">
                Roomkeep
              </span>
            </Link>

            <nav className="hidden items-center gap-6 text-[13px] font-medium text-muted-foreground md:flex">
              <a href="#product" className="transition-colors hover:text-foreground">
                Product
              </a>
              <a href="#architecture" className="transition-colors hover:text-foreground">
                Architecture
              </a>
              <a href="#roles" className="transition-colors hover:text-foreground">
                Access Control
              </a>
              <a href="#portal" className="transition-colors hover:text-foreground">
                Resident Portal
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {workspaceHref ? (
              <Link
                href={workspaceHref}
                className={cn(buttonVariants({ size: "sm" }), "rounded-[6px] px-3.5")}
              >
                Open workspace
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "rounded-[6px] text-muted-foreground hover:text-foreground"
                  )}
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ size: "sm" }), "rounded-[6px] px-3.5")}
                >
                  Open demo
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Section 1: Hero + Interactive Product Window */}
      <section
        id="product"
        className="relative overflow-hidden border-b border-border/80 bg-surface pt-20 pb-24 lg:pt-28 lg:pb-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(168,116,26,0.08),transparent)]"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
          <div className="mx-auto max-w-3xl text-center animate-in fade-in slide-in-from-bottom-2 duration-500">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
              Hostel &amp; PG Operations Register
            </p>
            <h1 className="mt-4 font-heading text-4xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
              Financial-grade operations for hostels and PGs.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-[1.65] text-muted-foreground sm:text-[18px]">
              Replace fragmented spreadsheets with atomic bed allocation, prorated monthly billing,
              print-ready payment receipts, and strict deposit settlements.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={workspaceHref ?? "/login"}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 rounded-[6px] px-5 transition-transform duration-150 hover:-translate-y-0.5"
                )}
              >
                {workspaceHref ? "Go to workspace" : "Launch live demo"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <a
                href="#architecture"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 rounded-[6px] px-5"
                )}
              >
                How it works
              </a>
            </div>
          </div>

          {/* Interactive Framed Product Preview */}
          <div className="mx-auto mt-16 max-w-5xl animate-in fade-in slide-in-from-bottom-4 duration-700 lg:mt-20">
            <div className="overflow-hidden rounded-[10px] border border-border bg-surface shadow-[0_24px_64px_-16px_rgba(14,27,44,0.12)]">
              {/* Browser / Workspace Chrome */}
              <div className="flex flex-col gap-3 border-b border-border bg-[#f7f9fb] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-border" />
                    <span className="h-2.5 w-2.5 rounded-full bg-border" />
                    <span className="h-2.5 w-2.5 rounded-full bg-border" />
                  </div>
                  <span className="rounded-[4px] border border-border/80 bg-surface px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    roomkeep.app{currentTabMeta.route}
                  </span>
                </div>

                <div className="flex items-center gap-1 rounded-[6px] border border-border/80 bg-surface p-0.5">
                  {PREVIEW_TABS.map((tab) => {
                    const active = tab.id === previewTab;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={cn(
                          "rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
                          active
                            ? "bg-navy text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preview Canvas */}
              <div className="p-6 sm:p-8">
                {previewTab === "occupancy" ? (
                  <div className="animate-in fade-in duration-200 space-y-6">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Sunrise Boys PG, Noida</p>
                        <h2 className="mt-0.5 font-heading text-xl font-semibold text-foreground">
                          Rooms and beds
                        </h2>
                      </div>
                      <div className="flex items-center gap-6 text-xs">
                        <div>
                          <span className="text-muted-foreground">Sellable</span>
                          <p className="tabular-nums-data font-semibold text-foreground">
                            11 / 12 beds
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Occupied</span>
                          <p className="tabular-nums-data font-semibold text-foreground">9 beds</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Blocked</span>
                          <p className="tabular-nums-data font-semibold text-status-danger">
                            1 bed
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-[8px] border border-border p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="font-heading text-sm font-semibold">
                            Room A-101 · Twin Sharing
                          </span>
                          <span className="tabular-nums-data text-xs text-muted-foreground">
                            ₹9,500 / bed
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-[4px] border border-border bg-[#f8fafc] p-3">
                            <div className="flex items-center justify-between">
                              <span className="tabular-nums-data text-xs font-semibold">
                                A-101-A
                              </span>
                              <span className="text-[11px] font-medium text-status-success">
                                Occupied
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-muted-foreground">Aarav Sharma</p>
                          </div>
                          <div className="rounded-[4px] border border-dashed border-brass/60 bg-brass/5 p-3">
                            <div className="flex items-center justify-between">
                              <span className="tabular-nums-data text-xs font-semibold">
                                A-101-B
                              </span>
                              <span className="text-[11px] font-medium text-brass">Vacant</span>
                            </div>
                            <p className="mt-1.5 text-xs text-muted-foreground">Ready to assign</p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-[8px] border border-border p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="font-heading text-sm font-semibold">
                            Room A-102 · Twin Sharing
                          </span>
                          <span className="tabular-nums-data text-xs text-muted-foreground">
                            ₹9,500 / bed
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-[4px] border border-border bg-[#f8fafc] p-3">
                            <div className="flex items-center justify-between">
                              <span className="tabular-nums-data text-xs font-semibold">
                                A-102-A
                              </span>
                              <span className="text-[11px] font-medium text-status-warning">
                                Notice
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              Rohan Verma · Exit 15 Dec
                            </p>
                          </div>
                          <div className="bed-hatch rounded-[4px] border border-border p-3">
                            <div className="flex items-center justify-between">
                              <span className="tabular-nums-data text-xs font-semibold">
                                A-102-B
                              </span>
                              <span className="text-[11px] font-medium text-status-danger">
                                Blocked
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-muted-foreground">Plumbing repair</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : previewTab === "billing" ? (
                  <div className="animate-in fade-in duration-200 space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Billing period · 2026-12</p>
                        <h2 className="mt-0.5 font-heading text-xl font-semibold text-foreground">
                          Prorated monthly invoices
                        </h2>
                      </div>
                      <span className="rounded-[4px] border border-border bg-[#f8fafc] px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                        Idempotent cycle · 0 duplicates
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs text-muted-foreground">
                            <th className="pb-2.5 font-medium">Invoice #</th>
                            <th className="pb-2.5 font-medium">Resident</th>
                            <th className="pb-2.5 font-medium">Calculation</th>
                            <th className="pb-2.5 text-right font-medium">Total</th>
                            <th className="pb-2.5 text-right font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          <tr>
                            <td className="tabular-nums-data py-3 font-medium">
                              INV-SBP-202612-0001
                            </td>
                            <td className="py-3">Aarav Sharma</td>
                            <td className="py-3 text-xs text-muted-foreground">
                              Full month (31 / 31 days)
                            </td>
                            <td className="tabular-nums-data py-3 text-right font-medium">
                              ₹9,500.00
                            </td>
                            <td className="py-3 text-right text-xs font-medium text-status-success">
                              PAID
                            </td>
                          </tr>
                          <tr>
                            <td className="tabular-nums-data py-3 font-medium">
                              INV-SBP-202612-0002
                            </td>
                            <td className="py-3">Kabir Mehta</td>
                            <td className="py-3 text-xs text-muted-foreground">
                              Check-in 12 Dec (20 / 31 days)
                            </td>
                            <td className="tabular-nums-data py-3 text-right font-medium">
                              ₹6,129.03
                            </td>
                            <td className="py-3 text-right text-xs font-medium text-status-warning">
                              PARTIALLY PAID
                            </td>
                          </tr>
                          <tr>
                            <td className="tabular-nums-data py-3 font-medium">
                              INV-SBP-202612-0003
                            </td>
                            <td className="py-3">Rohan Verma</td>
                            <td className="py-3 text-xs text-muted-foreground">
                              Bed transfer proration + ₹500 adjustment
                            </td>
                            <td className="tabular-nums-data py-3 text-right font-medium">
                              ₹10,000.00
                            </td>
                            <td className="py-3 text-right text-xs font-medium text-status-info">
                              ISSUED
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="animate-in fade-in duration-200 space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-4">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Stay #stay_a102_a · Exit 15 Dec 2026
                        </p>
                        <h2 className="mt-0.5 font-heading text-xl font-semibold text-foreground">
                          Checkout &amp; deposit settlement
                        </h2>
                      </div>
                      <span className="rounded-[4px] border border-status-success/30 bg-status-success/10 px-2.5 py-1 text-xs font-medium text-status-success">
                        Bed releases on finalization
                      </span>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2.5 rounded-[6px] border border-border bg-[#f8fafc] p-4 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Security deposit held</span>
                          <span className="tabular-nums-data font-medium">₹10,000.00</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Open invoice dues</span>
                          <span className="tabular-nums-data font-medium">₹0.00</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Painting &amp; key replacement deduction
                          </span>
                          <span className="tabular-nums-data font-medium text-status-danger">
                            − ₹2,000.00
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-border pt-2.5 font-heading text-base font-semibold">
                          <span>Net refundable to resident</span>
                          <span className="tabular-nums-data text-status-success">₹8,000.00</span>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between rounded-[6px] border border-border p-4 text-xs text-muted-foreground">
                        <div className="space-y-2">
                          <p className="font-heading text-sm font-semibold text-foreground">
                            Invariant checks
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-status-success" />
                            Deposit held separate from rent revenue
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-status-success" />
                            Double finalization rejected with 409 Conflict
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-status-success" />
                            Immutable audit entry written on settlement
                          </p>
                        </div>
                        <div className="mt-4 border-t border-border pt-3 font-mono text-[11px] text-foreground">
                          POST /api/v1/stays/stay_a102_a/settlement/finalize → 200 OK
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Asymmetric Bento Grid on Warm Slate Canvas */}
      <section id="architecture" className="border-b border-border/80 bg-background py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
              Core architecture
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Built around the invariants that break spreadsheets.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Every financial posting and bed assignment runs inside a database transaction with
              integer-paise math and full audit history.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bento 1: Wide */}
            <div className="flex flex-col justify-between rounded-[10px] border border-border bg-surface p-7 sm:p-8 lg:col-span-7">
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Concurrency-safe bed allocation
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                  A partial unique constraint on active stays ensures only one check-in succeeds
                  under parallel requests—no race-condition double bookings.
                </p>
              </div>
              <div className="mt-6 rounded-[6px] border border-border bg-[#0e1722] p-4 font-mono text-xs leading-relaxed text-slate-300">
                <div className="text-slate-500">
                  {"// 5 concurrent check-in requests for Bed A-101-B"}
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span>tx_01 · POST /api/v1/stays</span>
                  <span className="text-emerald-400">201 Created</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>tx_02..05 · POST /api/v1/stays</span>
                  <span className="text-amber-400">409 BED_OCCUPIED</span>
                </div>
              </div>
            </div>

            {/* Bento 2: Narrow */}
            <div className="flex flex-col justify-between rounded-[10px] border border-border bg-surface p-7 sm:p-8 lg:col-span-5">
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Integer-paise proration
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Zero floating-point drift. Mid-month check-ins and transfers prorate
                  deterministically in IST calendar days.
                </p>
              </div>
              <div className="mt-6 space-y-2 rounded-[6px] border border-border bg-[#f8fafc] p-4 font-mono text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>monthlyRent</span>
                  <span className="text-foreground">950000 paise</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>occupiedDays</span>
                  <span className="text-foreground">20 / 31</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 font-semibold text-foreground">
                  <span>proratedTotal</span>
                  <span>612903 paise (₹6,129.03)</span>
                </div>
              </div>
            </div>

            {/* Bento 3: Narrow */}
            <div className="flex flex-col justify-between rounded-[10px] border border-border bg-surface p-7 sm:p-8 lg:col-span-5">
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Printable receipts &amp; reversals
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Record UPI, cash, or bank payments with idempotency keys. Print clean receipts or
                  reverse errors cleanly as Owner.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between rounded-[6px] border border-border bg-[#f8fafc] p-4">
                <div>
                  <p className="tabular-nums-data font-mono text-xs font-semibold text-foreground">
                    RCP-SBP-NOI-202612-0001
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">UPI · ₹9,500.00 · Recorded</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground">
                  <Printer className="h-3.5 w-3.5 text-brass" />
                  Print view
                </span>
              </div>
            </div>

            {/* Bento 4: Wide */}
            <div className="flex flex-col justify-between rounded-[10px] border border-border bg-surface p-7 sm:p-8 lg:col-span-7">
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Expenses, net cash flow &amp; CSV portability
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                  Track property operating expenses alongside rent collections—keeping refundable
                  deposits out of revenue—and export formula-safe CSVs anytime.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 rounded-[6px] border border-border bg-[#f8fafc] p-4">
                <div>
                  <p className="text-[11px] text-muted-foreground">Collections</p>
                  <p className="tabular-nums-data mt-1 font-heading text-lg font-semibold text-foreground">
                    ₹1,42,500
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Expenses</p>
                  <p className="tabular-nums-data mt-1 font-heading text-lg font-semibold text-foreground">
                    ₹38,400
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Net cash flow</p>
                  <p className="tabular-nums-data mt-1 font-heading text-lg font-semibold text-status-success">
                    ₹1,04,100
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: High-Contrast Dark Precision Band (Neon / Resend inspired) */}
      <section
        id="roles"
        className="relative overflow-hidden border-b border-white/10 bg-[#0b121c] py-24 text-white lg:py-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px]"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
                Access &amp; multi-property isolation
              </p>
              <h2 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">
                Least-privilege across every screen and route.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">
                Permissions are enforced on the server per organization and property, and mirrored
                in the UI so restricted controls stay disabled rather than leaking 403 errors.
              </p>

              <div className="mt-8 space-y-1.5">
                {ROLE_MATRICES.map((item, idx) => {
                  const active = idx === activeRoleIdx;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => setActiveRoleIdx(idx)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-[6px] border px-4 py-3 text-left transition-all",
                        active
                          ? "border-brass/60 bg-white/[0.06] text-white"
                          : "border-white/10 bg-transparent text-slate-400 hover:border-white/20 hover:text-slate-200"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <ShieldCheck
                          className={cn("h-4 w-4", active ? "text-brass" : "text-slate-500")}
                        />
                        <span className="text-sm font-medium">{item.role}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">{item.scope}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Dark Role Inspector Console */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-[10px] border border-white/12 bg-[#101926] shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-heading text-lg font-semibold text-white">
                        {activeRole.role}
                      </h3>
                      <span className="rounded-[4px] border border-brass/40 bg-brass/15 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                        {activeRole.scope}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-slate-400">{activeRole.email}</p>
                  </div>

                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.1]"
                  >
                    Try {activeRole.role} in demo
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="space-y-6 p-6">
                  <p className="text-sm leading-relaxed text-slate-300">{activeRole.description}</p>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        Permitted capabilities
                      </p>
                      <ul className="mt-3 space-y-2.5">
                        {activeRole.allowed.map((entry) => (
                          <li
                            key={entry}
                            className="flex items-start gap-2.5 text-xs text-slate-200"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>{entry}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        Denied / disabled
                      </p>
                      {activeRole.restricted.length === 0 ? (
                        <p className="mt-3 text-xs text-slate-400">
                          Full access across active organization properties.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2.5">
                          {activeRole.restricted.map((entry) => (
                            <li
                              key={entry}
                              className="flex items-start gap-2.5 text-xs text-slate-400"
                            >
                              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                              <span>{entry}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Resident Portal & Notice Bell */}
      <section id="portal" className="border-b border-border/80 bg-surface py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
            {/* Compact Mobile Portal Preview */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-sm overflow-hidden rounded-[12px] border border-border bg-background shadow-[0_20px_50px_-16px_rgba(14,27,44,0.12)]">
                <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-navy text-brass">
                      <KeyRound className="h-3 w-3" />
                    </div>
                    <span className="font-heading text-sm font-semibold">Roomkeep Portal</span>
                  </div>
                  <div className="relative flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-surface">
                    <Bell className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="tabular-nums-data absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brass text-[9px] font-semibold text-navy">
                      2
                    </span>
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <div className="rounded-[8px] border border-border bg-surface p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Balance due</span>
                      <span className="rounded-[4px] bg-status-success/15 px-1.5 py-0.5 text-[10px] font-medium text-status-success">
                        PAID
                      </span>
                    </div>
                    <p className="tabular-nums-data mt-1 font-heading text-xl font-semibold text-status-success">
                      ₹0.00
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Bed A-101-A · Deposit held ₹10,000.00
                    </p>
                  </div>

                  <div className="rounded-[8px] border border-border bg-surface p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-foreground">
                        Electricity maintenance
                      </span>
                      <span className="text-[11px] text-muted-foreground">Today</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Scheduled inspection from 8–10 PM in Block A.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
                Resident self-service
              </p>
              <h2 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
                Transparent records for residents, fewer pings for wardens.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                Residents sign into a mobile-first portal scoped strictly to their own
                stay—eliminating receipt requests, balance confusion, and lost repair complaints.
              </p>

              <ul className="mt-8 space-y-3.5 text-sm text-foreground">
                <li className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                  <span>
                    Live bed details, security deposit held, and downloadable payment receipts
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                  <span>Maintenance complaints with assignment visibility and reopen support</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                  <span>Unread navbar notice bell shared across staff and resident portals</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Clean Closing CTA & Footer */}
      <section className="bg-background py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-8">
          <h2 className="font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
            Inspect the live hostel register.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Sign in with any of the five pre-seeded roles to test multi-property switching, billing
            runs, receipts, expenses, and RBAC enforcement.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={workspaceHref ?? "/login"}
              className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-[6px] px-6")}
            >
              {workspaceHref ? "Open workspace" : "Open demo login"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <span className="font-mono text-xs text-muted-foreground">
              Demo password: Password123!
            </span>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-brass" />
            <span className="font-heading font-semibold text-foreground">Roomkeep</span>
            <span>· Hostel &amp; PG Operations Register</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span>Next.js 16 · Prisma · PostgreSQL · Auth.js</span>
            <Link href="/login" className="font-medium text-foreground hover:underline">
              Sign in →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
