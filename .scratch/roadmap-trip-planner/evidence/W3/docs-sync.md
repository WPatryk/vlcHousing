# W3 documentation sync — 2026-10-25

Delivered code: #41.5 live position and check-ins [PR #45](https://github.com/WPatryk/vlcHousing/pull/45) (merge `303a2aa`), #41.4 route costs, comparison cards and trip settings panel [PR #46](https://github.com/WPatryk/vlcHousing/pull/46) (merge `fa976df`), #41.7 NOAA daylight provider [PR #47](https://github.com/WPatryk/vlcHousing/pull/47) (merge `ad3e27b`), #41.10 roof box as a cargo space [PR #48](https://github.com/WPatryk/vlcHousing/pull/48) (merge `69d6451`); coordinator docs PR #44 (`543ee6b`). Reviews: all four final reviews by Google (Gemini) CLEAR; #41.7 had one changes-requested round; Claude/OpenAI review attempts on #41.5/#41.10 failed on rate/usage limits with no findings.

This sync applies the "change requested" entries from `../41-4/docs-impact.md`, `../41-5/docs-impact.md`, `../41-7/docs-impact.md` and `../41-10/docs-impact.md` against merged `master` `69d6451`, then sweeps all root and `docs/` files. Documentation and delivery evidence only; no code or tests changed. Decision D3: the #41.4/#41.5 cards, the settings panel and `WhereAreWeCard` are unmounted until #41.6, and all docs say so.

## Root documents

