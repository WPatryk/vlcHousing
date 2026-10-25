# #41.2 documentation impact (round 5)

Shared root docs are not edited by this ticket; exact replacement text is under "Requested text". Every project document is listed individually. Counts are the actual figures at this head: `pnpm verify` = **62 test files, 885 tests** ([round5-verify-actual.txt](round5-verify-actual.txt); earlier round logs remain as history); 189 of those are in the two #41.2 test files. No E2E count is claimed (not re-run; no UI/schema/E2E file touched).

| Document | Status | Reason |
| --- | --- | --- |
| `ROADMAP.md` | change requested | Row #41.2 still says PLANNED; exact replacement below. |
| `CONTEXT.md` | change requested | Add the five glossary terms below. |
| `AGENTS.md` | change requested | Add the calculator inventory entry and the verify count below. |
| `README.md` | no change needed | No user-visible feature: the engine is not wired to any screen (that is #41.3+). |
| `QUICK_START.md` | no change needed | No setup or command change. |
| `docs/agents/domain.md` | no change needed | Workflow convention; the glossary lives in CONTEXT.md, requested above. |
| `docs/agents/issue-tracker.md` | no change needed | Issue-tracker convention unchanged. |
| `docs/agents/triage-labels.md` | no change needed | Label convention unchanged. |
| `docs/architecture-review-ponytail.md` | no change needed | Historical architecture review; no pure planner mention. |
| `docs/codebase-analysis-ux-dx-ax.md` | no change needed | Historical analysis. |
| `docs/deploy-ready-implementation-plan.md` | no change needed | Deployment plan; no deployment effect. |
| `docs/deployment-runbook.md` | no change needed | No persistence/Turso change (that is #41.3). |
| `docs/shared-access-and-deployment-architecture.md` | no change needed | No access or deployment change. |
| `docs/research/pet-transit-compliance.md` | no change needed | Out of scope; pets stay in the household but not in the car. |
| `docs/research/route-alternatives-2026.md` | no change needed | No route fact changed. Unverified tolls and zone facts are carried as reported (the A9 border rule yields `SEASONAL_RULE_UNVERIFIED`). |
| `docs/research/spanish-rental-regulations.md` | no change needed | Unrelated. |
| `docs/research/warsaw-valencia-driving-route.md` | no change needed | Already bannered in W1; unaffected. |
| `.scratch/roadmap-trip-planner/issues/41-2-trip-planner-engine.md` | changed | Own acceptance boxes: all four ticked after the required golden 2 was restored (see below). |
| In-code docs | changed | Module headers of `trip_planner.ts` (round 5: one feasibility pass across day counts, actual elapsed calendar/night accounting, branch-local calendar failures and local-year bounds with UTC margin; search strategy, early final day, zero-driving repeat nights), `trip_planner_input.ts` (calendar round-trip, route validation) and `trip_planner_warnings.ts` (seasonal window) describe the behaviour; JSDoc added on new helpers. |

## Requested text

**ROADMAP.md**: replace the whole row for #41.2 (currently status `**PLANNED**`) with:

```
| **#41.2** | **Trip Planner Engine** | • Pure `planTrip`: pin any 2 of departure / arrival / days.<br>• 2 × 4h preferred blocks (5h max, 10h cap), breaks, overnight snapping with backtracking (dark-free first when darkness is forbidden), locked stays (including repeat and rest nights, and early arrival at a locked hotel), a fixed day horizon (feasible only when the plan spans exactly the pinned local calendar dates), unreachable-lock pruning, years 0100-9999, vehicle height, seasonal compliance by when each segment is driven.<br>• With arrival + days pinned, the final day may start before the earliest start when needed to arrive on time.<br>• 873 unit tests in 62 files at this head; no planner UI yet (#41.3+). | **Tier 1** | **IN REVIEW** | [Issue #41.2](.scratch/roadmap-trip-planner/issues/41-2-trip-planner-engine.md) |
```

Coordinator: change `IN REVIEW` to the merged/commit form after merge, and re-count tests on the merged `master`.

**AGENTS.md**: (a) calculator list, after the `route_catalog` entry:
> `calculators/trip_planner.ts` (+ `trip_planner_input.ts`, `trip_planner_warnings.ts`, `trip_planner_time.ts`, types in `trip_planner_types.ts`): pure day/block scheduler. Exactly two of {departureAt, arrivalAt, days} are pinned (a third must agree, else `TripPlanError`); anchors and positions must be real calendar instants with an offset; the route must be a connected chain with finite positive distances and speeds (NaN toll prices are allowed). Preferred 4h blocks first, stretched to 5h only when needed (`BLOCK_STRETCHED`), 10h wheel cap (`DAILY_CAP_EXCEEDED`); nights come from a bounded nearest-first search over overnight candidates that backtracks when a choice leaves no feasible continuation (vehicle height margin 0.05 m, unknown garage heights kept); with arrival + days the final day may start before 07:00 to make the pin; locked stays are fixed waypoints (`LOCKED_STAY_UNREACHABLE`), repeated nights at one hotel are zero-driving days; re-plan from `position`; dated seasonal rules apply by the local dates on which the segment is actually driven, weather rules are informational, unverified facts are never certified compliant; optional daylight provider. No clock, I/O or randomness.

(b) In the "Adaptive trip planning (W1, 2026-10-25)" paragraph, after "W1 validation: 696 unit tests and 49 E2E tests." append: " #41.2 head: 873 unit tests in 62 files (`pnpm verify`; E2E not re-run, nothing UI/schema touched)."

**CONTEXT.md**:
> **Driving Block**: an uninterrupted stretch of driving within one day, preferred 4h and at most 5h, with a 15-minute stop mid-block; at most two per day, separated by a 60-minute main break.
> **Pinned Anchor**: one of departure time, arrival time or number of days fixed by the household; exactly two are pinned and the planner derives the third. _Avoid_: deadline, target date.
> **Slack**: minutes to spare between the planned arrival and the pinned arrival; negative means late. Zero when no arrival is pinned.
> **Locked Stay**: a booked overnight at a named node and night number; a fixed waypoint the planner solves around and never moves. Consecutive nights at one node are allowed and cost no driving.
> **Re-plan**: planning only the kilometres beyond a given position, starting at the position's time, keeping locked stays and pins.

## Notes for the coordinator
- Night numbering: `lockedStays[].nightIndex` counts nights of the whole trip (night 1 follows the departure date), including when `position` is given.
- Unknown garage heights are not "verified clearance" but are kept; the shared types have no code for that, so a future `OVERNIGHT_HEIGHT_UNVERIFIED` would need a types change (shared types stayed read-only).
- The earlier-final-day behaviour is the one the ticket already states ("unless the last day needs an earlier start"); it uses no new warning code (`BLOCK_STRETCHED` and optional `AFTER_DARK` already cover it). It applies only to arrival + days plans that otherwise meet the caps; plans that are late anyway keep the regular start.


## Round 5 changes

The individual document inventory above still applies. No UI, schema, persistence, shared types, route facts, commands or dependencies changed. In-code docs now explain that an assigned night must be reached by the following local day's earliest departure, elapsed dates advance the next calendar index, and only computed calendar failures are caught at the candidate boundary. Days-unset search finds the minimum count in a breadth-first feasibility pass before applying the existing nearest-first ranking for that count. Future daylight dates remain searchable. Local years stay 0100-9999; UTC arithmetic permits an offset margin and avoids Date.UTC's year-0-99 normalization.

Earlier rounds remain historical, including their disclosed limitations and original test-first lapse. Review 4's semantic clarification is preserved: departure+arrival specify a target/deadline, so minimum days can be smaller than that pin span. Persistence must reload its selected pinnedAnchors, not promote the computed third anchor into another pin.
