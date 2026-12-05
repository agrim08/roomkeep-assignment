# Roomkeep: Hostel Management App (Assessment MVP PRD)
 
**Version:** 1.0 (MVP cut of the v0.1 research PRD) | **Deadline:** 7 Dec 2026, 10:00 IST
**Status:** This document is the single source of truth for the build. If it is not in section 3 (In scope), it is not built.
 
> "Roomkeep" is a working name. Rename freely.
 
---
 
## 1. Goal
 
A working, deployed, full-stack Next.js app that lets a small private hostel or PG run its daily money and bed operations from check-in to checkout, with a self-service portal for residents.
 
**The one-sentence promise:** *one trustworthy record of who sleeps in which bed, what they owe, and what they have paid.*
 
**What the assessment grades, and where this PRD answers it**
 
| Criterion | Our answer |
|---|---|
| Functional product, not a prototype | Real Postgres, real auth, real transactions, deployed |
| AI-assisted development in phases | 8 phases in section 14, each a Cursor prompt, each committed in chunks, logged in `docs/AI_WORKFLOW.md` |
| UI/UX quality and consistency | One design system (section 11), shared components, loading/empty/error states everywhere |
| Testing and edge cases | Section 12: concurrency, proration, idempotency, tenant isolation, permissions |
| Code quality and structure | Layered server (route, service, db), feature-modular frontend, shared Zod schemas |
 
## 2. Users and roles
 
| Role | Who | Can do |
|---|---|---|
| `OWNER` | Hostel owner | Everything, including staff, adjustments, reversals, voids, audit log |
| `ADMIN` | Manager / warden | Residents, rooms and beds, allocation, transfer, checkout (prepare settlement), billing runs, record payments, complaints, announcements |
| `ACCOUNTANT` | Finance person | Invoices, payments, expenses, finalize settlements |
| `MAINTENANCE` | Repair staff | See and update only complaints assigned to them |
| `RESIDENT` | Tenant | Own room, ledger, invoices, receipts, complaints, announcements |
 
Rules: deny by default. Every request is checked for (a) authenticated and active user, (b) role permission, (c) property scope, (d) record ownership where relevant. Cross-property or cross-resident access returns `404`, not `403`, so existence is not leaked.
 
## 3. In scope (MVP)
 
Mapped to the research PRD's FR numbers. Priority: **P0** must ship, **P1** ship if P0 is solid, **P2** stretch.
 
| # | Feature | FR | Pri | Notes |
|---|---|---|---|---|
| 1 | Auth, sessions, role guards, revoke access | FR-14 | P0 | Credentials login, DB-checked `isActive` on every request |
| 2 | Properties (org has many) and property switcher | FR-01 | P0 | Archive, never delete. Two seeded properties prove isolation |
| 3 | Rooms and beds (create, edit, block/unblock) | FR-02 | P0 | Occupancy is derived, never stored |
| 4 | Residents (profile, emergency contact, ID type + last 4) | FR-04 | P0 | No document uploads |
| 5 | Check-in = create stay in a bed, collect deposit | FR-03, 06 | P0 | Atomic, DB-enforced single active stay per bed and per resident |
| 6 | Transfer between beds | FR-03 | P0 | Atomic, rent snapshot changes from transfer date |
| 7 | Monthly invoice run, prorated by days, idempotent | FR-07 | P0 | Integer paise, unique per resident per period |
| 8 | Record offline payments, partial, FIFO allocation | FR-08 | P0 | Cash, UPI (manual ref), bank transfer. Idempotency-Key |
| 9 | Resident ledger and printable receipt | FR-09 | P0 | Ledger is derived from invoices, payments, deposit entries |
| 10 | Notice, checkout and deposit settlement | FR-10 | P0 | Draft by ADMIN, finalized by OWNER/ACCOUNTANT |
| 11 | Complaints with assignment and timeline | FR-12 | P0 | Open, In progress, Resolved, Closed, Reopened |
| 12 | Dashboard: occupancy, dues, arrivals, departures, tickets | FR-16 | P0 | Counts drill down to filtered lists |
| 13 | Resident portal | FR-15 | P0 | Mobile-first |
| 14 | Audit log (write + owner viewer) | NFR | P0 | Sensitive actions only |
| 15 | Expenses and finance summary | FR-11 | P1 | Deposits never counted as income |
| 16 | Announcements (notice board) | FR-13 | P1 | In-app only |
| 17 | Staff management (create, role, properties, deactivate) | FR-14 | P1 | Needed by #1 for demo; UI can be minimal |
| 18 | CSV export (payments, dues) | FR-16 | P1 | |
| 19 | Global search (resident name, phone, room) | UX | P1 | |
| 20 | CSV resident import with dry-run preview | FR-05 | P2 | Only if everything else is green |
 
