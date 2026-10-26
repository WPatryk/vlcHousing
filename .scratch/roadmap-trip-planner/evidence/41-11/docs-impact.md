# #41.11 docs impact

| Document | Status | Reason |
| :--- | :--- | :--- |
| `AGENTS.md` | changed | `pwa/checkin_queue.ts` bullet: route-scoped check-ins, `stampCheckinRoute`, `checkinsForRoute`, switch confirmation (closeout override). Overlaps Track B's sweep of the same bullet's "unmounted until #41.6" text; I left that clause alone |
| `AGENTS.md` (review 1) | changed | same bullet: `saveTripSettingsAction` `expectedRouteId` / `confirmRouteChange` guard (`assertRouteWrite`) |
| `docs/deployment-runbook.md` | changed | additive list: "#41.11 `trip_checkins.route_id`, no data step"; production snapshot held 0 check-ins |
| `CONTEXT.md` | change requested | **Check-in**: add "belongs to the route it was tapped on (`route_id`); progress uses only the active route's check-ins; rows without a route count for the active one". **Route switch**: asks for confirmation when the active route has check-ins (also enforced on the server for every settings write, so a stale form, re-plan apply or undo cannot silently restore an older route; the writer must have seen the stored route or the write is rejected with a reload prompt); nothing is deleted |
| `ROADMAP.md` | change requested | add row #41.11 Pre-trip hardening (route-scoped check-ins, re-plan vehicle height, hydration-safe clocks, packing touch targets) |
| `README.md` | no change needed | no statement about check-in scoping or re-plan inputs |
| `QUICK_START.md` | no change needed | no road-trip content |
| `docs/**` other | no change needed | no affected facts |
| ticket `41-11-pretrip-hardening.md` | changed | created, ACs ticked |
| code comments | changed | `stampCheckinRoute`, `checkinsForRoute`, `SuggestReplansInput.vehicleHeightM`, `useSyncedProfileDates` |

## Behaviour notes
- Replay no longer rejects a queued check-in because the active route changed; it rejects only when the entry leg differs. The server validates km against the tap-time route.
- The switch confirmation appears when the active route has any stored or queued check-in (live position), not only after a server refresh.
- Also fixed: `DocumentExpiryTracker` rendered `new Date()` (hydration mismatch under the simulated clock, caught by the new zero-console-error assertion); packing rows toggled unreliably (label `onClick` plus no-op `onChange`).
- Locked stays are not filtered by height in re-plan (that gate stays in the lock action); only new candidate stops are.

## Review 1 (Codex, P2 accepted)
Finding: route switches bypassed confirmation through stale settings (partner A on R1 form saves after partner B switched to R2; a surviving re-plan undo toast does the same). Response: server-side guard in `saveTripSettingsAction` (stored route must equal `expectedRouteId`; real route change with progress needs `confirmRouteChange`), all three callers (`RouteComparisonCards`, `TripSettingsPanel`, `persistTransition` for apply, rollback and undo) pass the route they last saw. Regression: `src/db/route_write_guard.test.ts` (two sessions, NULL legacy rows; red with the guard disabled), `route_settings.test.ts`, E2E `a stale open settings form cannot silently restore a route the partner switched`. One additive translation key (`routeCosts.routeChanged`, EN/PL).

## Integration with master c299166 (merge a017a92)
AGENTS.md conflict: kept master's mounted #41.6b wording for `WhereAreWeCard`/`RouteComparisonCards`/`TripSettingsPanel` and appended the #41.11 route-scoped + route-write-guard text. Runbook: master's mounted wording plus the #41.11 additive `route_id` line. Adaptive section, ROADMAP row #41.11 (IMPLEMENTED on branch, pending merge) and CONTEXT (Check-in, Route switch) updated; the dated 14e196c validation counts are history. Post-merge: tsc 0, lint 0 errors, 1092 unit / 86 files, build 0, E2E 61 passed (pre-merge 60 + the stale-form journey).
