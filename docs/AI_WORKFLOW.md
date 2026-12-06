# AI workflow log

Tools: Cursor (Agent mode, <model>), Claude (planning and PRD scoping).
Method: PRD first, rules in `.cursor/rules`, one phase per chat, plan then approval then small commits.

| Phase | Prompt summary | What the AI got right | What I corrected by hand | Commits |
|---|---|---|---|---|
| 0 Foundation | Scaffold Next.js, shadcn/ui, design tokens, shell, tooling/CI, money & date helpers | Folder structure, CSS tokens, Next.js layout, `money.ts` & `dates.ts` with 29 unit tests | Adjusted `not-found.tsx` and `TopBar.tsx` from Radix `asChild` to Base UI `render` prop; installed `pnpm` globally | `1856c0c`, `d5ade34`, `726dd3e`, `77b9b0e`, `20825bb` |
| 1 Data and auth | Prisma schema, partial unique indexes, seed, Auth.js v5, permissions, `route()` wrapper, `/me`, `/health`, login & portal | Full schema, raw-SQL partial indexes, idempotent seed (2 properties, 80 beds), `route()` overloads, Edge-safe middleware | Added function overloads to `route()` for strict `ctx` inference; ran migrations/seed against Docker Postgres on `127.0.0.1:5433`; skipped extra auth/wrapper tests per updated test scope | `c8d038c`, `8102aa0`, `39b772e`, `965005a`, `cb179f6`, `a39134b`, `29125b1` |
| 2 Inventory | TanStack Query, `api-client`, properties/rooms/beds services & endpoints, `PropertySwitcher`, trimmed `Sidebar`, `OccupancyBoard`, isolation test | Key-board bed tiles with `.bed-hatch`, URL-synced filters, derived occupancy, `404` cross-property isolation test | Fixed React 19 `set-state-in-effect` lint in `AppProviders`; replaced `window.location` with router callback in `api-client`; trimmed sidebar to P0 | `d5fbc37`, `60f09a5`, `eef5fcc`, `b9ed9a5`, `56969f6`, `...` |
| 3 Residents and stays | Residents CRUD, atomic check-in/transfer/notice services & routes, `/residents` & `/residents/[id]` UI, concurrent check-in test | Atomic `$transaction` check-in & transfer, `P2002` constraint mapping to `409 BED_OCCUPIED`, 5-parallel concurrency test | Replaced `watch()` with RHF `Controller` for React Compiler lint; imported `errors` directly in `stays.service.ts` to keep service tests free of `next/server` | `c649a92`, `8eca148`, `fe7ad19`, `005157b`, ... |
| 4 Billing and payments | Proration helper, monthly billing run, invoice adjustments/void, FIFO payments with `Idempotency-Key`, resident ledger, print receipt, unit + payment integration tests | 16 table-driven proration cases, idempotent billing run, FIFO allocation, `422 OVERPAYMENT`, `409 IDEMPOTENCY_KEY_REUSED`, `useRef` for idempotency key | Replaced `useState` in `useEffect` with `useRef` in `RecordPaymentDialog`; added `children` slot to `ConfirmDialog` for void/reversal reasons | (unstaged) |
| 5 Checkout and finance | Settlement draft (`ADMIN+`) and atomic finalize (`OWNER`/`ACCOUNTANT`), `SettlementDialog` on resident profile, settlement integration test (trimmed expenses/exports per P0 cut order) | `depositHeld - deductions - duesAdjusted = refundable`, `DEPOSIT_ADJUSTMENT` FIFO payment, `409 SETTLEMENT_FINALIZED`, `422 DUES_OUTSTANDING` | Trimmed Expenses, Finance summary, and CSV exports per agreed P0 scope | (ready to commit) |
| 6 Service desk and portal | Complaints service & staff desk (`/complaints`), resident `/me/*` APIs & mobile-first `/portal`, resident receipt support, sample complaints seeded | `MAINTENANCE` sees only assigned tickets, immutable `ComplaintEvent` timeline, resident reopen flow, 40px+ mobile-first portal | Trimmed Announcements and Staff CRUD UI per agreed P0 cut order; added `/api/v1/me/payments/[id]` so residents can print own receipts | (pending commit) |
| 7 Dashboard and polish | | | | |
| 8 Hardening | | | | |

## Lessons
- (fill as you go: where the AI drifted, how rules or prompts fixed it)
