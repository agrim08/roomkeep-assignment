# Cursor prompts for Roomkeep

How to use: copy the repo kit into an empty folder (`docs/PRD.md`, `AGENTS.md`, `.cursor/rules/*`), open it in Cursor, use **Agent** mode with the strongest model available. Paste **Prompt 0** once, then one phase prompt at a time. After each phase: review the diff, run the checks, push, check the Vercel deploy, log in `docs/AI_WORKFLOW.md`.

Tip: start each phase in a **new chat** so context stays clean. The rules and PRD reload automatically.

---

## Prompt 0: Kickoff (paste once)

```
You are building "Roomkeep", a hostel management app, for a time-boxed technical assessment.
Read these files fully before doing anything: docs/PRD.md, AGENTS.md, and every file in .cursor/rules.

Ground rules:
1. docs/PRD.md is the single source of truth. Section 4 is out of scope and binding. If you think something is missing, tell me instead of adding it.
2. We work in the 9 phases in PRD section 14. Do ONLY the phase I name. Do not start the next one.
3. For every phase: first reply with a plan (files to create or change, tests to write, commit list). Wait for my "go". Then implement and commit in small chunks using Conventional Commits. Run `pnpm typecheck && pnpm lint && pnpm test` before every commit.
4. Follow the layering, API contract, folder structure and design system exactly as written. No new libraries without asking.
5. When a phase is done, print: what was built, what was tested, anything deviating from the PRD, and the commit list.

Confirm you have read everything by summarising, in 8 bullets, the architecture rules, API envelope, money/date rules and the UI direction. Then wait for the phase instruction.
```

---

## Phase 0: Foundation

```
Phase 0: Foundation. Plan first, then wait for "go".

Goal: an empty but production-shaped project, deployed.

Do:
- Scaffold Next.js (App Router, TypeScript strict, Tailwind, ESLint, src/ dir, pnpm). Add shadcn/ui and the primitives: button, input, label, select, textarea, dialog, sheet, dropdown-menu, table, badge, tabs, skeleton, sonner, form.
- Create the exact folder structure from PRD section 8 (empty folders with index files where useful).
- Implement design tokens from .cursor/rules/30-ui-design.mdc as CSS variables + Tailwind theme; load Archivo and Public Sans with next/font; tabular numerals utility.
- Build the shell only: AppShell, Sidebar, top bar placeholder, PageHeader, EmptyState, ErrorState, Money component, StatusBadge. A placeholder /dashboard page and /login page. 404 and error pages.
- Tooling: Prettier, ESLint strict, Husky + lint-staged (typecheck/lint on commit), Vitest config, Playwright config, docker-compose.yml (Postgres 16), .env.example, env validation with Zod (src/server/env.ts), GitHub Actions CI (typecheck, lint, test with a postgres service).
- lib: money.ts (paise <-> INR format) and dates.ts (date-only helpers, Asia/Kolkata) WITH unit tests.
- Init git, create the commit history in logical chunks, push to a public GitHub repo, connect Vercel and deploy.

Commits (suggested): chore: scaffold, chore: tooling and ci, feat(ui): design tokens and fonts, feat(ui): app shell and common components, feat(lib): money and dates with tests, docs: add PRD and cursor rules.
Done when: CI green, Vercel URL live showing the shell.
```

## Phase 1: Data and auth