| File | Result | Reason / change |
| --- | --- | --- |
| `ROADMAP.md` | changed | Rows #41.4 (PR #46, `fa976df`), #41.5 (PR #45, `303a2aa`), #41.7 (PR #47, `ad3e27b`, engine gaps open) and #41.10 (PR #48, `69d6451`) updated with real deliverables, per-ticket counts and the unmounted/deferred notes; #41.6 row now lists the mounts and moved E2E journeys; Wave 8 intro says Tier 1 (#41.4, #41.5) is merged; #25.1 annotated that the €662.33 baseline is historical; W3 verification line (1006 unit / 74 files). #41.8 and #41.9 stay PLANNED. |
| `CONTEXT.md` | changed | Trunk Payload Budget replaced (180 kg trunk / 450 kg vehicle, placements, 55 kg roof budget, un-fit rule, follow-ups); the old "default 350 kg" was stale and is fixed; Telemetry & Fuel Variance Logger entry no longer says a fixed budget remains; Hotel Vault mentions the saved €100 rate; new section "Route Costs, Check-ins & Daylight (W3)": Route Cost Estimate, French tolls unverified, Check-in, Off-route, Check-in Outbox, Offline Daylight Provider, Placement. |
| `AGENTS.md` | changed | Duplicated "Legacy Python Services" block removed; inventory adds `daylight.ts`, `routes/position.ts`, `pwa/checkin_queue.ts`, `route_costs.ts`/`route_comparison.ts`/`TripCostContext`, the additive persistence columns; `transit_expense_log.ts`, `cargo_budget.ts`, `driving_transit_costs.ts` bullets replaced; the "Adaptive trip planning" section rewritten as W1–W3 with delivered/mounted/unmounted/deferred/PLANNED status and counts (1006 unit / 74 files). |
| `README.md` | changed | Intro paragraph (costs follow the active route; cards, panel and check-in card unmounted until #41.6; daylight provider has no UI); Roof Box Capacity Bar bullet; Road Trip bullet; module inventory (expense log, route costs, daylight, position/outbox, cargo budget, deprecated shim); Node 20.19+ / 22.13+ / 24+ (jsdom 29.1.1 engines in `pnpm-lock.yaml`); W3 validation snapshot. |
| `QUICK_START.md` | changed | Road Trip section (computed budget, €100/night, labelled €92 French estimate, unmounted controls, live roof box capacity); Node 20.19+ / 22.13+ / 24+ (Node 20 jsdom/undici fix in #41.5); W3 snapshot. #41.5's "no change" for this file was overruled because the old "fixed €662.33 baseline remains" sentence became false with #41.4. |

## `docs/`

| File | Result | Reason / change |
| --- | --- | --- |
| `docs/codebase-analysis-ux-dx-ax.md` | changed | Historical-snapshot banner extended with the W3 summary link and 1006/74 counts; the #41.5 check-in note already present stays accurate. The old 401-test line is historical, covered by the banner. |
| `docs/deployment-runbook.md` | no change | Already carries #41.4 hotel-rate column, #41.5 outbox section and #41.10 columns; all additive, no new deployment step. Nothing was run against Turso. |
| `docs/architecture-review-ponytail.md` | no change | Dated supersession banner for the service-worker/offline advice added in #41.5; correct. |
| `docs/shared-access-and-deployment-architecture.md` | no change | Already describes the caches and unmounted outbox (#41.5). |
| `docs/deploy-ready-implementation-plan.md` | no change | W2 banner on additive startup still correct. |
| `docs/research/route-alternatives-2026.md` | no change | #41.4 paragraph on incomplete totals already present; no facts changed. |
| `docs/research/daylight-model-2026.md` | no change | Created in #41.7; already records the engine-gap deferral to #41.6. |
| `docs/research/warsaw-valencia-driving-route.md` | no change | Already bannered "Superseded 2026-10-25" for the 2,650 km / Schwabach–Valence–Girona itinerary and budget; those numbers remain only as history. DGT sections valid. |
| `docs/research/pet-transit-compliance.md` | no change | Pets are in the household; no pet law or feature changed. |
| `docs/research/spanish-rental-regulations.md` | no change | Unrelated. |
| `docs/agents/domain.md`, `issue-tracker.md`, `triage-labels.md` | no change | Workflow conventions; no GitHub mutation. |

## Sweep findings

- **Stale claims fixed in live docs:** CONTEXT "default 350 kg" trunk; CONTEXT/AGENTS/README/QUICK_START "fixed €662.33 remains until #41.4"; AGENTS "live check-ins … PLANNED (#41.4–#41.8, #41.10)"; README "route-aware costs … follow in #41.4–#41.6"; ROADMAP #41.4–#41.10 PLANNED statuses; AGENTS command block duplication.
- **Remaining 2,650 km / Nov 15 / Schwabach–Valence–Girona / €662.33 mentions** are in ROADMAP completed-ticket rows (historical per the page intro, #25.1 now annotated), the bannered research report, the runbook (names the exact sample rows purged) and unit-test fixtures. No change needed.
- **Unresolved code finding (not a doc):** `src/lib/i18n/translations.ts` still has an unused `transitExpense.cardSubtitle` string (EN and PL) that says "€662.33". No component references the `transitExpense` section and the E2E asserts the body does not contain it, so nothing is shown; suggest removing it in #41.6. Not edited here (docs-only).
- **Pets:** no document says the household has no pets; new text says pets exist and no animals ride in the car. #41.9 stays deferred pending a revised Gate 1.
- **Request corrected against merged code:** #41.10's CONTEXT request stands; #41.4's request that expense variance "takes an explicit budget" is accurate (`TripCostContext` → `TransitExpenseLogCard`), but its README/QUICK_START line "navigation distance follows the saved active route" is limited to what is mounted: the map and legacy `RoadTripWorkspace` still use the deprecated shim, so the docs say so. #41.5's "926 unit tests" and #41.7's "972" were replaced by the measured master figure.
- **Whitespace:** the coordinator-supplied `LEDGER.md` line 145 had one trailing space, trimmed so `git diff --check` exits 0; no other change to the coordinator files.
- Both pre-existing lint warnings are unchanged and unrelated.

## Verification (this worktree = master `69d6451` + docs)

- `TURSO_DATABASE_URL` asserted unset; no `.env.local` in the worktree; the build used the local `.e2e/properties.db` via `E2E_DATABASE_PATH` with throwaway PIN/session values; `.env.prod` never read; pnpm 9.15.5 via corepack.
- `pnpm install --frozen-lockfile`: exit 0 (`master-install.txt`; the optional `better-sqlite3` native build fails as in W2 and is not needed).
- `pnpm test`: **74 test files, 1006 tests passed**, exit 0 (`master-test.txt`).
- `pnpm build`: attempt 1 failed with the `next/font` `TypeError` (`master-build-attempt1-failed.txt`); after `rm -rf .next` the build passed, exit 0, 9/9 static pages (`master-build.txt`).
- E2E not re-run; quoted from PR #48 evidence (52 passed) and CI.
- `git diff --check`: exit 0.

## Review round 1 fixes

- `README.md` and `QUICK_START.md`: Node prerequisite narrowed to 20.19+ / 22.13+ / 24+, matching the `jsdom@29.1.1` engines range in `pnpm-lock.yaml` (`^20.19.0 || ^22.13.0 || >=24.0.0`). Other docs only state CI's Node 20.x, which is consistent; `summary.html` makes no version claim.
- `.scratch/roadmap-trip-planner/README.md`: the earlier claim that every requested change was applied was wrong; this file's #41.5 request had been missed. Stale "only #41.1 is delivered" replaced with W1–W3 delivery status plus the #41.5 implemented/unmounted-card/browser-journeys-move-to-#41.6 note. Decision log untouched.
