"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  KeyRound,
  Lock,
  Printer,
  ShieldCheck,
} from "lucide-react";
import {
  BackgroundBeams,
  BlurText,
  NumberTicker,
  Reveal,
  SpotlightCard,
} from "@/components/ui/animated";
import { CloudShader } from "@/components/ui/cloud-shader";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingPageProps {
  workspaceHref?: string | null;
}

type PreviewTab = "tour" | "occupancy" | "billing" | "payments" | "expenses";

const PREVIEW_TABS: {
  id: PreviewTab;
  label: string;
  route: string;
  src: string;
  alt: string;
  unoptimized?: boolean;
}[] = [
  {
    id: "tour",
    label: "Live tour",
    route: "/dashboard",
    src: "/media/roomkeep-tour.gif",
    alt: "Animated walkthrough of Roomkeep Dashboard, Rooms, Billing, Payments, and Expenses",
    unoptimized: true,
  },
  {
    id: "occupancy",
    label: "Rooms & beds",
    route: "/rooms",
    src: "/media/screen-rooms.png",
    alt: "Roomkeep Rooms and beds occupancy board",
  },
  {
    id: "billing",
    label: "Billing",
    route: "/billing",
    src: "/media/screen-billing.png",
    alt: "Roomkeep Monthly billing and prorated invoices",
  },
  {
    id: "payments",
    label: "Payments",
    route: "/payments",
    src: "/media/screen-payments.png",
    alt: "Roomkeep Payments and receipt register",
  },
  {
    id: "expenses",
    label: "Expenses",
    route: "/expenses",
    src: "/media/screen-expenses.png",
    alt: "Roomkeep Expenses and net cash-flow dashboard",
  },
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
      "Dedicated repair queue with status transitions and internal comments, with zero access to resident KYC or financial records.",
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
  const [previewTab, setPreviewTab] = useState<PreviewTab>("tour");
  const [activeRoleIdx, setActiveRoleIdx] = useState(0);

  const currentTabMeta = PREVIEW_TABS.find((t) => t.id === previewTab) ?? PREVIEW_TABS[0];
  const activeRole = ROLE_MATRICES[activeRoleIdx];

  return (
    <div className="min-h-screen bg-surface text-foreground">
      {/* Top Navigation (blended directly over hero CloudShader) */}
      <header className="absolute inset-x-0 top-0 z-30">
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
            <a
              href="https://github.com/agrim08/roomkeep-assignment"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Roomkeep GitHub repository"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-1.5 rounded-[6px] text-foreground/80 hover:bg-navy/5 hover:text-foreground"
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              <span className="hidden sm:inline">GitHub</span>
            </a>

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
        className="relative overflow-hidden border-b border-border/80 bg-surface pt-32 pb-24 lg:pt-36 lg:pb-32"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <CloudShader speed={0.55} className="opacity-95" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-surface" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="animate-rk-blur-in font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
              Hostel &amp; PG Operations Register
            </p>
            <h1 className="mt-4 font-heading text-4xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
              <BlurText text="Financial-grade operations for hostels and PGs." />
            </h1>
            <p
              style={{ animationDelay: "220ms" }}
              className="animate-rk-blur-in mx-auto mt-5 max-w-2xl text-base leading-[1.65] text-muted-foreground sm:text-[18px]"
            >
              Replace fragmented spreadsheets with atomic bed allocation, prorated monthly billing,
              print-ready payment receipts, and strict deposit settlements.
            </p>

            <div
              style={{ animationDelay: "320ms" }}
              className="animate-rk-blur-in mt-8 flex flex-wrap items-center justify-center gap-3"
            >
              <Link
                href={workspaceHref ?? "/login"}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group relative h-11 overflow-hidden rounded-[6px] px-5 transition-transform duration-150 hover:-translate-y-0.5"
                )}
              >
                <span
                  aria-hidden="true"
                  className="animate-rk-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                />
                <span className="relative z-10 inline-flex items-center">
                  {workspaceHref ? "Go to workspace" : "Launch live demo"}
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </span>
              </Link>
              <a
                href="#architecture"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 rounded-[6px] bg-surface/80 px-5 backdrop-blur-xs"
                )}
              >
                How it works
              </a>
            </div>
          </div>

          {/* Interactive Framed Product Preview */}
          <div className="mx-auto mt-12 max-w-[840px] animate-in fade-in slide-in-from-bottom-4 duration-700 lg:mt-14">
            <div className="relative overflow-hidden rounded-[10px] border border-border bg-surface shadow-[0_24px_64px_-16px_rgba(14,27,44,0.14)]">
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

                <div className="flex flex-wrap items-center gap-1 rounded-[6px] border border-border/80 bg-surface p-0.5">
                  {PREVIEW_TABS.map((tab) => {
                    const active = tab.id === previewTab;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
                          active
                            ? "bg-navy text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {tab.id === "tour" ? (
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              active ? "animate-pulse bg-emerald-400" : "bg-brass"
                            )}
                          />
                        ) : null}
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Real App Screenshot / Walkthrough GIF Canvas */}
              <div className="relative bg-[#0e1b2c]">
                <Image
                  key={currentTabMeta.id}
                  src={currentTabMeta.src}
                  alt={currentTabMeta.alt}
                  width={1360}
                  height={860}
                  unoptimized={currentTabMeta.unoptimized}
                  priority={currentTabMeta.id === "tour"}
                  className="block h-auto w-full animate-in fade-in duration-300"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Asymmetric Bento Grid on Warm Slate Canvas */}
      <section id="architecture" className="border-b border-border/80 bg-background py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <Reveal>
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
          </Reveal>

          <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bento 1: Wide */}
            <Reveal delayMs={60} className="lg:col-span-7">
              <SpotlightCard className="h-full p-7 sm:p-8">
                <div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Concurrency-safe bed allocation
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                    A partial unique constraint on active stays ensures only one check-in succeeds
                    under parallel requests, preventing race-condition double bookings.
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
              </SpotlightCard>
            </Reveal>

            {/* Bento 2: Narrow */}
            <Reveal delayMs={120} className="lg:col-span-5">
              <SpotlightCard className="h-full p-7 sm:p-8">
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
              </SpotlightCard>
            </Reveal>

            {/* Bento 3: Narrow */}
            <Reveal delayMs={180} className="lg:col-span-5">
              <SpotlightCard className="h-full p-7 sm:p-8">
                <div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Printable receipts &amp; reversals
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Record UPI, cash, or bank payments with idempotency keys. Print clean receipts
                    or reverse errors cleanly as Owner.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between rounded-[6px] border border-border bg-[#f8fafc] p-4">
                  <div>
                    <p className="tabular-nums-data font-mono text-xs font-semibold text-foreground">
                      RCP-SBP-NOI-202612-0001
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      UPI · ₹9,500.00 · Recorded
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground">
                    <Printer className="h-3.5 w-3.5 text-brass" />
                    Print view
                  </span>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Bento 4: Wide */}
            <Reveal delayMs={240} className="lg:col-span-7">
              <SpotlightCard className="h-full p-7 sm:p-8">
                <div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Expenses, net cash flow &amp; CSV portability
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                    Track property operating expenses alongside rent collections, keeping refundable
                    deposits out of revenue, and export formula-safe CSVs anytime.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-3 rounded-[6px] border border-border bg-[#f8fafc] p-4">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Collections</p>
                    <p className="mt-1 font-heading text-lg font-semibold text-foreground">
                      <NumberTicker value={142500} prefix="₹" />
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Expenses</p>
                    <p className="mt-1 font-heading text-lg font-semibold text-foreground">
                      <NumberTicker value={38400} prefix="₹" />
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Net cash flow</p>
                    <p className="mt-1 font-heading text-lg font-semibold text-status-success">
                      <NumberTicker value={104100} prefix="₹" />
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Section 3: High-Contrast Dark Precision Band (Neon / Resend + Aceternity BackgroundBeams) */}
      <section
        id="roles"
        className="relative overflow-hidden border-b border-white/10 bg-[#0b121c] py-24 text-white lg:py-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px]"
        />
        <BackgroundBeams />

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
            {/* iPhone Device Frame with Dynamic Island */}
            <Reveal className="lg:col-span-5">
              <div className="relative mx-auto max-w-[300px] transition-transform duration-300 hover:-translate-y-1">
                {/* Side hardware buttons */}
                <span
                  aria-hidden="true"
                  className="absolute top-24 -left-[3px] h-7 w-[3px] rounded-l-full bg-slate-600/80"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-36 -left-[3px] h-11 w-[3px] rounded-l-full bg-slate-600/80"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-50 -left-[3px] h-11 w-[3px] rounded-l-full bg-slate-600/80"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-36 -right-[3px] h-16 w-[3px] rounded-r-full bg-slate-600/80"
                />

                {/* Titanium Bezel */}
                <div className="rounded-[44px] border border-slate-700/60 bg-[#0d141f] p-[9px] shadow-[0_28px_70px_-18px_rgba(14,27,44,0.34)] ring-1 ring-white/10">
                  <div className="overflow-hidden rounded-[35px] bg-surface">
                    {/* Status Bar + Dynamic Island */}
                    <div className="flex items-center justify-between bg-surface px-5 pt-2.5 pb-1.5">
                      <span className="tabular-nums-data text-[10px] font-semibold text-foreground">
                        9:41
                      </span>
                      <div className="flex h-[20px] w-[76px] items-center justify-end rounded-full bg-[#090d14] pr-2 shadow-inner">
                        <span className="h-2 w-2 rounded-full bg-[#132036] ring-1 ring-white/10" />
                      </div>
                      <div className="flex items-center gap-1 text-foreground">
                        <span className="inline-flex items-end gap-[1.5px]">
                          <span className="h-1 w-[2px] rounded-full bg-foreground" />
                          <span className="h-1.5 w-[2px] rounded-full bg-foreground" />
                          <span className="h-2 w-[2px] rounded-full bg-foreground" />
                          <span className="h-2.5 w-[2px] rounded-full bg-foreground" />
                        </span>
                        <span className="ml-0.5 inline-flex h-[10px] w-[18px] items-center rounded-[2.5px] border border-foreground/50 p-[1.5px]">
                          <span className="h-full w-3/4 rounded-[1px] bg-foreground" />
                        </span>
                      </div>
                    </div>

                    <Image
                      src="/media/screen-portal.png"
                      alt="Roomkeep Resident Portal on iPhone showing stay details, paid receipt, complaint, and notice bell"
                      width={430}
                      height={820}
                      className="block h-auto w-full"
                    />

                    {/* iOS Home Indicator */}
                    <div className="flex justify-center bg-[#f4f6f9] py-2">
                      <span className="h-1 w-24 rounded-full bg-foreground/20" />
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={100} className="lg:col-span-7">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
                Resident self-service
              </p>
              <h2 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
                Transparent records for residents, fewer pings for wardens.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                Residents sign into a mobile-first portal scoped strictly to their own
                stay, eliminating receipt requests, balance confusion, and lost repair complaints.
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
            </Reveal>
          </div>
        </div>
      </section>

      {/* Section 5: Dark Precision Closing CTA & Footer */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#0b121c] py-24 text-white lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px]"
        />
        <BackgroundBeams />

        <Reveal className="relative mx-auto max-w-3xl px-4 text-center sm:px-8">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brass">
            Ready to test
          </p>
          <h2 className="mt-3 font-heading text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">
            Inspect the live hostel register.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-slate-400">
            Sign in with any of the five pre-seeded roles to test multi-property switching, billing
            runs, receipts, expenses, and RBAC enforcement.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={workspaceHref ?? "/login"}
              className="group relative inline-flex h-11 items-center justify-center overflow-hidden rounded-[6px] bg-white px-6 text-sm font-medium text-navy transition-transform duration-150 hover:-translate-y-0.5 hover:bg-slate-100"
            >
              <span
                aria-hidden="true"
                className="animate-rk-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-navy/10 to-transparent"
              />
              <span className="relative z-10 inline-flex items-center">
                {workspaceHref ? "Open workspace" : "Open demo login"}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </Link>
            <span className="rounded-[4px] border border-white/15 bg-white/[0.05] px-2.5 py-1.5 font-mono text-xs text-slate-300">
              Demo password: Password123!
            </span>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/10 bg-[#080d15] py-10 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-brass" />
            <span className="font-heading font-semibold text-white">Roomkeep</span>
            <span>· Hostel &amp; PG Operations Register</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span>Next.js 16 · Prisma · PostgreSQL · Auth.js</span>
            <Link href="/login" className="font-medium text-white hover:underline">
              Sign in →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