```
Phase 1: Data and auth. Plan first, then wait for "go".

Goal: schema, migrations, seed, authentication, and the HTTP/service foundations every later phase reuses.

Do:
- Write prisma/schema.prisma exactly per PRD section 6. Create the initial migration, then a second raw-SQL migration adding the partial unique indexes: UNIQUE(bedId) WHERE status='ACTIVE' and UNIQUE(residentId) WHERE status='ACTIVE' on Stay. Add the indexes listed in the PRD.
- Seed (idempotent): 1 organization, 2 properties (e.g. "Sunrise Boys PG, Noida" and "Lakeview Girls Hostel, Greater Noida"), rooms and ~40 beds each, 1 owner, 1 admin, 1 accountant, 1 maintenance user, ~20 residents with realistic Indian names, active stays, a month of invoices, some payments. Print demo logins at the end.
- Auth.js v5 Credentials provider, bcrypt, JWT session containing userId/role/organizationId only.
- src/server/http: route() wrapper (requestId, auth, permission, property scope from x-property-id, Zod parsing, error mapping), ok/created/list helpers, AppError subclasses + error-codes.ts, idempotency helper.
- src/server/policies/permissions.ts role -> permission map from PRD sections 2 and 7.
- Routes: GET /api/v1/me, GET /api/v1/health.
- Login page wired to Auth.js with proper errors; middleware to redirect unauthenticated users; role-based redirect (staff -> /dashboard, resident -> /portal).
- Tests: permission map unit tests, route() wrapper contract tests (401, 403, 404, 422 envelope), deactivated user gets 401, property-scope check.

Commits: feat(db): schema and migrations, feat(db): partial unique indexes for active stays, feat(db): seed data, feat(auth): credentials login and session, feat(api): route wrapper and error model, feat(api): permissions policy, feat(api): me and health, test: auth and wrapper contract tests.
Done when: you can log in as each demo role locally and on Vercel, tests green.
```

## Phase 2: Inventory (properties, rooms, beds, board)

```
Phase 2: Inventory. Plan first, then wait for "go".

Do (API + services + tests first, then UI):
- Properties (OWNER): list, create, update, archive (never delete). Property switcher in the top bar, persisted in a cookie, sent as x-property-id.
- Rooms: list/create/update with name, floor, type, monthlyRent (paise). Unique (propertyId, name).
- Beds: list (filters: status, roomId, occupancy), create under a room, block/unblock with reason. Blocked beds can't be allocated. Occupancy derived from ACTIVE stay, never stored.
- Rooms & Beds page: the occupancy board. Rooms grouped by floor; each bed is a "key tag" tile (label, resident name or "Free", text status, hatch for blocked). Filters above, counts for physical vs sellable beds. Click a bed to open a side sheet (details, block/unblock, check-in shortcut placeholder).
- Tests: unique constraints, blocked-bed rules, cross-property 404, sellable vs physical counts.

Commits per layer: schemas, service+tests, routes, feature module (api/hooks), board UI, polish (loading/empty/error).
Done when: two seeded properties show different boards, switching works, isolation test green.
```

## Phase 3: Residents and stays

```
Phase 3: Residents and stays. Plan first, then wait for "go".

Do:
- Residents: list (search q, status filter, pagination), create (profile, emergency contact, ID type + last 4 only), view, edit. Also creates a RESIDENT login with a generated temporary password shown once.
- Stays: POST /stays (check-in) validates bed is sellable and free, resident has no active stay, records deposit as DepositEntry COLLECTED, snapshots monthlyRent, runs in a transaction, writes audit. POST /stays/:id/transfer ends the old stay and starts the new one atomically with an effective date and optional new rent. POST /stays/:id/notice stores notice date and expected exit date.
- UI: Residents list; resident profile (details, current stay, stay history); check-in dialog (pick available bed, start date, rent, deposit, rules acknowledged checkbox); transfer dialog; the bed sheet from Phase 2 now opens check-in.
- Tests (integration, real Postgres): 5 parallel check-ins to the same bed => exactly 1 success, others 409 BED_OCCUPIED; resident already housed => 409; transfer to occupied/blocked bed leaves old stay untouched; backdating needs OWNER/ADMIN; audit rows written.

Commits: schemas, residents service+tests, residents routes, stays service+tests (concurrency), stays routes, residents UI, check-in/transfer dialogs, polish.
Done when: concurrency and rollback tests pass and the board updates after check-in.
```

## Phase 4: Billing, payments, ledger, receipts

