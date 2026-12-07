# Roomkeep

> _One trustworthy record of who sleeps in which bed, what they owe, and what they have paid._

Roomkeep is a full-stack hostel and PG operations app built with Next.js (App Router), TypeScript, PostgreSQL, Prisma, Auth.js v5, Tailwind CSS, shadcn/ui, and TanStack Query.

- **Live URL:** https://roomkeep-assignment.vercel.app
- **Repository:** `https://github.com/agrim08/roomkeep-assignment`

![Roomkeep Walkthrough](public/media/roomkeep-tour.gif)

---

## Demo Logins

All seeded accounts share the password **`Password123!`** (and `/login` includes one-click demo quick-fill buttons). Production deploys automatically run migrations and seed demo accounts via `scripts/vercel-prepare.mjs`:

| Role          | Email                     | Scope & Capabilities                                                                                                                                                                                           |
| ------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OWNER`       | `owner@roomkeep.in`       | Full access across both properties (`Sunrise Boys PG, Noida` & `Lakeview Girls Hostel, Greater Noida`), billing adjustments/voids, payment reversals, settlement finalization, staff management, and audit log |
| `ADMIN`       | `admin@roomkeep.in`       | Scoped to **Sunrise Boys PG** — rooms/beds, residents, check-in, transfer, notice, billing runs, payments, draft settlements, complaints, announcements                                                        |
| `ACCOUNTANT`  | `accountant@roomkeep.in`  | Scoped to **Sunrise Boys PG** — billing, payments, CSV exports, resident ledgers, settlement finalization, expenses                                                                                            |
| `MAINTENANCE` | `maintenance@roomkeep.in` | Scoped to **Sunrise Boys PG** — sees and updates only complaints assigned to them                                                                                                                              |
| `RESIDENT`    | `resident@roomkeep.in`    | Self-service mobile-first `/portal` — own bed, balance due, advance credit, printable receipts, announcements, file/reopen complaints                                                                          |

---

## Updates Since Initial Submission

### What Was Added & Fixed

- **Production reliability & isolation:** Automated build-time `prisma migrate deploy` + `db:seed` (`scripts/vercel-prepare.mjs`), cold-start DB retry in Auth.js `authorize()`, and property-scoped `GET /api/v1/payments/[id]` so staff cannot access another property's receipts.
- **Concurrency & ledger invariants:** Added `SELECT ... FOR UPDATE` row locks + PostgreSQL partial unique indexes (`DepositEntry_active_refund_unique`, `Invoice_active_resident_period_unique`), batched single-transaction `runMonthlyBilling`, skipped redundant settlement draft saves, enabled re-billing after voiding an invoice, and replaced `422 OVERPAYMENT` with **advance payments** auto-applied FIFO to future invoices.
- **Validation, rate limiting & security:** Bounded billing periods (`[todayMonth - 12, todayMonth + 1]`), added relative IST date limits + Owner-only backdating (`> 7` days requires `OWNER`), capped money inputs below `INT4`, tightened CSV formula escaping (`\t`/`\r`), added IP + per-email login rate limiting, and configured CSP/HSTS headers.
- **Staff Invite/Revoke UI & Audit Log Viewer (`/staff`, `/audit-log`):** Owner-only staff creation, property assignment, immediate revocation/restoration, and searchable `before`/`after` audit trail inspection.
- **Bulk Resident CSV Import (`/residents`):** Client/server preview validation, intra-CSV and DB duplicate detection, single-transaction import of valid rows, downloadable **Sample CSV** / **Test w/ errors CSV**, and downloadable **Error report CSV**.
- **Expanded Verification:** Grew automated coverage from `49` tests (`7` suites) to **`67` tests (`11` suites)** covering parallel check-ins, parallel payments, parallel settlement finalization, parallel billing runs, validation bounds, staff/audit, and CSV import.

### Intentionally Deferred PRD Items (3)

- **Resident document upload & agreement (`FR-04`):** Omitted because Vercel serverless has no persistent local disk and no external object store (S3 / Vercel Blob) is provisioned for the demo.
- **Automated late fees/discounts & binary PDF files (`FR-07`, `FR-08`):** Explicit `ADJUSTMENT` invoice lines and browser-printable receipts (`/receipts/[id]` → Save as PDF) already cover both workflows without heavy PDF libraries or scheduled penalty crons.
- **Bed reservations or holds (`FR-03`):** Omitted to keep bed occupancy deterministic (`AVAILABLE` / `BLOCKED` vs. active `Stay` partial unique index) without temporary hold-expiry state.

---

## Key Features Implemented

- **Multi-property isolation & RBAC:** Property switcher (`x-property-id`), per-request DB `isActive` check, role → permission policy map, `404` isolation across properties (including receipts on `/api/v1/payments/[id]`), and Next.js 16 `proxy.ts` route protection.
- **Key-board occupancy board (`/rooms`):** Derived occupancy (`AVAILABLE` / `BLOCKED` on `Bed`; `OCCUPIED` derived from `ACTIVE` stays), physical vs. sellable capacity, URL-synced filters, and diagonal-hatched blocked beds.
- **Residents, atomic stays & CSV import (`/residents`, `/residents/[id]`):** Profile register, bulk resident CSV import with server-validated preview and downloadable error report CSV, atomic check-in with deposit collection, atomic bed transfer, and notice recording. Single active stay per bed and per resident enforced by PostgreSQL partial unique indexes (`Stay_active_bed_unique`, `Stay_active_resident_unique`).
- **Prorated billing, re-billing & advance credit (`/billing`, `/payments`, `/receipts/[id]`):**
  - Integer paise math, half-up day proration per stay segment, and single-transaction batched `runMonthlyBilling` (`createManyAndReturn` + `Resident FOR UPDATE` locks).
  - Partial unique index on active invoices (`WHERE "voidedAt" IS NULL`) allowing clean re-billing after voiding a period, plus adjustment bounds preventing negative or below-paid invoice totals.
  - Payments allocate oldest unpaid invoices first (FIFO) and store any excess as **resident advance credit** automatically applied to future billing runs; `Resident` row locking + in-transaction `Idempotency-Key` checks prevent concurrent `500` errors or double allocations.
- **Checkout & deposit settlement:** Itemised deductions, optional dues adjustment against deposit (`DEPOSIT_ADJUSTMENT`), `ADMIN+` draft, `OWNER`/`ACCOUNTANT` atomic finalization (`FOR UPDATE` row lock + partial unique index preventing duplicate `REFUNDED` deposit entries).
- **Expenses, announcements & CSV exports (`/expenses`, `/announcements`):** Property-scoped expense register with monthly net cash-flow summary, targeted announcements with unread notice bell, and formula-injection-escaped CSV exports across billing, payments, and expenses.
- **Staff access & audit log (`/staff`, `/audit-log`):** Owner-only staff invite, role/property reassignment, immediate access revocation/restoration, and filterable audit trail with `before`/`after` JSON diff inspection.
- **Complaints & resident portal (`/complaints`, `/portal`):** Immutable `ComplaintEvent` timeline, maintenance assignment, and mobile-first `/portal` with 40px+ touch targets.
- **Security & validation:** Bounded billing periods (`[todayMonth - 12, todayMonth + 1]`), Owner-gated backdating (`> 7` days requires `OWNER`, capped at `90` days), money upper bounds preventing `INT4` overflow, sliding-window login rate limiting, CSP/HSTS headers, and React XSS escaping.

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

**Test coverage (67 tests across 11 suites):**

- **Unit tests (51 across 4 suites):**
  - `money.test.ts` (17) — paise conversion & INR formatting edge cases.
  - `dates.test.ts` (12) — IST `todayIST()`, leap-year calendar validation, day/month arithmetic.
  - `proration.test.ts` (16) — table-driven proration cases across 28/29/30/31-day months, leap Feb 2028, mid-month join/exit, same-day stay, and transfers.
  - `validation.test.ts` (6) — billing period range bounds, extreme date/money caps, phone digit validation, sliding-window rate limiter, and CSV formula injection escaping.
- **Integration tests against real PostgreSQL (16 across 7 suites):**
  - `isolation.test.ts` (2) — cross-property `404` isolation (`ADMIN` vs `OWNER`, including `GET /api/v1/payments/[id]`).
  - `concurrent-checkin.test.ts` (1) — 5 parallel `checkIn()` calls to one bed: 1 wins, 4 fail with `409 BED_OCCUPIED`.
  - `payments.test.ts` (2) — partial payments, advance credit auto-applied to future invoices, `Idempotency-Key` replay/mismatch (`409`), and concurrent payments (same & different `Idempotency-Key`).
  - `settlement.test.ts` (2) — `10,000 - 2,000 = 8,000` refundable, bed released, `409 SETTLEMENT_FINALIZED` on double finalize, and concurrent finalize serialization without duplicate refund entries.
  - `billing.test.ts` (5) — re-billing after invoice void, negative/below-paid adjustment rejection, period range guard, non-Owner backdating `403` guard, and **3 concurrent `runMonthlyBilling()` calls** (1 created, 2 skipped, zero duplicates).
  - `staff-audit.test.ts` (2) — Owner staff invite, cross-org property guard, property reassignment, revoke/restore access, and audit log filtering.
  - `residents-import.test.ts` (2) — CSV parser (BOM, quoted commas/quotes), dry-run preview duplicate/validation detection, bulk commit of valid rows, and audit logging.

---

## Known Limitations

- **Offline payments & no external messaging:** No online payment gateway (UPI/card webhooks) and no email/WhatsApp/SMS sending.
- **No bed reservations or holds:** Check-in assigns an available bed immediately (`AVAILABLE` / `BLOCKED` states only).
- **Issued invoices keep adjustments explicit:** Mid-month exits or transfers after an invoice is issued do not silently rewrite invoice history; the owner adds an `ADJUSTMENT` line or voids & re-bills.
- **Print-view receipts:** Receipts render as print-styled pages (`/receipts/[id]`, printable to PDF via browser) rather than server-generated binary PDF attachments.
- **ID metadata only:** Stores KYC ID type + last 4 characters (binary document uploads/agreement signing are out of scope).
- **Single currency (INR):** Multi-currency conversion is out of scope.
