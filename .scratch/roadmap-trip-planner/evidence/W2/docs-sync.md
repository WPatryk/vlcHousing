# W2 documentation sync — 2026-10-25

Delivered code: shared planner types [PR #40](https://github.com/WPatryk/vlcHousing/pull/40) (merge `b02ab0c`), #41.2 trip planner engine [PR #41](https://github.com/WPatryk/vlcHousing/pull/41) (merge `4f9f62608a16477f1670b9076101cf64b66ee1dd`), #41.3 trip plan persistence and departure/arrival anchors [PR #42](https://github.com/WPatryk/vlcHousing/pull/42) (merge `90318e5bdc647c0ddfabd918112f875961df1293`). Reviews: types Gemini CLEAR; #41.2 four Codex rounds (changes requested) then Gemini CLEAR; #41.3 three Gemini rounds (two changes requested, third CLEAR).

This sync applies every "change requested" entry from `../41-2/docs-impact.md` and `../41-3/docs-impact.md` (`../W2-types/docs-impact.md` requested none) against merged `master` `90318e5`, then sweeps all root and `docs/` files. Documentation and delivery evidence only; no code or tests changed.

## Root documents

| File | Result | Reason / change |
| --- | --- | --- |
| `ROADMAP.md` | changed | Gantt Phase 3 bar → "Road trip (departure Nov 3 07:00, target arrival Nov 6 15:00)"; intro line states the persisted trip and supersedes "departure provisional"; Wave 8 intro marks the Nov 15–18 / 2,650 km Route A as retired history; rows #41.2 (PR #41, `4f9f626`) and #41.3 (PR #42, `90318e5`) set to DONE with real deliverables and 903 unit tests; #41.4 notes the €662.33 baseline is still current until that ticket; #41.9 marked deferred pending revised Gate 1; W2 verification line appended. #41.4–#41.10 remain PLANNED. |
| `CONTEXT.md` | changed | New section "Planner Engine & Persistence (W2)": Driving Block, Pinned Anchor, Slack, Locked Stay, Re-plan (from #41.2), Departure / Arrival Anchors (with deprecated `moveDate` mirror and derived 2026-11-03 07:00 departure), Additive vs Destructive Migration. Relocation Profile entry now says target arrival date (deprecated `moveDate` mirror) and roof-box fields; Settings modal line follows. |
| `AGENTS.md` | changed | Database invariant: additive migrations on every environment including Turso, destructive steps local-only and via the approved runbook step in production. Inventory: `trip_planner*.ts`, `trip_settings.ts`, `db/trip_persistence.ts`, `db/trip_migration.ts`, `actions/trip_validation.ts`, `TripAnchorContext.tsx`, `moveDate` mirror writers. `transit_expense_log.ts` / `transit_hotels.ts` wording updated (fixtures removed; €662.33 stays until #41.4). Adaptive-trip paragraph renamed W1–W2 with persisted anchors, consumers and counts (903 unit in 66 files / 50 E2E). A duplicated pre-existing "Legacy Python Services" command block was left untouched. |
| `README.md` | changed | Intro paragraph (saved trip, derived departure, fake fixtures retired, #41.4–#41.6 pending); "Target Move Date" → saved anchors with target arrival; Road Trip bullet no longer says receipts/hotel fixtures are pending; module inventory adds the planner, settings and persistence modules and corrects `transit_hotels.ts`; validation snapshot W2 counts (W1 kept as history). |
| `QUICK_START.md` | changed | Road Trip section: saved departure/arrival, old Nov 15 default and fixtures retired, no planner settings screen yet, €662.33 baseline remains; validation snapshot W2 counts. `../41-3/docs-impact.md` had claimed no change, but the "old move-date default is not yet migrated" sentence became false. pnpm 9.15.5 guidance untouched. |

## `docs/`

| File | Result | Reason / change |
| --- | --- | --- |
| `docs/deployment-runbook.md` | no change | Already updated in #41.3 round 3 (additive part automatic on Turso, destructive steps manual and approved, backup, dry run, rollback). Nothing was run against Turso. |
| `docs/architecture-review-ponytail.md` | no change | Dated "Superseded (2026-10-25)" banners were added in #41.3 round 4; still correct. |
| `docs/deploy-ready-implementation-plan.md` | changed | Ticket 1.2 described `initializeDatabase()` as guarded out of cloud/production; that is superseded. Dated banner added, original text kept. (The per-ticket records had called this file unaffected.) |
| `docs/codebase-analysis-ux-dx-ax.md` | changed | Existing historical-snapshot banner extended with the W2 summary and counts (903 unit / 50 E2E). The #41.3 target-arrival edit is already in place. Old "2 cats / moving date" analysis rows kept as history. |
| `docs/shared-access-and-deployment-architecture.md` | no change | Turso and access description unaffected; migration steps live in the runbook. |
| `docs/agents/domain.md`, `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md` | no change | Workflow conventions; no GitHub mutation. |
| `docs/research/pet-transit-compliance.md` | no change | Pets remain in the household; no pet law or service changed. |
| `docs/research/route-alternatives-2026.md` | no change | W1 research; the planner consumes it without changing any fact. Already says no animals in the car, household pets remain. |
| `docs/research/spanish-rental-regulations.md` | no change | Unrelated. |
| `docs/research/warsaw-valencia-driving-route.md` | no change | Already carries the W1 dated supersession banner for the 2,650 km / Schwabach–Valence–Girona itinerary and budget; those numbers stay only as history under it. DGT sections still valid. |

## Sweep findings

- **Stale claims in live docs, fixed:** QUICK_START "move-date default not yet migrated"; README "Application dates … follow in #41.3–#41.6" and "legacy … receipts and hotel fixtures pending #41.3"; ROADMAP "Departure around November 3 is provisional"; AGENTS "application date defaults change in #41.3" and the `transit_hotels.ts` / `transit_expense_log.ts` fixture wording; `deploy-ready-implementation-plan.md` Ticket 1.2 production guard.
- **Remaining 2,650 km / Nov 15–18 / Schwabach–Valence–Girona mentions** are in ROADMAP completed-ticket rows #10, #20.1, #25.1, #25.2, #37.2 (explicitly historical via the page intro; header text now says so for Route A), the superseded research report (bannered in W1), and `deployment-runbook.md` (names the exact sample rows being purged). No change needed.
- **Pets:** "2 cats" in README, CONTEXT (RIVIA) and the historical analysis describe the household's real pets and their services; no document says the household has no pets. All new text says pets exist and no animals ride in the car. #41.9 remains deferred.
- **€662.33:** appears in ROADMAP #25.1 (historical), #41.4 (now annotated: still current until #41.4), AGENTS (annotated) and QUICK_START (annotated).
- **Test counts:** README, QUICK_START, AGENTS, ROADMAP, `codebase-analysis-ux-dx-ax.md` now carry W2 counts (903 unit in 66 files; 50 E2E from PR #42 evidence, not re-run here). The 873/885 intermediate counts from #41.2 records are superseded by the merged-master figure.
- Both existing lint warnings (`PropertyIngestionModal.tsx` `no-img-element`, `ValenciaNeighborhoodMap.tsx` `exhaustive-deps`) are unchanged and unrelated.
- Planning folder: `LEDGER.md` and `groups/GROUP-W2.md` are coordinator-owned and committed as supplied, unedited by this sync.

## Verification (this worktree = master `90318e5` + docs)

- Environment: `TURSO_DATABASE_URL` asserted unset; worktree `.env.local` has only `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET`, `CALENDAR_TOKEN`; build forced to the local `.e2e/properties.db` via `E2E_DATABASE_PATH`; no remote database, auth or OIDC variable; `.env.prod` never read; pnpm 9.15.5.
- `pnpm install --frozen-lockfile`: exit 0 (`master-install.txt`).
- `pnpm test`: **66 test files, 903 tests passed**, exit 0 (`master-test.txt`).
- `pnpm build`: exit 0, compiled and generated 9/9 static pages; the same two pre-existing lint warnings (`master-build.txt`). **Attempt 1 failed** with a `next/font` `TypeError` (`master-build-attempt1-failed.txt`), and a retry with the same `.next` directory failed identically. After `rm -rf .next` the build passed. Fonts are fetched from Google at build time (network reachable; the loader works standalone), so the cause looks like stale build state; it was not isolated further. No source change was made.
- E2E (50) was not re-run for this documentation-only change; it is quoted from the PR #42 evidence and exact-head CI.

## Fix round 2 (review findings)

- **CONTEXT.md** (Overnight Pet-Friendly Transit Hotel Vault): replaced the false "legacy three-stop vault and current fixtures remain until #41.6" with current wording: fixtures and booking references were removed in #41.3, stays persist in `trip_overnight_stays`, the configurable hotel workspace remains planned for #41.6.
- **Paths:** `db/trip_persistence.ts` and `db/trip_migration.ts` moved out of the `src/lib/` inventories in AGENTS.md and README.md into a separate "Database modules (outside `src/lib/`)" bullet with explicit `src/db/` paths; all other listed paths verified with `ls` (`src/lib/actions/trip_validation.ts`, `src/lib/TripAnchorContext.tsx`, planner and settings modules exist).
- **`transit_hotels.ts`:** AGENTS.md and README.md now describe its real exports (types with stored parking height limit, `calculateHotelVaultBudget`, `generateNavigationDeepLink`, `generateHotelCheckinPass`, `updateHotelBookingRef`), state that it does no vehicle-height filtering (that is the planner, 0.05 m margin) and that no hotels are seeded; the measured-height hotel workspace stays PLANNED (#41.6).
- **summary.html:** production/startup sentence corrected (local startup removes recognised sample data; production gets only additive updates, cleanup awaits approval); "two dates" wording replaced by "two of departure, arrival and number of days".
- **Whitespace:** trailing whitespace trimmed in `master-build.txt` and `master-install.txt`; `git diff --check 90318e5..HEAD` is clean.
- **Not adopted (coordinator decision):** keeping replaced sentences in README/QUICK_START/AGENTS under a dated "Superseded" banner. The banner rule applies to superseded documents (historical reports under `docs/`); the living root docs follow "never leave old facts in place", so stale sentences are replaced.
