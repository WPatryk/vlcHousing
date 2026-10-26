# #41.11 docs impact

| Document | Status | Reason |
| :--- | :--- | :--- |
| `AGENTS.md` | changed | `pwa/checkin_queue.ts` bullet: route-scoped check-ins, `stampCheckinRoute`, `checkinsForRoute`, switch confirmation (closeout override). Overlaps Track B's sweep of the same bullet's "unmounted until #41.6" text; I left that clause alone |
| `docs/deployment-runbook.md` | changed | additive list: "#41.11 `trip_checkins.route_id`, no data step"; production snapshot held 0 check-ins |
| `CONTEXT.md` | change requested | **Check-in**: add "belongs to the route it was tapped on (`route_id`); progress uses only the active route's check-ins; rows without a route count for the active one". **Route switch**: asks for confirmation when the active route has check-ins; nothing is deleted |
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
