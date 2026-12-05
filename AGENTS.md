# AGENTS.md

Project: **Roomkeep**, a hostel management app (TrainX assessment). Source of truth: `docs/PRD.md`.

## Non-negotiables
1. **Stick to the PRD.** Build only what is in PRD section 3. Anything in section 4 is out of scope. If something seems missing, add it to "Known limitations" in the README and ask, do not improvise.
2. **Work one phase at a time** (PRD section 14). Never start the next phase until the current one is typechecked, linted, tested, committed and deployed.
3. **Plan before code.** At the start of each phase, write a short plan (files to touch, tests to write) and wait for approval.
4. **Commit in small chunks** with Conventional Commits (`feat(billing): prorate by days`). One logical change per commit, never "wip". Run `pnpm typecheck && pnpm lint && pnpm test` before every commit.
5. **Layering is strict:** `app/api/**/route.ts` -> `server/services/*` -> `server/db`. No business logic in handlers or components. Features never import from `server/`.
6. **Money is integer paise.** Dates are date-only strings for business dates. Never use floats for money.
7. **Validate with Zod** from `src/schemas/*` on both client forms and API handlers. One schema, two uses.
8. **Never invent endpoints, fields or states** that are not in the PRD without asking.
9. After finishing a phase, append an entry to `docs/AI_WORKFLOW.md` (what was prompted, what was corrected by hand).

## Commands
`pnpm dev` | `pnpm typecheck` | `pnpm lint` | `pnpm test` (unit + integration) | `pnpm test:e2e` | `pnpm db:migrate` | `pnpm db:seed` | `docker compose up -d` (local Postgres)

## Definition of done (per feature)
API route + service + Zod schema + tests (happy path, validation error, permission denial, one edge case) + UI with loading/empty/error states + audit entry if sensitive + commit.
