# 41.6a real run and verification

2026-10-25. Replacement impl-2 continued the existing worktree and branch. Starting HEAD: cdb65fe. No WIP commits existed; three uncommitted daylight edits from the Claude attempt were preserved. No reset, discard, squash, rebase, PR or merge was performed.

## Environment

- Worktree: C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-f7d5e732
- Local/intended remote branch: feat/41-6a-replan-engine
- Node v24.21.0 locally; Node 20 was not exercised. CI under Node 20 remains the arbiter.
- pnpm 9.15.5 through the committed PATH shim in bin/pnpm.cmd, including nested verify scripts; see pnpm-version.txt.
- .env.local contains only the four permitted auth/calendar keys, privately copied. TURSO_DATABASE_URL was asserted absent from the process and file before each database/dev/verify/E2E command. No production or remote database was accessed.
- db:push initially could not open the absent data/properties.db (SQLite code 14). db:seed then initialized and seeded the local database successfully; see db-push.txt and db-seed.txt. No schema change ships here.

## Commands and observed results

All commands ran with the worktree as the explicit working directory.

- `pnpm -v`: 9.15.5.
- `corepack pnpm@9.15.5 test src/lib/calculators/trip_replan.test.ts src/lib/calculators/daylight_planner.test.ts src/lib/calculators/trip_planner.test.ts`: 202 passing tests, 3 files (18 new re-plan tests, 4 daylight integration tests, 180 planner tests). Both golden schedules remain unchanged; additive darkness minutes and coordinate-dependent synthetic providers were updated deliberately.
- `pnpm verify`: exit 0; lint, 1,025 tests in 75 files, production build. Two existing lint warnings remain in unchanged ingestion/map components. See verify.txt.
- `corepack pnpm@9.15.5 exec tsc --noEmit`: exit 0; see tsc.txt.
- `pnpm test:e2e`: exit 0; 52 passed in 2.8 minutes, including the mobile/offline project. This is the existing regression suite, not the deferred rewritten W4 workspace journey. It recreates .e2e/properties.db and does not use the live local DB. See e2e.txt.
- ESLint complexity rule with maximum 10 on all changed production modules: exit 0; see complexity.txt. Numeric values are in complexity-values.txt; pre-change planner measurements are in complexity-base.txt.
- `corepack pnpm@9.15.5 exec tsx .scratch/roadmap-trip-planner/evidence/41-6a/module-probe.ts`: exit 0. Reads the actual seeded local plan and simulates km 1000 at 2026-11-05 20:00 +01:00 with the real daylight provider. All five behind-schedule kinds appear; add-night costs EUR100; targets and unlock flags are explicit; now before the check-in rejects. See module-probe.txt. It does not persist a check-in or option.
- `pnpm dev -p 3001`, then `corepack pnpm@9.15.5 exec node .scratch/roadmap-trip-planner/evidence/41-6a/smoke.cjs`: four PASS results against data/properties.db. See smoke.txt and smoke-results.json.

## Browser evidence

T3 preview status/open/navigation were tried first. The live server returned HTTP 200, but snapshot failed twice with the same raw error: `Preview automation snapshot timed out after 15000ms.` The contract-authorized Playwright fallback completed the checks.

Each viewport/language combination logged in through the real keypad, navigated to the Road Trip workspace, and showed the catalog-derived 2,767 km. The desktop EN run first submitted an incorrect PIN and observed its rejection, then successfully logged in. Every used keypad/unlock/workspace-tab target measured at least 44 px wide and high. All four runs recorded zero console errors and zero page errors. The screenshots were visually inspected.

- Desktop EN, 1440 x 900: smoke-en-1440.png.
- Desktop PL, 1440 x 900: smoke-pl-1440.png.
- Mobile EN, 390 x 844: smoke-en-390.png.
- Mobile PL, 390 x 844: smoke-pl-390.png.

The first smoke attempt stopped before clicking the mobile drawer because it measured 43.453125 px wide and 55 px high. The final runs use the already available workspace tabs (44 px high, widths > 44 px). This pre-existing drawer issue is recorded rather than changed: MobileNav.tsx is byte-for-byte unchanged from master cdb65fe (mobile-nav-baseline.txt). Its correction belongs to the UI work. Initial failure output is preserved in smoke-initial.txt.

No re-plan UI, new settings card, check-in card, vault or daylight display is mounted by 6a. The module probe exercises the new pure API; live smoke exercises existing mounted surfaces for regressions.

## Acceptance and limits

Met for 6a: all five late kinds where applicable; both >90-minute-ahead variants; preserved booked waypoints and explicit requiresUnlock veto; deterministic hard-limit/warnings/arrival-change/cost/ID ordering; 05:30 early-start floor; per-kind arrival-move flags; hotel-only cost deltas; endpoint/polyline daylight sampling; additive event-minute fields; golden regressions; unit/type/build/E2E/module/live checks.

Whole #41.6 ACs ticked: pure unit tests and existing verify/E2E gates. Remaining whole-ticket ACs stay open: persisted apply/undo/workspace state, vault/night-height work, rewritten E2E journey, mounted UI parity/accessibility, and coordinator root-doc sync. `forbid` rescheduling stays deferred to Tier 2 by D12. No vault API changed.

Planning limitation: driving already completed today is estimated from the original planned day's start km at configured segment speeds; the API has no real driving-history input. These are schedule proposals, not certified actual driver hours. Suggested overnight constraints must be retained by the future consumer without converting them into booked locks. See docs-impact.md for the exact integration contract.

## Complexity

- pointAt: new, CC 6 (replaces predecessor-node lookup for darkness coordinates).
- buildDay: CC 6 before and after.
- isForbiddenDark: CC 1 before and after.
- seasonalWarnings: CC 1 to 2, adds rejection of an empty driven range so zero-driving days do not query nonexistent blocks.
- darknessWarnings: outer CC 2; the event comparison callback is below the limit.
- New re-plan functions: maximum CC 9 (stayOptions); suggestReplans CC 7; runPlan CC 6; contextFor/rank CC 5.
- Every changed production function is at most 10; no legacy function became more complex beyond the bound. No new dependency was added.

## Docs and contributing families

See docs-impact.md for every root/docs document, exact coordinator additions and API signatures. Only the shared ticket's genuinely completed checkboxes and the living daylight research section were edited; coordinator state files were not touched.

Contributors: Claude family supplied the three pre-existing uncommitted daylight edits; GPT/OpenAI continued, revised interpolation, wrote the re-plan engine/tests, fixed the empty-range issue, and ran all evidence/gates. New commits carry GPT attribution only. No uninvolved-family review was performed by this implementation worker; the coordinator owns that gate. No further product decision blocks 6a; the original pin/apply/suggested-stay integration and mobile drawer width are explicit handoff notes for 6b.