## 4. Out of scope (do not build, do not "just add")
 
Online payment gateway (UPI/cards), KYC/Aadhaar, file or photo uploads, email/WhatsApp/SMS sending, reservations and holds, late fees, discounts, semester/quarterly billing, notice-period policy engine, provider reconciliation, attendance, leave, gate passes, visitors, mess, guardian portal, health and welfare, assets, housekeeping, platform subscriptions and super admin, offline mode, i18n, dark mode, native apps, PDF generation (receipts are print-styled pages), AI features.
 
If a requirement seems to need one of these, write it under "Known limitations" in the README instead.
 
## 5. Core domain rules
 
1. **Money** is integer **paise** everywhere (`Int`/`BigInt`). Format only at the UI edge with `Intl.NumberFormat('en-IN', {style:'currency', currency:'INR'})`.
2. **Dates**: business dates (`checkInDate`, `period`, `dueDate`) are date-only (`@db.Date`, `YYYY-MM-DD`, Asia/Kolkata). Event times are `timestamptz`.
3. **Occupancy is derived.** A bed is occupied iff it has an `ACTIVE` stay. Bed status field only holds `AVAILABLE` or `BLOCKED`. Sellable beds = not blocked. Physical capacity and sellable capacity are reported separately.
4. **One active stay per bed and per resident**, enforced by partial unique indexes in a raw-SQL migration (not only in app code).
5. **Append, never edit, financial history.** Invoices are voided (owner, with reason) or corrected with an adjustment line. Payments are reversed (owner, with reason), never deleted.
6. **Deposits are a liability, not revenue.** Tracked in `DepositEntry`, excluded from income reports.
7. **Resident status:** `ACTIVE` (has an active stay), `FORMER` (checked out), `PENDING` (created, not yet in a bed).
 
### 5.1 Proration
 
For period P with first day F and last day L, for every stay overlapping [F, L]:
 
```
days  = min(L, stay.endDate ?? L) - max(F, stay.startDate) + 1
line  = round(stay.monthlyRent * days / daysInMonth(P))    // half up, in paise
```
 
- One invoice per resident per period; lines are per stay segment (so a transfer inside an un-invoiced month yields two rent lines).
- Billing in advance. Rerunning a period creates only missing invoices and reports `created` and `skipped`.
- If a stay changes after the invoice is issued (mid-month exit or transfer), the issued invoice is **not** rewritten. The owner adds an `ADJUSTMENT` line with a reason. This is a documented limitation, not a bug.
- `dueDate = period start + property.dueDaysAfterPeriodStart` (default 5).
 
### 5.2 Payments
 
- Methods: `CASH`, `UPI`, `BANK_TRANSFER` (plus system-only `DEPOSIT_ADJUSTMENT` used by checkout).
- Recording a payment for a resident auto-allocates **oldest due first** across open invoices, or to one chosen invoice.
- `amount` must be > 0 and <= total outstanding. Overpayment returns `422 OVERPAYMENT`.
- `Idempotency-Key` header required on `POST /payments`. Replaying the same key + same body returns the original response with `Idempotent-Replay: true`. Same key, different body returns `409 IDEMPOTENCY_KEY_REUSED`.
- Invoice status is **derived**: `ISSUED`, `PARTIALLY_PAID`, `PAID`, `VOID`. "Overdue" = not paid/void and `dueDate < today`.
 
### 5.3 Checkout and settlement
 
```
refundable = depositHeld - sum(deductions) - duesAdjustedAgainstDeposit
```
 
- ADMIN prepares a **DRAFT** settlement: itemised deductions (label, amount, reason). Notice date and expected exit date are recorded on the stay.
- If outstanding dues exist, the draft must either have them paid first or choose "adjust dues against deposit" (creates a `DEPOSIT_ADJUSTMENT` payment, capped by deposit).
- OWNER or ACCOUNTANT **FINALIZES**: records the refund (`DepositEntry`), ends the stay (`endDate`), releases the bed, marks the resident `FORMER`, all in one transaction.
- `refundable` can never be negative and a settlement can be finalized **once** (`UNIQUE(stayId)`).
- Reference check: deposit 10,000 with 2,000 authorised deductions gives 8,000 refundable.
 
