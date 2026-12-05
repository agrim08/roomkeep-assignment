# AI workflow log

Tools: Cursor (Agent mode, <model>), Claude (planning and PRD scoping).
Method: PRD first, rules in `.cursor/rules`, one phase per chat, plan then approval then small commits.

| Phase | Prompt summary | What the AI got right | What I corrected by hand | Commits |
|---|---|---|---|---|
| 0 Foundation | Scaffold Next.js, shadcn/ui, design tokens, shell, tooling/CI, money & date helpers | Folder structure, CSS tokens, Next.js layout, `money.ts` & `dates.ts` with 29 unit tests | Adjusted `not-found.tsx` and `TopBar.tsx` from Radix `asChild` to Base UI `render` prop; installed `pnpm` globally | `1856c0c`, `d5ade34`, `726dd3e`, `77b9b0e`, `20825bb` |
| 1 Data and auth | Prisma schema, partial unique indexes, seed, Auth.js v5, permissions, `route()` wrapper, `/me`, `/health`, login & portal | Full schema, raw-SQL partial indexes, idempotent seed (2 properties, 80 beds), `route()` overloads, Edge-safe middleware | Added function overloads to `route()` for strict `ctx` inference; ran migrations/seed against Docker Postgres on `127.0.0.1:5433`; skipped extra auth/wrapper tests per updated test scope | `c8d038c`, `8102aa0`, `39b772e`, `965005a`, `cb179f6`, `a39134b`, `29125b1` |
| 2 Inventory | | | | |
| 3 Residents and stays | | | | |
| 4 Billing and payments | | | | |
| 5 Checkout and finance | | | | |
| 6 Service desk and portal | | | | |
| 7 Dashboard and polish | | | | |
| 8 Hardening | | | | |

## Lessons
- (fill as you go: where the AI drifted, how rules or prompts fixed it)
