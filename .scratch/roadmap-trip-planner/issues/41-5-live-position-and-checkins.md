# Ticket #41.5: Live Position — Tap, GPS-Snap & Odometer Check-ins

**Module**: `src/lib/routes/position.ts` (pure), `src/components/transit/WhereAreWeCard.tsx`, check-in actions from #41.3  
**Branch**: `feat/41-5-live-position`  
**Skills**: `execute-ticket`, `tdd`  
**Priority**: **Tier 1 (Must-have before 2026-11-01)**  
**Depends on**: #41.1 (polylines, nodes), #41.3 (`trip_checkins`, actions)

---

## 🎯 Context & Objective
The planner can only re-plan if it knows **where we are**. With one driver, getting the position must take one tap, work with no signal, and never guess wrong. Tapping a checkpoint is the main way. GPS snapping is an optional convenience, and the odometer is the fallback.

---

## 🏗️ Architectural Specification

### 1. `position.ts` (pure)
- `snapToRoute(route, lat, lng)` returns `{ kmFromStart, offRouteKm, nearestNodeId }`.
  - Project onto each segment polyline with a local equirectangular projection. Interpolate km along the segment proportionally, then scale by `roadKm` so the polyline length never distorts distance.
  - `offRouteKm > 25` → status `off_route`, and the position is not auto-applied.
- `kmFromOdometer(startOdometerKm, currentOdometerKm)`: clamped to `[0, route total]`. The departure check-in records the starting odometer.
- `currentPosition(checkins)`: the latest check-in by `at`. Ties prefer `tap > odometer > gps`.

### 2. `WhereAreWeCard`
- **Primary:** the next 3 checkpoints on the active route, one big button each: "We're at Dresden". The last passed checkpoint gets an undo affordance.
- **Secondary:** "Use my location". Calls `navigator.geolocation.getCurrentPosition` (already permitted by `Permissions-Policy: geolocation=(self)`; reuse the pattern in `RoadsideBreakdownProtocolsCard.tsx`). Shows the snapped place, e.g. "~12 km before Mulhouse", and asks for confirmation before saving.
- **Fallback:** an odometer input.
- Shows the current position, km done/remaining, and the time of the last check-in.
- **Offline:** check-ins made offline are queued and replayed when the connection returns. Reuse the existing offline status (`OfflineStatusBar`) and service worker conventions. The pending queue is visible ("2 check-ins waiting to sync").

### 3. Replace in-memory checkpoints
**Moved to #41.6 (D3, approved 2026-10-25).** `RoadTripWorkspace` and `getDefaultCheckpoints` stay unchanged in W3. #41.5 supplies `deriveCheckpoints(route, checkins)` for the later mount, using `border`, `city` and `overnight_candidate` catalog nodes.

---

## ✅ Acceptance Criteria
- [x] Unit tests for `snapToRoute`:
  - a point on the A4 near Görlitz snaps within ±5 km of the catalog km;
  - a point in central Paris is `off_route`;
  - node boundaries are continuous.
- [x] Odometer conversion and tie-breaking tests.
- [ ] **Moved to #41.6 (D3):** E2E: tap "We're at <node>" → reload → position persists. The other partner session sees it.
- [ ] **Moved to #41.6 (D3):** E2E (mobile project): an offline check-in is queued and synced on reconnect.
- [x] Geolocation denied or unavailable falls back gracefully, with no console errors (Testing Library component tests).
- [x] PL/EN parity. `pnpm verify` green (926 tests / 69 files, lint and build); `pnpm test:e2e` green (50 passed).

## 🚫 Out of scope
Continuous background tracking (`watchPosition`), sharing location with third parties, WhatsApp beacon changes.

## W3 implementation handoff (2026-10-25)

The card was unmounted when #41.5 merged; #41.6b mounted it in the Road Trip workspace (2026-10-25) and keeps both props current when the route or partner data changes. It accepts the active composed `route` and saved `checkins`. `kmFromOdometer(start, current, totalKm)` receives an explicit route total. The first odometer input records a 0 km departure reading; later readings use that baseline. GPS snaps always require confirmation, and off-route fixes have no save control.

The queue is persisted before submission. Only acknowledged or reconciled writes leave it. Structured server errors remain visible and are skipped on automatic replay; rejected entries can be discarded. Ambiguous attempted writes must sync before undo, so removing a local item cannot pretend to undo a possibly committed server write. Exact payload reconciliation and Web Locks reduce duplicate submissions without changing the frozen actions/schema; the remaining concurrency limits are documented in [real-run.md](../evidence/41-5/real-run.md).

Real catalog and local SQLite action probes are in the evidence folder. Browser smoke covers existing mounted pages at both requested sizes and languages. Source contributions observed: OpenAI/Codex only; the previous Claude task hit its API limit without observed implementation changes. Dispatch preceded the CI-pending Step 0 docs PR #44 merge; the coordinator owns that recorded deviation.