```
Phase 4: Billing and payments. Plan first, then wait for "go". This is the highest-risk phase; be rigorous.

Do:
- lib/proration.ts pure function per PRD 5.1 with table-driven unit tests FIRST (28/29/30/31-day months, leap Feb 2028, mid-month join, mid-month exit, same-day join/exit, transfer inside a month producing two lines).
- Billing run: POST /billing/runs {period}. Creates one invoice per resident per period with RENT lines per stay segment; sequential invoice number via property.invoiceSeq inside the transaction; dueDate from property setting. Re-run creates only missing invoices and returns {created, skipped}. Writes one audit entry.
- Invoices: list (filters: status, period, resident, overdue), detail, adjustment (OWNER, reason required), void (OWNER, reason required). Status derived, not stored.
- Payments: POST /payments with Idempotency-Key. Auto-allocate oldest due first or to a chosen invoice. Reject overpayment (422 OVERPAYMENT). Replay same key+body => original response with Idempotent-Replay: true; different body => 409. Receipt number via property.receiptSeq. POST /payments/:id/reverse (OWNER, reason) excludes it from sums and restores dues.
- Resident ledger: GET /residents/:id/ledger chronological charges, payments, deposit entries with running balance; must reconcile with invoices and payments.
- UI: Billing page (run dialog with preview counts, invoices table), Payments page (record payment dialog with live outstanding, method, reference), resident profile Ledger tab, printable receipt page /receipts/[id] with print stylesheet.
- Tests (integration): rerun idempotency, partial payment leaves correct dues, FIFO allocation across 3 invoices, overpayment rejected, duplicate key, reversal, void invoice cannot be paid, ledger equals invoices minus payments.

Commits: feat(lib): proration with tests, billing service+tests, billing routes, invoices adjust/void, payments service+tests, payments routes, ledger, billing UI, payments UI, receipt page.
Done when: a full cycle works: run, partial pay, full pay, receipt prints, all tests green.
```

## Phase 5: Checkout and finance

```
Phase 5: Checkout, settlement, expenses, finance summary. Plan first, then wait for "go".

Do:
- Settlement per PRD 5.3: GET/PUT /stays/:id/settlement for DRAFT (ADMIN+), itemised deductions with reason; dues handling (pay first or adjust against deposit via DEPOSIT_ADJUSTMENT payment, capped by deposit); POST /stays/:id/settlement/finalize (OWNER/ACCOUNTANT) in one transaction: refund DepositEntry, end stay, release bed, mark resident FORMER, audit. UNIQUE(stayId) prevents double finalize (409 SETTLEMENT_FINALIZED). Refundable never negative.
- UI: Checkout wizard on the resident profile (notice, dues review, deductions, summary with refundable, finalize with ConfirmDialog stating the amount).
- Expenses (OWNER/ACCOUNTANT): CRUD with category, vendor, amount, date; delete is OWNER only.
- Finance summary: month filter; collections, outstanding dues, expenses, net; deposits held shown separately and NOT counted as income. Dues report and payments report with CSV export.
- Tests: deposit 10,000 minus 2,000 deductions => 8,000 refundable; unpaid dues block finalize; adjust-against-deposit path; double finalize => 409; refund cannot exceed refundable; reports reconcile to transactions; deposits excluded from income.

Commits: settlement service+tests, settlement routes, checkout UI, expenses (service, routes, UI), reports service+tests, reports UI + CSV export.
Done when: a resident can be checked in, billed, paid, checked out and refunded end to end, and the bed is free again.
```

## Phase 6: Service desk and portal

