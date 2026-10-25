# #41.3 docs impact

## Semantics (for every doc)
- **Pins**: exactly two of `departure`, `arrival`, `days` are persisted in `trip_plan.pinned_anchors`; the third is derived by the merged `planTrip` engine. Saves call the engine with only the selected pair.
- **Departure + arrival = target/deadline**: the engine computes the *minimum* number of days; the actual scheduled arrival (`scheduled_arrival_at`) can precede the target, and the difference is `slack_minutes`. Target arrival, actual endpoint, slack and day count are stored and shown separately. Default seed: arrival `2026-11-06T15:00:00+01:00` + 4 days → departure `2026-11-03T07:00:00+01:00`, scheduled arrival 14:22, slack 38 min (3 days is also feasible on the real catalog, final day 04:10→15:00).
- `relocation_profile.moveDate` is a deprecated **arrival** mirror kept in sync by `updateRelocationProfileAction`, `saveSetupCoreAction` and `saveTripSettingsAction`.
- Consumers: header countdown → departure until it passes, then arrival; Warsaw items / handover / pet departure / travel-document validity → departure; Spain items → arrival; Master Dossier and the emergency print view show both.

## Root docs (coordinator-owned, NOT edited)
| File | Status | Request |
|---|---|---|
| ROADMAP.md | change requested | (a) gantt line 29 → `Road trip (departure Nov 3 07:00, target arrival Nov 6 15:00) :p3_road, 2026-11-03, 2026-11-06`. The title already reads "Target Arrival: November 6, 2026 at 15:00 CET" (W1), so the ticket's "Target Move Date" title change is already done. (b) After merge, row #41.3 status `PLANNED` → `**DONE**`: persisted trip plan, Phase 3 milestones generated from the planner, fake receipts/stints/booking refs purged; 898 unit / 50 E2E. |
| CONTEXT.md | change requested | Add glossary entry **Departure / Arrival anchors**: "`trip_plan` holds the household trip. Two of departure, arrival and day count are pinned; the engine derives the third. With departure + arrival pinned, arrival is a deadline and the plan uses the minimum number of days. `relocation_profile.moveDate` is a **deprecated** mirror of the arrival date kept in sync by every writer; new code uses `getTripDeparture` / `getTripArrival` / `getNextTripAnchor`." Update the Relocation Profile entry (~line 111, "dynamic target move dates") to "target arrival date (deprecated `moveDate` mirror) and roof-box vehicle fields". In the 'Current household target' note, departure is now derived (2026-11-03 07:00), no longer provisional. |
| AGENTS.md | change requested | Architecture: add `db/trip_persistence.ts` (bootstrap / read / milestone generation), `db/trip_migration.ts` (exact-signature legacy fixture purge), `calculators/trip_settings.ts` (Zod settings, anchor helpers, `computeSavedTrip`), `actions/trip_validation.ts`, `TripAnchorContext.tsx`. Replace the `transit_expense_log.ts` / `transit_hotels.ts` wording about legacy fixtures with "sample receipts, stints and hotel booking references are removed (fixtures only under `src/tests/fixtures`)". 'Adaptive trip planning' paragraph: application date defaults now come from `trip_plan` (#41.3); counts 898 unit / 50 E2E. |
| README.md | change requested | Line 45 "Target Move Date" → "target arrival date (departure derived by the trip planner)". Line 112 → "`calculators/transit_hotels.ts`: types and vehicle-height checks only; no seeded hotels, overnight stays are user data in `trip_overnight_stays`". Add the module files above to the inventory; counts 898 / 50. |
| QUICK_START.md | no change needed | No moveDate, fixtures or affected counts (grep for `moveDate`, `11-15`, `IHG`). |

## docs/ (every file)
| File | Status |
|---|---|
| docs/deployment-runbook.md | **changed** — new "Trip Plan Persistence Migration (#41.3) — DOCUMENTED ONLY, NOT YET RUN" section (backup, dry run, migrate, verify, rollback). Nothing was run against Turso. |
| docs/codebase-analysis-ux-dx-ax.md | **changed** — "Target Move Date: November 2026" → target arrival 2026-11-06 15:00 CET with derived departure. |
| docs/architecture-review-ponytail.md | no change needed — its advice that `initializeDatabase` must not run against the cloud DB is now what the code does. |
| docs/deploy-ready-implementation-plan.md | no change needed — historical dual-mode DB plan. |
| docs/shared-access-and-deployment-architecture.md | no change needed — Turso env/setup description unaffected (migration steps live in the runbook). |
| docs/agents/domain.md, issue-tracker.md, triage-labels.md | no change needed — process docs. |
| docs/research/pet-transit-compliance.md, route-alternatives-2026.md, spanish-rental-regulations.md, warsaw-valencia-driving-route.md | no change needed — research sources with no moveDate / Nov 15 claims (grep verified). |

Ticket `.scratch/roadmap-trip-planner/issues/41-3-…md`: AC checkboxes updated honestly. Planning README is coordinator-owned: no edit.

## In-code JSDoc / headers touched
`RelocationProfileData.moveDate` (`@deprecated` arrival mirror); `getDefaultCheckpoints` (legacy pending checkpoints, no booked-hotel claims); `initializeDatabase` (local-only, early return on Turso); `purgeLegacyTransitFixtures` (exact historical sample signatures); `bootstrapTripPersistence` (insert once, never reset); `computeSavedTrip` (target vs endpoint); `trip_date_audit.test.ts` (retired-date policy).

## Grep decisions for `2026-11-15`
Remaining occurrences: (1) `src/db/trip_migration.ts` exact fake-row signatures; (2) unit tests that use it as an arbitrary explicit input date or legacy fixture (`src/tests/fixtures/legacy_transit.ts`, `transit_expense_log.test.ts`, `dossier_deadlines.test.ts`, `pet_transit_compliance.test.ts`, `master_dossier.test.ts`, `relocation_profile.test.ts`, `document_preview.test.ts`, `browser_smoke_audit.test.ts`, `housing_workspace.test.ts`, `trip_persistence.test.ts`) — pure functions given explicit dates, not defaults. `src/lib/trip_date_audit.test.ts` fails if any non-test source under `src/` (except the migration) contains `2026-11-15` / Nov 15 literals; the leftover "November 15–18, 2026" print-view default was removed and now follows the anchors.
