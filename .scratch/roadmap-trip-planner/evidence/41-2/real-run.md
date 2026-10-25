# #41.2 real-run evidence

All commands from the worktree `D:/workspace/vlcHousing/worktrees/41-2-trip-planner-engine`, branch `feat/41-2-trip-planner-engine`, base `b02ab0c`. `TURSO_DATABASE_URL` asserted unset in the shell and absent from `.env.local` (only APP_PIN_PATRYK, APP_PIN_MARLENA, SESSION_SECRET, CALENDAR_TOKEN, copied privately; git-ignored) before db push/seed and the dev server. Local `data/properties.db` only.

## 1. Real-module probe (actual catalog, success and rejection)
`npx tsx .scratch/roadmap-trip-planner/evidence/41-2/tools/probe.ts` → [probe-output.txt](probe-output.txt). It runs `planTrip` on `composeRoute("R1"|"R2","PL_S8_A4")`: dep+arrival (4 days, slack 38), arrival+3 days (late, -170), arrival+2 days (DAILY_CAP_EXCEEDED), dep+3 days (feasible, stretched), R2 with/without socks, position+lock, and rejections (one pin, arrival without offset).

## 2. Spec/data conflict (golden 2 as written)
Ticket golden 2: arrival 2026-11-06 15:00 + `days: 3` → "feasible only by stretching". On the real catalog (R1 S8/A4 = 2766.8 km, 105 km/h) days 1-2 can cover at most 2 x 600 min of wheel time (Nuremberg 991.2 km, then Lyon/Orange). The last day then needs 447-561 min of wheel time plus stops/break (537-650 min) but only 480 min fit between 07:00 and 15:00. Proof: probe "2 arrival+3 days" → `feasible=false`, `ARRIVAL_LATE`, slack -170 (arrives 17:50). The same 3-day stretched plan with departure+days pinned ("2b") is feasible with `BLOCK_STRETCHED`. The spec's sentence "unless the last day needs an earlier start" would allow a last-day start before `earliestStartLocalTime`; I did not implement that (it contradicts the limit's name and needs a decision, plus a warning code the shared types lack). Test `golden 2` pins the actual late result and the feasible departure+days variant. Proposal for coordinator: either allow the final day to start earlier than `earliestStartLocalTime` with a new warning (e.g. `EARLY_START`), or accept 3 days as late.

Other data conflicts: the catalog has no `typicalGarageHeightM` (golden 6 is tested on a fixture route with heights set); it has no Narbonne node (golden 5 uses `fr-beziers`, the nearest night candidate); R1 S8/A4 is 2766.8 km, not 2740.8.

## 3. Live app: unchanged foundation only (no UI/schema/E2E edits)
The engine is pure and not wired to any screen (#41.3+ own that), so there is no planner UI to drive; no UI claim is made. As a regression smoke that the app still runs on the unchanged foundation: dev server `next dev -p 3042`, signed partner cookie, local DB seeded via `pnpm db:push`/`db:seed`. T3 preview: `preview_open` ok; `preview_snapshot` failed twice with the identical raw error `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` and the preview viewport measured 1280x800, so fell back to a Playwright script ([tools/smoke.mjs](tools/smoke.mjs), existing e2e cookie pattern). Result ([smoke-output.txt](smoke-output.txt), screenshots smoke-desktop.png / smoke-mobile.png):
- 1440x900: HTTP 200 `/`, 0 console errors.
- 390x844: HTTP 200 `/`, 0 console errors.

## 4. Full E2E decision
No UI, schema, server-action or E2E-harness file changed (`git status`: only `src/lib/calculators/trip_planner*.ts`, tests, ticket checkboxes, evidence), so `pnpm test:e2e` was not re-run; the batch requires pure-logic proof for this ticket.

## 5. Gates
- `pnpm verify` (corepack pnpm 9.15.5 via temporary PATH shim, [verify-actual.txt](verify-actual.txt)): EXIT=0; lint same 2 pre-existing warnings; 62 files / 776 tests (696 base + 80 new); build compiled. Install: [install-frozen.txt](install-frozen.txt) EXIT=0 (optional better-sqlite3 native build fails as in W2-types; not needed).
- `tsc --noEmit`: clean. Complexity ([complexity-le10.txt](complexity-le10.txt)): ESLint `complexity` at 10 → EXIT=0; highest is 9 (`isNightReachable`).
- Mutation checks (temporary, reverted): tie-to-later, no arrival deadline, ignored speed cap, margin 0, ignored locks, preferred cap = hard cap each failed ≥1 test.
