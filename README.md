# Roomkeep

> *One trustworthy record of who sleeps in which bed, what they owe, and what they have paid.*

Roomkeep is a full-stack hostel and PG operations app built with Next.js (App Router), TypeScript, PostgreSQL, Prisma, Auth.js v5, Tailwind CSS, shadcn/ui, and TanStack Query.

- **Live URL:** https://roomkeep-assignment.vercel.app
- **Repository:** `https://github.com/agrim08/roomkeep-assignment`

![Roomkeep Walkthrough](public/media/roomkeep-tour.gif)

---

## Demo Logins

All seeded accounts share the password **`Password123!`** (and `/login` includes one-click demo quick-fill buttons):

| Role | Email | Scope & Capabilities |
|---|---|---|
| `OWNER` | `owner@roomkeep.in` | Full access across both properties (`Sunrise Boys PG, Noida` & `Lakeview Girls Hostel, Greater Noida`), invoice adjustments/voids, payment reversals, settlement finalization |
| `ADMIN` | `admin@roomkeep.in` | Scoped to **Sunrise Boys PG** only — rooms/beds, residents, check-in, transfer, notice, billing runs, payments, draft settlements, complaints |
| `ACCOUNTANT` | `accountant@roomkeep.in` | Scoped to **Sunrise Boys PG** — billing, payments, resident ledgers, settlement finalization |
| `MAINTENANCE` | `maintenance@roomkeep.in` | Scoped to **Sunrise Boys PG** — sees and updates only complaints assigned to them |
| `RESIDENT` | `resident@roomkeep.in` | Self-service mobile-first `/portal` — own bed, balance due, printable receipts, file/reopen complaints |

---

## Key Features Implemented

- **Multi-property isolation & RBAC:** Property switcher (`x-property-id`), per-request DB `isActive` check, role → permission policy map, and `404` responses on any cross-property or cross-resident access.
- **Key-board occupancy board (`/rooms`):** Derived occupancy (`AVAILABLE` / `BLOCKED` on `Bed`; `OCCUPIED` derived from `ACTIVE` stays), physical vs. sellable capacity, URL-synced filters, and diagonal-hatched blocked beds.
- **Residents & atomic stays (`/residents`, `/residents/[id]`):** Profile register, atomic check-in with deposit collection, atomic bed transfer, and notice recording. Single active stay per bed and per resident enforced by raw-SQL partial unique indexes (`Stay_active_bed_unique`, `Stay_active_resident_unique`).
- **Prorated billing & FIFO payments (`/billing`, `/payments`, `/receipts/[id]`):** Integer paise math, half-up day proration per stay segment, idempotent monthly billing runs, `Idempotency-Key` payment deduplication (`409` on key reuse with different payload), `422 OVERPAYMENT` guard, append-only voids/reversals, derived resident ledger, and print-styled receipts.
- **Checkout & deposit settlement:** Itemised deductions, optional dues adjustment against deposit (`DEPOSIT_ADJUSTMENT`), `ADMIN+` draft, `OWNER`/`ACCOUNTANT` atomic finalization (`409 SETTLEMENT_FINALIZED` on double finalize).
- **Complaints & resident portal (`/complaints`, `/portal`):** Immutable `ComplaintEvent` timeline, maintenance assignment, mobile-first `/portal` with 40px+ touch targets.
- **Live dashboard (`/dashboard`):** Parallel aggregation of occupancy, outstanding/overdue dues, upcoming departures, recent arrivals, and active complaints with drill-down links.

---

## Architecture & Invariants

- **Strict server layering:** `src/app/api/v1/**/route.ts` (thin `route()` wrapper) → `src/server/services/*.service.ts` → `src/server/db.ts` (Prisma). Services never import from `app/` or `features/`; frontend features never import from `server/`.
- **API envelope:** Success `{ data, meta? }`; error `{ error: { code, message, details?, requestId } }`.
- **Money & dates:** All money is integer **paise** (`Int`), formatted only at the UI edge (`en-IN` INR). Business dates are date-only (`@db.Date`, `YYYY-MM-DD`, `Asia/Kolkata`); event timestamps use `timestamptz`.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Start local PostgreSQL 16 (Docker):**
   ```bash
   docker compose up -d
   ```
3. **Configure environment:**
   Copy `.env.example` to `.env.local` and set `DATABASE_URL` and `AUTH_SECRET` (32+ chars).
4. **Run migrations and seed demo data:**
   ```bash
   pnpm db:generate
   pnpm exec prisma migrate deploy
   pnpm db:seed
   ```
5. **Start the dev server:**
   ```bash
   pnpm dev
   ```
   Open `http://localhost:3000`.

### Reset Demo Data
To wipe and re-seed the demo database cleanly:
```bash
pnpm db:reset-demo
```

---

## Testing & Verification

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

**Test coverage (49 tests across 7 suites):**
- **Unit tests (45):** `money.test.ts` (17), `dates.test.ts` (12), `proration.test.ts` (16 table-driven cases covering 28/29/30/31-day months, leap Feb 2028, mid-month join/exit, same-day stay, and transfers).
- **Integration tests against real PostgreSQL (4):**
  - `isolation.test.ts` — cross-property `404` isolation (`ADMIN` vs `OWNER`).
  - `concurrent-checkin.test.ts` — 5 parallel `checkIn()` calls to one bed: 1 wins, 4 fail with `409 BED_OCCUPIED`.
  - `payments.test.ts` — partial payment, `422 OVERPAYMENT` rejection, `Idempotency-Key` replay, and `409 IDEMPOTENCY_KEY_REUSED`.
  - `settlement.test.ts` — `10,000 - 2,000 = 8,000` refundable, bed released, and `409 SETTLEMENT_FINALIZED` on double finalize.

---

## Known Limitations

- **Offline payments & no notifications:** No online payment gateway (UPI/card webhooks) and no email/WhatsApp/SMS sending.
- **No reservations or holds:** Check-in assigns an available bed immediately.
- **Issued invoices are immutable:** Mid-month exits or transfers after an invoice is issued do not auto-rewrite the invoice; the owner adds an `ADJUSTMENT` line with a reason.
- **Print-view receipts:** Receipts render as print-styled pages (`/receipts/[id]`), not downloadable PDF files.
- **ID metadata only:** Stores ID type + last 4 characters; document/photo uploads are out of scope.
- **Single currency (INR)** and **JWT revocation via per-request DB `isActive` check**.
- **Assessment scope cuts:** Expenses, finance summary, announcements, staff management UI, audit log viewer UI, CSV exports/imports, and Playwright E2E were omitted to keep the P0 core loop focused and thoroughly verified.
