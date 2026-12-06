"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Bell,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingPageProps {
  workspaceHref?: string | null;
}

const FEATURES = [
  {
    icon: BedDouble,
    title: "Atomic bed inventory",
    description:
      "Track physical vs. sellable beds, maintenance blocks, and transfers with concurrency-safe allocation.",
  },
  {
    icon: FileText,
    title: "Prorated monthly billing",
    description:
      "Idempotent billing runs calculate mid-month check-in proration, adjustments, and voiding cleanly.",
  },
  {
    icon: CreditCard,
    title: "Payments & print receipts",
    description:
      "Record UPI, cash, and bank transfers with idempotency keys, printable receipts, and owner reversals.",
  },
  {
    icon: ShieldCheck,
    title: "Deposit settlement",
    description:
      "Keep security deposits separate from revenue with itemized deductions, final settlement, and bed release.",
  },
  {
    icon: Receipt,
    title: "Expenses & cash flow",
    description:
      "Log utilities, repairs, and vendor bills with net cash-flow summaries and formula-safe CSV exports.",
  },
  {
    icon: Bell,
    title: "Notices & resident portal",
    description:
      "Mobile-first resident portal for dues, receipts, complaints, and role-scoped notice bell alerts.",
  },
] as const;

const ROLE_PREVIEWS = [
  {
    role: "Owner",
    email: "owner@roomkeep.in",
    badge: "Full portfolio",
    summary:
      "Full access across rooms, residents, billing runs, payment reversals, expenses, announcements, and audit logs.",
    modules: ["Dashboard", "Rooms & Beds", "Residents", "Billing", "Payments", "Expenses", "Announcements"],
  },
  {
    role: "Admin",
    email: "admin@roomkeep.in",
    badge: "Operations",
    summary:
      "Manage daily occupancy, check-ins, transfers, billing runs, payments, complaints, and property notices.",
    modules: ["Dashboard", "Rooms & Beds", "Residents", "Billing", "Payments", "Complaints", "Announcements"],
  },
  {
    role: "Accountant",
    email: "accountant@roomkeep.in",
    badge: "Finance",
    summary:
      "Run monthly billing, record collections, track operating expenses, and export CSV ledgers without touching room setup.",
    modules: ["Dashboard", "Billing", "Payments", "Expenses", "CSV Exports", "Notices"],
  },
  {
    role: "Maintenance",
    email: "maintenance@roomkeep.in",
    badge: "Repairs",
    summary:
      "View and resolve assigned maintenance tickets, post status notes, and read staff notices with zero financial exposure.",
    modules: ["Dashboard", "Complaints", "Staff Notices"],
  },
  {
    role: "Resident",
    email: "resident@roomkeep.in",
    badge: "Self-service",
    summary:
      "Check bed & deposit details, view invoices, print payment receipts, file complaints, and read hostel notices.",
    modules: ["Stay Summary", "Ledger & Receipts", "Complaints", "Notice Bell"],
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Configure rooms & beds",
    detail: "Set room rates, sellable beds, and maintenance holds per property.",
  },
  {
    step: "02",
    title: "Onboard & check in",
    detail: "Assign beds atomically, record deposits, and activate resident portal access.",
  },
  {
    step: "03",
    title: "Bill, collect & settle",
    detail: "Generate prorated invoices, issue receipts, track expenses, and finalize exits.",
  },
] as const;

