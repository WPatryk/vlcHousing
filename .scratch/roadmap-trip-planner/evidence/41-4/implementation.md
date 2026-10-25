# #41.4 implementation evidence

Branch: `feat/41-4-route-costs-and-cards`; worktree: `C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-03b2182c`; base: `e8ae6d9`.

Implemented: per-segment/country fuel, toll and vignette costs, plan nights with locked-rate override; complete/known subtotal distinction; expense-only French €92 estimate; computed mounted budget and active-route km readers; unmounted route comparison cards and full settings controls. Hotel-rate persistence is complete after explicit approval: additive safe-default column, extended Zod/defaults, existing generic trip action. Equipment uses trip settings; vehicle fields use the profile action. No action edit or new persistence system was necessary.

Validation: `pnpm verify` passed lint, 917 tests in 68 files and production build. `pnpm test:e2e` passed 51 tests. Final focused run passed 35 tests in five files; typecheck and changed-file lint passed. Live desktop/mobile EN/PL checks: zero console/page errors, touched targets ≥44×44, blank receipt rejected, €100 receipt survived reload, saved R3 updated distance/budget. Commands, outcomes, screenshots and limitations are in `real-run.md`; complete logs are adjacent.

Met acceptance criteria: fuel scaling/country allocation; locked hotel rate (including zero); Swiss-only vignette; incomplete quote handling; observed known-subtotal fixtures; computed receipt variance; localized copy parity; infeasible cards; invalid pin/invalid action rejection; saved hotel/equipment/vehicle reload; simulated remote-mode additive migration on local temp SQLite; full quality gates and mounted live proof.

Pending by agreed scope: route switch/progress and equipment badge E2E move to #41.6 because cards/panel remain unmounted. RoadTripWorkspace and its legacy cost shim remain until that integration. Full-route cost ordering and a cheapest marker are unavailable while French totals remain unverified; the authoritative report explicitly says R2 is not proven cheapest. There are no pending persistence approvals or implementation blockers.

Root docs remain coordinator-owned. `docs-impact.md` provides exact requested text for ROADMAP, CONTEXT, AGENTS, README and QUICK_START, and classifies every docs file. Deployment runbook, current route research and the ticket were updated directly. Complexity details are in `complexity-notes.md`.

WIP history was preserved. The implementation checkpoint title claimed green after an automated test-mock edit had introduced a syntax error; the next checkpoint corrected it and records a green full gate. Earlier red/failed E2E evidence remains for traceability. No history rewriting, PR, merge or issue change.

Contributing model family: OpenAI Codex only. No Claude source edits. The final commit carries the Claude co-author trailer only because the worker contract explicitly requires that exact metadata.

## Touched files (including evidence)

- `.scratch/roadmap-trip-planner/evidence/41-4/1440-en-header.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/1440-en-receipt.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/1440-pl-header.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/1440-pl-receipt.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-en-header.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-en-nav.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-en-receipt.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-pl-header.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-pl-nav.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-pl-r3.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/390-pl-receipt.png`
- `.scratch/roadmap-trip-planner/evidence/41-4/changed-lint.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/complexity-notes.md`
- `.scratch/roadmap-trip-planner/evidence/41-4/complexity-raw.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/complexity-summary.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/complexity.json`
- `.scratch/roadmap-trip-planner/evidence/41-4/components-red.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/db-push.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/db-seed.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/dev-server.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/docs-impact.md`
- `.scratch/roadmap-trip-planner/evidence/41-4/e2e-initial.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/e2e.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/implementation.md`
- `.scratch/roadmap-trip-planner/evidence/41-4/live-observations.json`
- `.scratch/roadmap-trip-planner/evidence/41-4/live-run.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/measure-complexity.mjs`
- `.scratch/roadmap-trip-planner/evidence/41-4/observe-costs.ts`
- `.scratch/roadmap-trip-planner/evidence/41-4/observed-costs.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/pnpm-version.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/real-run.md`
- `.scratch/roadmap-trip-planner/evidence/41-4/real-run.ts`
- `.scratch/roadmap-trip-planner/evidence/41-4/red.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/targeted.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/typecheck.txt`
- `.scratch/roadmap-trip-planner/evidence/41-4/verify.txt`
- `.scratch/roadmap-trip-planner/issues/41-4-route-costs-and-comparison-cards.md`
- `docs/deployment-runbook.md`
- `docs/research/route-alternatives-2026.md`
- `e2e/route_costs.spec.ts`
- `package.json`
- `pnpm-lock.yaml`
- `src/app/page.tsx`
- `src/components/CommandCenterApp.tsx`
- `src/components/layout/HeaderHUD.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/components/transit/RouteComparisonCards.tsx`
- `src/components/transit/TransitExpenseLogCard.tsx`
- `src/components/transit/TripSettingsPanel.tsx`
- `src/components/transit/route_settings.test.ts`
- `src/db/index.ts`
- `src/db/remote_migration.test.ts`
- `src/db/schema.ts`
- `src/db/trip_persistence.test.ts`
- `src/lib/TripCostContext.tsx`
- `src/lib/calculators/driving_transit_costs.ts`
- `src/lib/calculators/route_comparison.ts`
- `src/lib/calculators/route_costs.test.ts`
- `src/lib/calculators/route_costs.ts`
- `src/lib/calculators/transit_expense_log.test.ts`
- `src/lib/calculators/transit_expense_log.ts`
- `src/lib/calculators/trip_settings.ts`
- `src/lib/i18n/translations.ts`

## Updated-master integration

Master `303a2aa` (#41.5) is incorporated through a normal merge preserving all WIP history. Current Node 20 verification is 940 tests in 71 files, lint, production build and explicit tsc; focused integration tests are 58 in eight files. Both cards and translation namespaces survive, with a shared jsdom 29 environment. See `integration.md` and `integration-*.txt` for current-head evidence; the original counts and browser proof above describe the pre-merge reviewed head.