## 6. Data model (Prisma outline)
 
Money fields are `Int` paise. All tenant tables carry `organizationId`, and property-scoped tables also carry `propertyId`.
 
```
Organization(id, name)
Property(id, organizationId, name, code, address, dueDaysAfterPeriodStart=5,
         invoiceSeq, receiptSeq, archivedAt)
User(id, organizationId, email@unique, name, passwordHash, role, isActive)
StaffProperty(userId, propertyId)                 // staff scope; OWNER sees all
Room(id, propertyId, name, floor, type, monthlyRent)      // @@unique(propertyId,name)
Bed(id, roomId, propertyId, label, status AVAILABLE|BLOCKED, blockReason)
                                                  // @@unique(roomId,label)
Resident(id, organizationId, propertyId, userId?@unique, fullName, phone, email?,
         emergencyName, emergencyPhone, idType, idLast4, status)
Stay(id, residentId, bedId, propertyId, startDate, endDate?, monthlyRent,
     depositAmount, noticeDate?, expectedExitDate?, status ACTIVE|ENDED)
  // partial unique: (bedId) WHERE status='ACTIVE'; (residentId) WHERE status='ACTIVE'
Invoice(id, propertyId, residentId, period(Date, 1st of month), number@unique,
        dueDate, voidedAt?, voidReason?)          // @@unique(residentId, period)
InvoiceLine(id, invoiceId, stayId?, kind RENT|ADJUSTMENT, description, amount)
Payment(id, propertyId, residentId, amount, method, reference?, receivedOn,
        receiptNumber@unique, idempotencyKey@unique, requestHash,
        reversedAt?, reverseReason?, recordedById)
PaymentAllocation(id, paymentId, invoiceId, amount)
DepositEntry(id, stayId, type COLLECTED|DEDUCTED|REFUNDED|ADJUSTED_TO_DUES, amount,
             method?, note?, createdById)
Settlement(id, stayId@unique, status DRAFT|FINALIZED, depositHeld, duesAdjusted,
           totalDeductions, refundable, preparedById, finalizedById?, finalizedAt?)
SettlementLine(id, settlementId, label, amount, reason)
Complaint(id, propertyId, residentId, roomId?, category, title, description,
          priority, status, assignedToId?)
ComplaintEvent(id, complaintId, actorId, type, fromStatus?, toStatus?, note)  // immutable
Expense(id, propertyId, category, vendor?, amount, spentOn, note?, createdById)
Announcement(id, propertyId, title, body, audience ALL|RESIDENTS|STAFF, createdById)
AuditLog(id, organizationId, propertyId?, actorId, action, entityType, entityId,
         reason?, before Json?, after Json?, createdAt)
```
 
Indexes worth having: `Stay(propertyId,status)`, `Invoice(propertyId,period)`, `Payment(residentId)`, `Complaint(propertyId,status)`, `AuditLog(organizationId,createdAt)`.
 
## 7. API contract
 
Base path `/api/v1`. JSON only. Route handlers are thin: **parse, authorize, call service, respond.** No business logic in handlers.
 
### 7.1 Envelope
 
```jsonc
// success
{ "data": { ... } | [ ... ], "meta": { "page": 1, "pageSize": 20, "total": 134, "totalPages": 7 } }   // meta only on lists
 
// error (always this shape)
{ "error": { "code": "BED_OCCUPIED", "message": "Bed A-101/2 already has an active stay.",
             "details": [ { "field": "bedId", "message": "..." } ], "requestId": "req_ab12" } }
```
 
### 7.2 Status codes
 
| Code | Use |
|---|---|
| 200 / 201 / 204 | OK / created (with `Location`) / no body |
| 400 | Malformed JSON or query |
| 401 | Not authenticated or user deactivated |
| 403 | Authenticated, role lacks permission |
| 404 | Not found **or** not in your scope |
| 409 | State conflict: `BED_OCCUPIED`, `BED_BLOCKED`, `RESIDENT_ALREADY_HOUSED`, `INVOICE_EXISTS`, `SETTLEMENT_FINALIZED`, `IDEMPOTENCY_KEY_REUSED` |
| 422 | Validation or business-rule failure: `VALIDATION_ERROR`, `OVERPAYMENT`, `DUES_OUTSTANDING`, `REFUND_EXCEEDS_REFUNDABLE` |
| 500 | Unexpected. Log with `requestId`, never leak internals |
 
