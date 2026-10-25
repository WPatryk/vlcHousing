# #41.2 documentation impact

Status per document. Shared root docs are not edited by this ticket; replacement text is below. No `docs/` file is stale because of #41.2.

| Document | Status | Reason |
| --- | --- | --- |
| `AGENTS.md` | change requested | Add the calculator inventory entry below; update the unit-test count (696 → 776). |
| `CONTEXT.md` | change requested | Add the glossary terms below (Driving Block, Pinned Anchor, Slack, Locked Stay, Re-plan). |
| `README.md` | no change needed | No user-visible feature yet; engine is not wired to UI. |
| `ROADMAP.md` | change requested | Coordinator to record #41.2 delivered (776 unit tests) after merge. |
| `QUICK_START.md` | no change needed | No setup or command change. |
| `docs/agents/domain.md`, `issue-tracker.md`, `triage-labels.md` | no change needed | Workflow conventions unchanged. |
| `docs/architecture-review-ponytail.md`, `docs/deploy-ready-implementation-plan.md`, `docs/shared-access-and-deployment-architecture.md` | no change needed | No deployment or access change. |
| `docs/codebase-analysis-ux-dx-ax.md` | no change needed | Historical analysis. |
| `docs/deployment-runbook.md` | no change needed | No persistence/Turso change (#41.3). |
| `docs/research/route-alternatives-2026.md` | no change needed | No route fact changed; unverified tolls and zone facts reported as-is (the A9 border rule yields `SEASONAL_RULE_UNVERIFIED`). |
| `docs/research/warsaw-valencia-driving-route.md` | no change needed | Already bannered in W1; unaffected. |
| `docs/research/pet-transit-compliance.md`, `spanish-rental-regulations.md` | no change needed | Out of scope; pets stay but are not in the car. |
| `.scratch/roadmap-trip-planner/issues/41-2-trip-planner-engine.md` | changed | Own acceptance boxes: 3 ticked, golden-2 box left open with reason. |
| In-code docs | included | Headers of `trip_planner.ts`, `trip_planner_input.ts`, `trip_planner_warnings.ts`, `trip_planner_time.ts` state strategy, interpretations and anchor treatment. |

## Requested text

**AGENTS.md** (calculator list, after the `route_catalog` entry):
> `calculators/trip_planner.ts` (+ `trip_planner_input.ts`, `trip_planner_warnings.ts`, `trip_planner_time.ts`, types in `trip_planner_types.ts`): pure day/block scheduler. Exactly two of {departureAt, arrivalAt, days} are pinned (a third must agree, else `TripPlanError`); preferred 4h blocks first, stretched to 5h only when needed (`BLOCK_STRETCHED`), 10h wheel cap (`DAILY_CAP_EXCEEDED`), nights snapped to the overnight candidate nearest an even split (ties earlier, vehicle height margin 0.05 m, unknown garage heights kept), locked stays as fixed waypoints (`LOCKED_STAY_UNREACHABLE`), re-plan from `position`, dated/weather seasonal rules (unverified facts are never certified compliant), optional daylight provider. No clock, I/O or randomness.

**CONTEXT.md**:
> **Driving Block**: an uninterrupted stretch of driving within one day, preferred 4h and at most 5h, with a 15-minute stop mid-block; at most two per day, separated by a 60-minute main break.
> **Pinned Anchor**: one of departure time, arrival time or number of days fixed by the household; exactly two are pinned and the planner derives the third. _Avoid_: deadline, target date.
> **Slack**: minutes to spare between the planned arrival and the pinned arrival; negative means late. Zero when no arrival is pinned.
> **Locked Stay**: a booked overnight at a named node and night number; a fixed waypoint the planner solves around and never moves.
> **Re-plan**: planning only the kilometres beyond a given position, starting at the position's time, keeping locked stays and pins.

## Notes for the coordinator
Night numbering: `lockedStays[].nightIndex` counts nights of the whole trip (night 1 follows the departure date), including when `position` is given. Unknown garage heights are not "verified clearance" but are kept; the shared types have no code for that, so a future `OVERNIGHT_HEIGHT_UNVERIFIED` would need a types change. Golden-2 conflict: see `real-run.md`.