```
Phase 6: Complaints, announcements, staff, resident portal. Plan first, then wait for "go".

Do:
- Complaints: resident creates (category, title, description, priority); ADMIN assigns to a MAINTENANCE user; status transitions OPEN -> IN_PROGRESS -> RESOLVED -> CLOSED, resident can REOPEN; every change is an immutable ComplaintEvent. MAINTENANCE sees only assigned complaints.
- Announcements: ADMIN+ create/delete, audience ALL|RESIDENTS|STAFF, shown on dashboard and portal.
- Staff (OWNER): create staff with role and property access, generate a temporary password, deactivate (takes effect on the next request).
- Resident portal (mobile-first): home (room, balance due, last payment), ledger and invoices with receipts, complaints list + new complaint form, notices. Uses only /me/* endpoints.
- Tests: transition rules, maintenance visibility, resident sees only own complaints/ledger (404 otherwise), deactivated staff gets 401, resident hitting staff endpoint gets 403.

Commits: complaints service+tests, complaints routes, complaints UI, announcements, staff, portal shell, portal pages, tests.
Done when: all four roles can log in and see only what they should.
```

## Phase 7: Dashboard, audit, polish

```
Phase 7: Dashboard, audit log, polish. Plan first, then wait for "go".

Do:
- GET /dashboard (one aggregated query set): physical vs sellable beds, occupied, available, occupancy %, check-ins this week, departures due (notices), overdue invoices count + amount, collections this month, open complaints by priority. Dashboard UI where every number links to the filtered list behind it. No decorative charts; at most one simple occupancy trend if time allows.
- Audit log viewer (OWNER): filter by action, entity, actor, date; shows before/after safely.
- Global search (resident name, phone, room) in the top bar.
- Consistency pass: every list has skeleton, empty and error states; confirm dialogs on financial actions; focus management in dialogs; toasts use the action verb.
- Responsive pass at 375/768/1280; keyboard-only pass on check-in and payment; contrast check; reduced motion.
- Review each screen against .cursor/rules/30-ui-design.mdc Do-not list and remove anything that reads as generic.

Commits: dashboard service+tests, dashboard UI, audit viewer, search, states pass, responsive pass, a11y pass.
Done when: dashboard counts match detail lists (tested) and the app feels like one product.
```

## Phase 8: Hardening and submission

```
Phase 8: Hardening and submission. Plan first, then wait for "go".

Do:
- Playwright: the 4 E2E flows from PRD section 12, stable selectors, run in CI against a seeded DB.
- Security pass: every route has a declared permission; env validation; security headers; no secrets in repo; rate-limit or lock-out basic login abuse if cheap; check that no response leaks password hashes.
- Error pass: force 500s and verify the envelope and the error page; verify the Prisma connection setup for Neon (pooled URL for runtime, direct URL for migrations).
- Production: `prisma migrate deploy` in the build, seed production once, add a documented "reset demo data" script.
- README: description, live link, demo logins (all roles), setup and test commands, architecture diagram (short), API conventions, known limitations (PRD section 16), screenshots.
- docs/AI_WORKFLOW.md and docs/DECISIONS.md completed.
- Final checks: incognito test of the live URL, mobile test, fresh clone runs with README steps only.

Commits: test(e2e) flows, chore(security) pass, chore(prod) deploy config, docs readme, docs ai-workflow.
Done when: the PRD section 15 checklist is fully ticked.
```

---

## Utility prompts

**Review a phase (use before pushing):**
```
Review the changes of this phase against docs/PRD.md and .cursor/rules. List: (1) deviations from the PRD, (2) layering violations, (3) missing tests for edge cases in PRD section 9/12, (4) UI states missing (loading/empty/error), (5) anything that reads as generic AI UI. Do not fix yet; list file and line for each.
```

**Fix a failing test properly:**
```
This test fails: <paste>. Find the root cause in the implementation, not the test. Explain it in two sentences, fix it, add a regression test, and commit as fix(<scope>): ...
```

**Stop scope creep:**
```
Stop. Check docs/PRD.md section 4. Revert anything added outside section 3 and tell me what you reverted.
```

**Design critique:**
```
Screenshot-review the <page> mentally against .cursor/rules/30-ui-design.mdc. Name the 3 weakest elements, the one thing to remove, and propose fixes that keep the existing tokens. Then apply them in one commit.
```