Lists accept `?page=1&pageSize=20&q=&sort=field:dir` plus resource filters. `pageSize` max 100.
Property scope comes from the `x-property-id` header (set by the frontend property switcher). The server verifies the user may access it.
 
### 7.3 Endpoints
 
| Area | Endpoint | Roles |
|---|---|---|
| Auth | `POST /api/auth/*` (Auth.js), `GET /api/v1/me` | any |
| Properties | `GET/POST /properties`, `PATCH /properties/:id`, `POST /properties/:id/archive` | OWNER |
| Rooms | `GET/POST /rooms`, `PATCH /rooms/:id` | ADMIN+ |
| Beds | `GET /beds` (filters: status, roomId, occupancy), `POST /rooms/:id/beds`, `PATCH /beds/:id`, `POST /beds/:id/block`, `POST /beds/:id/unblock` | ADMIN+ |
| Residents | `GET/POST /residents`, `GET/PATCH /residents/:id`, `GET /residents/:id/ledger` | ADMIN+ (ledger also ACCOUNTANT; resident own via `/me/*`) |
| Stays | `POST /stays` (check-in), `POST /stays/:id/transfer`, `POST /stays/:id/notice` | ADMIN+ |
| Billing | `POST /billing/runs` (`{period}`), `GET /invoices`, `GET /invoices/:id`, `POST /invoices/:id/adjustments`, `POST /invoices/:id/void` | run/list: ADMIN, ACCOUNTANT, OWNER; adjust/void: OWNER |
| Payments | `POST /payments` (Idempotency-Key), `GET /payments`, `GET /payments/:id`, `POST /payments/:id/reverse`, `GET /payments/export` | record: OWNER/ADMIN/ACCOUNTANT; reverse: OWNER |
| Settlements | `GET/PUT /stays/:id/settlement` (draft), `POST /stays/:id/settlement/finalize` | draft: ADMIN+; finalize: OWNER, ACCOUNTANT |
| Complaints | `GET/POST /complaints`, `GET /complaints/:id`, `POST /complaints/:id/assign`, `POST /complaints/:id/status`, `POST /complaints/:id/comments` | resident own; MAINTENANCE assigned; ADMIN+ |
| Expenses | `GET/POST /expenses`, `PATCH /expenses/:id`, `DELETE /expenses/:id` (owner) | OWNER, ACCOUNTANT |
| Reports | `GET /reports/finance-summary?month=`, `GET /reports/dues` (+`/export`) | OWNER, ACCOUNTANT, ADMIN (dues) |
| Dashboard | `GET /dashboard` | staff |
| Announcements | `GET/POST /announcements`, `DELETE /announcements/:id` | ADMIN+ write; all read |
| Staff | `GET/POST /staff`, `PATCH /staff/:id`, `POST /staff/:id/deactivate` | OWNER |
| Audit | `GET /audit-logs` | OWNER |
| Resident self | `GET /me/stay`, `GET /me/ledger`, `GET /me/invoices`, `GET /me/payments`, `GET/POST /me/complaints`, `GET /me/announcements` | RESIDENT |
| Health | `GET /health` | public |
 
## 8. Architecture and folder structure
 
```
roomkeep/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/                 # includes raw-SQL partial unique indexes
│  └─ seed.ts                     # 2 properties, ~40 beds, residents, invoices, payments
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (staff)/                 # layout = sidebar shell + property switcher
│  │  │  ├─ dashboard/ rooms/ residents/ residents/[id]/ billing/ payments/
│  │  │  ├─ expenses/ complaints/ announcements/ staff/ audit-log/
│  │  ├─ (resident)/portal/       # mobile-first layout
│  │  ├─ receipts/[id]/page.tsx   # print stylesheet
│  │  ├─ api/auth/[...nextauth]/route.ts
│  │  ├─ api/v1/**/route.ts       # thin handlers
│  │  ├─ layout.tsx  globals.css  error.tsx  not-found.tsx
│  ├─ features/                   # frontend modules (one per domain)
│  │  └─ <feature>/ { components/, hooks/, api.ts, types.ts, index.ts }
│  ├─ components/
│  │  ├─ ui/                      # shadcn primitives
│  │  ├─ layout/                  # AppShell, Sidebar, PropertySwitcher, PageHeader
│  │  └─ common/                  # DataTable, EmptyState, ErrorState, ConfirmDialog, Money, StatusBadge
│  ├─ server/
│  │  ├─ db.ts                    # Prisma singleton
│  │  ├─ auth/                    # config, getSessionUser, guards
│  │  ├─ policies/permissions.ts  # role -> permission map
│  │  ├─ http/                    # route() wrapper, ok()/created()/list(), AppError classes, idempotency
│  │  └─ services/                # properties, rooms, beds, residents, stays, billing,
│  │                              # payments, settlements, complaints, expenses, reports,
│  │                              # dashboard, announcements, staff, audit
│  ├─ schemas/                    # Zod, shared by API and forms (one file per domain)
│  ├─ lib/                        # money.ts, dates.ts, proration.ts, api-client.ts, query-keys.ts
│  └─ types/
├─ tests/ { unit/, integration/, e2e/, helpers/ }
├─ docs/ { PRD.md, AI_WORKFLOW.md, DECISIONS.md }
├─ AGENTS.md   .cursor/rules/*.mdc
├─ docker-compose.yml   .env.example   README.md
```
 
