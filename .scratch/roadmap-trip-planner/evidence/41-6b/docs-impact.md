# #41.6b docs impact

| Document | Status | Reason |
| :--- | :--- | :--- |
| `AGENTS.md` | change requested | "unmounted until #41.6" statements are now false; see below |
| `CONTEXT.md` | change requested | glossary: re-plan option, held stop (see below); mounted status of check-in outbox |
| `ROADMAP.md` | change requested | #41.6b delivered; counts |
| `README.md` | change requested | line on `WhereAreWeCard` "unmounted"; `calculateRouteACosts` "legacy RoadTripWorkspace" |
| `QUICK_START.md` | no change needed | no road-trip UI content |
| `docs/**` | no change needed | historical reports already carry banners |
| ticket `41-6-...md` | changed | ticked two ACs, delivery note |
| code comments | changed | `RouteComparisonCards`, `TripSettingsPanel`, `driving_transit_costs.ts`, `transit_execution.ts`, `position.ts`, `WhereAreWeCard` JSDoc |

## Proposed AGENTS.md edits
1. `calculators/daylight.ts` bullet: replace "Directly compatible with the planner's `DaylightProvider`, but no default provider or UI is wired (#41.6). Open engine gaps, deferred to #41.6 Gate 1: the planner samples block-start coordinates, has no minutes-after-sunset field and `forbid` marks a plan infeasible without rescheduling." with "Default `DaylightProvider` of `compareRoute` (cost context, comparison cards) and the Road Trip workspace plan; day cards show sunrise/sunset and `AFTER_DARK` warnings carry minutes after sunset / before sunrise (#41.6a/b). `computeSavedTrip` stays daylight-free so `darkness: forbid` cannot block saving; `forbid` rescheduling remains a Tier 2 follow-up (D12)."
2. `pwa/checkin_queue.ts` bullet: replace "`WhereAreWeCard` is unmounted until #41.6;" with "`WhereAreWeCard` is mounted in the Road Trip workspace and reports the latest position (including queued check-ins) to the plan;". Also note the queue now refreshes server check-ins before dropping an acknowledged entry.
3. `route_costs.ts` bullet: replace "`RouteComparisonCards` and `TripSettingsPanel` are implemented but unmounted until #41.6." with "`RouteComparisonCards` (collapsed by default once the trip has started) and `TripSettingsPanel` are mounted in the Road Trip workspace (#41.6b)."
4. `driving_transit_costs.ts` bullet: replace "retained only for the legacy `RoadTripWorkspace` until #41.6" with "no longer read by the workspace; #41.8 deletes it".
5. `transit_expense_log.ts` bullet: drop "Checkpoint rewiring and the live-position mount are owned by #41.6." (done).
6. Add a bullet: `calculators/trip_replan.ts` (6a) and `calculators/trip_workspace.ts` (#41.6b): pure workspace glue: slack classification, apply gate (`requiresUnlock` veto, hard limits or late arrival not one-tap, pinned-arrival moves need confirmation, D18), apply/undo transitions, held stops (suggested `trip_overnight_stays` rows used as planning constraints, never locked bookings), active plan from the latest check-in once the trip has started, banner gating.
7. "Adaptive trip planning" section: replace the paragraph starting "What is **mounted** after W3" with: the Road Trip workspace now shows header (route, derived departure/target arrival, slack badge, km done/total), `WhereAreWeCard`, the re-plan banner (top 3, undo), `TripDayPlan`, `RouteComparisonCards`, `TripSettingsPanel`, the hotel vault and the existing packing/expense/protocol/DGT cards. Remove the "Deferred to #41.6 Gate 1" paragraph except `forbid` (D12). Update validation counts: 1,072 unit tests in 80 files on this branch, 58 E2E.

## CONTEXT.md
- Add **Held stop**: a suggested overnight stay applied from a re-plan option; a planning constraint, not a booking, and releasable. **Re-plan option**: a ranked proposal from `suggestReplans`; nothing is saved until Apply, moving the target arrival needs confirmation, options that would move a locked stay show "unlock first".
- Check-in outbox entry: mounted status updated as in AGENTS.

## ROADMAP.md / README.md
- Mark #41.6b delivered (workspace rewire, E2E journey, D3 checks); README line 116 drop "the `WhereAreWeCard` is unmounted until #41.6"; line 132 drop "legacy `RoadTripWorkspace`".

## Behaviour notes for reviewers
- Saved trip columns (`scheduled_arrival_at`, `slack_minutes`) still come from the daylight-free, position-free plan; the workspace slack badge comes from the plan re-planned from the latest check-in.
- Applying a re-plan option replays `suggestedStays` exactly (cancels other held stops); undo replays the previous settings and held stops.
