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
`RoadTripWorkspace` stops using `useState(getDefaultCheckpoints())`. Checkpoints become the active route's `border`, `city` and `overnight` nodes, with their passed/pending state derived from saved check-ins.

---

## ✅ Acceptance Criteria
- [ ] Unit tests for `snapToRoute`:
  - a point on the A4 near Görlitz snaps within ±5 km of the catalog km;
  - a point in central Paris is `off_route`;
  - node boundaries are continuous.
- [ ] Odometer conversion and tie-breaking tests.
- [ ] E2E: tap "We're at <node>" → reload → position persists. The other partner session sees it.
- [ ] E2E (mobile project): an offline check-in is queued and synced on reconnect.
- [ ] Geolocation denied or unavailable falls back gracefully, with no console errors.
- [ ] PL/EN parity. `pnpm verify` and `pnpm test:e2e` green.

## 🚫 Out of scope
Continuous background tracking (`watchPosition`), sharing location with third parties, WhatsApp beacon changes.