**Layering (strict):** `route.ts` → `services/*` → `db`. Services never import from `app/` or `features/`. Features never import from `server/`. Shared contracts live only in `schemas/` and `lib/`.
 
**Stack (fixed, do not swap):** Next.js (App Router) + TypeScript strict, Tailwind + shadcn/ui, Postgres + Prisma (Neon in prod, Docker locally), Auth.js (Credentials, JWT session), Zod, React Hook Form, TanStack Query, Vitest, Playwright, deployed on Vercel.
 
## 9. Key flows (acceptance criteria)
 
| Flow | Must be true |
|---|---|
| Check-in | Resident gets a bed, deposit recorded, bed shows occupied, billing starts from `startDate`. Two simultaneous check-ins to one bed: exactly one succeeds, other gets `409 BED_OCCUPIED` |
| Transfer | Old stay ends and new one starts atomically. If the new bed is taken or blocked, the old stay is untouched |
| Billing run | Dec 2026 run creates N invoices; running again creates 0 and reports N skipped. Mid-month joiner billed for remaining days only |
| Payment | 3,000 against a 5,000 invoice leaves 2,000 due and status `PARTIALLY_PAID`. Same Idempotency-Key twice yields one payment. 6,000 against 5,000 outstanding is rejected |
| Checkout | Cannot finalize with unpaid dues unless adjusted against deposit. Finalize twice returns `409`. Bed becomes available |
| Complaint | Resident files, admin assigns, maintenance moves to In progress/Resolved, resident reopens. Timeline preserved |
| Isolation | Staff of property A gets `404` on any property B resource. Resident gets `404` on another resident's ledger. Deactivated staff gets `401` on next request |
 
## 10. Screens
 
**Staff:** Dashboard, Rooms and beds (occupancy board), Residents (list, profile with ledger and stay history), Billing (run + invoices), Payments, Expenses, Complaints, Announcements, Staff, Audit log.
**Resident portal:** Home (room, balance due, last payment), Ledger and invoices, Complaints, Notices.
**Shared:** Login, receipt print view, 404, error page.
 
## 11. UI and UX
 
Direction: a **key-board** feel. Hostels run on key hooks, brass tags and register books, so the occupancy board is the memorable element and everything else stays quiet.
 
| Token | Value |
|---|---|
| Page background | `#EDF0F3` (cool slate) |
| Surface | `#FFFFFF` |
| Ink | `#14181F` |
| Navy (sidebar, primary button) | `#0E1B2C` |
| Brass (active nav marker, focus ring, bed tag accent) | `#A8741A` |
| Border | `#D5DAE1` |
| Status | success `#2F7D4F`, warning `#B7791F`, danger `#B42318`, info `#1F5FA8` |
 
Type: **Archivo** (semi-condensed, weight 600) for headings, **Public Sans** for UI and body, tabular numerals for all money and counts. Sentence case everywhere.
 
Rules:
- Radius varies by role: inputs 4px, tags 4px, panels 8px. No gradients, no glass, no heavy shadows, no emoji, no all-caps eyebrows, no "→" on buttons.
- Bed tile = a key tag: bed label, resident name or "Free", and a text status. State is never colour-only (label plus icon or pattern; blocked uses a hatch).
- Tables: dense, sticky header, right-aligned money, row click to detail. Filters in the URL.
- Buttons say what happens: "Record payment", "Finalize settlement". Toasts reuse the same verb.
- Every list has loading skeleton, empty state with a next action, and error state with retry. Forms keep input after failure and block double submit.
- Destructive or financial actions go through a confirm dialog that states the effect and amount.
- Responsive: staff app usable at 375px; resident portal designed mobile-first. Keyboard focus visible, labels on all inputs, WCAG AA contrast.
- Motion: only what answers an action (dialog, sheet, toast). Respect `prefers-reduced-motion`.
 