export function LandingPage({ workspaceHref }: LandingPageProps) {
  const [activeRoleIndex, setActiveRoleIndex] = useState(0);
  const activeRole = ROLE_PREVIEWS[activeRoleIndex];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-navy text-brass shadow-xs">
              <KeyRound className="h-4 w-4" />
            </div>
            <span className="font-heading text-lg font-semibold tracking-tight text-foreground">
              Roomkeep
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              Capabilities
            </a>
            <a href="#roles" className="transition-colors hover:text-foreground">
              Roles
            </a>
            <a href="#workflow" className="transition-colors hover:text-foreground">
              Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {workspaceHref ? (
              <Link
                href={workspaceHref}
                className={cn(buttonVariants({ size: "sm" }), "rounded-[4px]")}
              >
                Open workspace
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "rounded-[4px]")}
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ size: "sm" }), "rounded-[4px]")}
                >
                  Launch demo
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-surface to-background">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brass/30 bg-brass/10 px-3 py-1 text-xs font-medium text-brass">
              <Sparkles className="h-3.5 w-3.5" />
              India-first Hostel &amp; PG Operations
            </div>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
              One reliable register for beds, billing, and resident ledgers.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Replace fragmented spreadsheets and WhatsApp ledgers with atomic bed allocation,
              prorated monthly invoicing, printable receipts, and role-scoped access for every
              member of your hostel team.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={workspaceHref ?? "/login"}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "rounded-[4px] transition-transform duration-150 hover:-translate-y-0.5"
                )}
              >
                {workspaceHref ? "Go to workspace" : "Try live demo"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <a
                href="#roles"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "rounded-[4px]")}
              >
                Explore 5 user roles
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <p className="tabular-nums-data font-heading text-2xl font-bold text-foreground">
                  100%
                </p>
                <p className="text-xs text-muted-foreground">Atomic bed locks</p>
              </div>
              <div>
                <p className="tabular-nums-data font-heading text-2xl font-bold text-foreground">
                  ₹0
                </p>
                <p className="text-xs text-muted-foreground">Deposit leakage</p>
              </div>
              <div>
                <p className="tabular-nums-data font-heading text-2xl font-bold text-foreground">
                  5 roles
                </p>
                <p className="text-xs text-muted-foreground">RBAC-enforced UI</p>
              </div>
            </div>
          </div>

          {/* Interactive Register Preview Card */}
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 lg:col-span-6">
            <div className="rounded-[8px] border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-navy text-brass">
                    <KeyRound className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-semibold text-foreground">
                      Sunrise Boys PG, Noida
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Live occupancy &amp; ledger snapshot
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-status-success/10 px-2.5 py-0.5 text-[11px] font-medium text-status-success">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-success" />
                  Synced
                </span>
              </div>

              {/* Mini Occupancy Grid */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Floor 1 · Key-board</span>
                  <span className="tabular-nums-data font-medium text-foreground">
                    3 / 4 sellable
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[6px] border border-border bg-background/60 p-3 transition-colors hover:border-navy/40">
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums-data text-xs font-semibold">A-101-A</span>
                      <span className="rounded-[4px] bg-status-success/15 px-1.5 py-0.5 text-[10px] font-medium text-status-success">
                        Occupied
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">Aarav Sharma</p>
                    <p className="tabular-nums-data mt-0.5 text-xs font-medium text-foreground">
                      ₹9,500 / mo
                    </p>
                  </div>

                  <div className="rounded-[6px] border border-dashed border-brass/50 bg-brass/5 p-3 transition-colors hover:border-brass">
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums-data text-xs font-semibold">A-101-B</span>
                      <span className="rounded-[4px] bg-brass/15 px-1.5 py-0.5 text-[10px] font-medium text-brass">
                        Vacant
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">Ready for check-in</p>
                    <p className="tabular-nums-data mt-0.5 text-xs font-medium text-foreground">
                      ₹9,500 / mo
                    </p>
                  </div>

                  <div className="rounded-[6px] border border-border bg-background/60 p-3 transition-colors hover:border-navy/40">
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums-data text-xs font-semibold">A-102-A</span>
                      <span className="rounded-[4px] bg-status-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-status-warning">
                        Notice
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">Exit 15 Dec 2026</p>
                    <p className="tabular-nums-data mt-0.5 text-xs font-medium text-foreground">
                      Deposit: ₹10,000
                    </p>
                  </div>

                  <div className="rounded-[6px] border border-border bg-muted/50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums-data text-xs font-semibold">A-102-B</span>
                      <span className="rounded-[4px] bg-status-danger/15 px-1.5 py-0.5 text-[10px] font-medium text-status-danger">
                        Blocked
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">Plumbing repair</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Excluded from sellable</p>
                  </div>
                </div>
              </div>

              {/* Mini Ledger Strip */}
              <div className="mt-4 rounded-[6px] border border-border bg-navy px-3.5 py-3 text-white">
                <div className="flex items-center justify-between text-xs">
                  <span className="tabular-nums-data text-white/75">
                    INV-SBP-NOI-202612-0001
                  </span>
                  <span className="rounded-[4px] bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    PAID · RCP-0001
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-xs text-white/80">December prorated rent</span>
                  <span className="tabular-nums-data font-heading text-base font-semibold text-brass">
                    ₹9,500.00
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brass">
            Core capabilities
          </p>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Built for financial accuracy and zero-friction daily ops
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Every workflow is backed by server-side validation, audit logs, and role-based
            permissions.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="group rounded-[8px] border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-navy/35 hover:shadow-sm"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-navy/5 text-navy transition-colors group-hover:bg-navy group-hover:text-brass">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Role-Scoped Access Preview */}
      <section id="roles" className="border-y border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-brass">
                Least-privilege RBAC
              </p>
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Every team member sees only what they need
              </h2>
              <p className="text-sm text-muted-foreground">
                Select a role below to preview its permissions and test it in the live demo.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {ROLE_PREVIEWS.map((item, idx) => {
                const isActive = idx === activeRoleIndex;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => setActiveRoleIndex(idx)}
                    className={cn(
                      "rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-all",
                      isActive
                        ? "border-navy bg-navy text-white shadow-xs"
                        : "border-border bg-background text-foreground hover:border-navy/40"
                    )}
                  >
                    {item.role}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 rounded-[8px] border border-border bg-background/60 p-6 transition-all">
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-navy text-brass">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-lg font-semibold text-foreground">
                      {activeRole.role}
                    </h3>
                    <span className="rounded-[4px] bg-brass/15 px-2 py-0.5 text-[11px] font-medium text-brass">
                      {activeRole.badge}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">{activeRole.email}</p>
                </div>
              </div>

              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-[4px]")}
              >
                Sign in as {activeRole.role}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">{activeRole.summary}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {activeRole.modules.map((mod) => (
                <span
                  key={mod}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
                  {mod}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brass">Workflow</p>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            From empty beds to reconciled collections in three steps
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-[8px] border border-border bg-surface p-5"
            >
              <span className="tabular-nums-data font-heading text-2xl font-bold text-brass">
                {item.step}
              </span>
              <h3 className="mt-2 font-heading text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-brass" />
            <span className="font-heading font-semibold text-foreground">Roomkeep</span>
            <span>· Hostel &amp; PG Operations Register</span>
          </div>
          <div className="flex items-center gap-4">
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