## 12. Testing
 
| Layer | Must cover |
|---|---|
| Unit (Vitest) | money formatting, proration (28/29/30/31-day months, leap Feb 2028, join and exit mid-month, same-day join/exit), settlement math, permission map, date helpers |
| Integration (Vitest + real Postgres) | concurrent check-in (5 parallel, 1 wins), transfer rollback, billing rerun idempotency, payment FIFO allocation, partial pay, overpay rejected, duplicate Idempotency-Key, reversal restores dues, settlement 10,000 - 2,000 = 8,000, double finalize, void invoice blocks payment |
| API contract | every route returns the envelope, correct status for 401/403/404/409/422, validation `details` populated |
| Security | cross-property 404, cross-resident 404, MAINTENANCE sees only assigned complaints, deactivated user 401, resident calling staff endpoint 403 |
| E2E (Playwright) | (1) admin: add resident, check in, board shows occupied; (2) billing run, partial payment, receipt; (3) checkout with settlement; (4) resident login sees only own data and files a complaint |
| Manual QA | 375px pass on every screen, keyboard-only pass on check-in, incognito pass on the live URL |
 
CI (GitHub Actions): typecheck, lint, unit + integration against a Postgres service container.
 
## 13. Non-functional
 
- Server-side validation on every input with Zod; never trust the client.
- Passwords hashed with bcrypt; secrets only in env; `.env.example` committed, `.env` ignored.
- Cookies: httpOnly, secure, sameSite=lax. Security headers via `next.config`.
- Pagination on every list; no unbounded queries.
- Audit entry for: check-in, transfer, checkout/settlement, payment record/reverse, invoice void/adjust, billing run, staff changes, property archive. Secrets never logged.
- `GET /api/v1/health` checks DB connectivity.
- Seed script is idempotent and safe to rerun; demo logins are listed in the README.
 
## 14. Phases and commit plan
 
Each phase ends deployed and green. Commit messages use Conventional Commits. Prompts for each phase are in `PROMPTS.md`.
 
| Phase | Output | Rough budget |
|---|---|---|
| 0 Foundation | Repo, tooling, CI, folder structure, design tokens, empty shell, **first Vercel deploy** | 2 h |
| 1 Data and auth | Prisma schema, migrations incl. partial indexes, seed, Auth.js, guards, `route()` wrapper, error model, `/me`, `/health` | 4 h |
| 2 Inventory | Properties, rooms, beds API + UI, occupancy board | 4 h |
| 3 Residents and stays | Residents, check-in, transfer, notice, concurrency tests | 5 h |
| 4 Billing and payments | Proration, billing run, invoices, payments, ledger, receipts | 6 h |
| 5 Checkout and finance | Settlement flow, expenses, finance summary, exports | 4 h |
| 6 Service desk and portal | Complaints, announcements, staff, resident portal | 4 h |
| 7 Dashboard, audit, polish | Dashboard, audit viewer, search, states, responsive pass, a11y pass | 4 h |
| 8 Hardening and submission | E2E, README, AI_WORKFLOW, demo data, incognito check, final deploy | 3 h |
 
**Cut order if time runs out (drop from the bottom):** P2 import, search, exports, announcements, expenses, audit viewer UI (keep audit writes), staff UI (seed staff instead). Never cut: concurrency safety, billing idempotency, payments, settlement, isolation tests.
 
## 15. Submission checklist
 
- [ ] Live URL works in an incognito window and on mobile
- [ ] Public GitHub repo, no secrets, `.env.example` present, commit history shows phases
- [ ] README: what it is, live link, demo logins for all 4 roles, setup steps, architecture note, known limitations
- [ ] `docs/AI_WORKFLOW.md` filled in (tools, phase prompts, what was corrected by hand)
- [ ] Seed data loaded in production, with an "Reset demo data" script documented
- [ ] CI green, tests passing, no console errors on main flows
- [ ] Submitted before 10:00 IST on 7 Dec (target: 08:00)
 
## 16. Known limitations (state these honestly in the README)
 
No online payments or notifications, no reservations, issued invoices are not auto-recalculated after mid-month changes (adjustment lines are used), receipts are print views not PDFs, ID document uploads are not supported, single currency (INR), JWT sessions rely on a per-request DB active check for revocation.
 