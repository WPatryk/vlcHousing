# #41.11 Pre-trip hardening

Branch `feat/41-11-pretrip-hardening`, merged in PR #56 (`5829012`, 2026-10-26). Decisions D22, D24, D25, D27 (`groups/GROUP-W4.md` §4, coordinator checkout).

## Acceptance criteria
- [x] Route-scoped check-ins: additive nullable `trip_checkins.route_id` (base DDL + `ADD COLUMN`, no data rewrite); new check-ins carry the tap-time `routeId`; the server validates it against the Route Catalog and stamps pre-deploy payloads with the active route; position, checkpoints and km done use only the active route's check-ins (NULL rows count for the active route).
- [x] Switching route while the active route has check-ins asks for confirmation ("Progress resets for this route; check-ins stay stored."); nothing deleted or re-projected; switching back restores progress.
- [x] `vehicleHeightM` flows into `suggestReplans` and the banner; candidate stays with a known garage lower than the car plus 0.05 m are never proposed, unknown heights are kept.
- [x] `CommandCenterApp` complexity 27 → 13 (hook `useSyncedProfileDates`, normalised default props).
- [x] `HeaderHUD` and `DocumentExpiryTracker` are hydration-safe under a simulated clock; the journey spec asserts zero console errors.
- [x] Packing card rows are full-width touch targets (≥ 44 px at 390 px) and toggle once per tap.
- [x] Tests first for pure parts and the hook; E2E for route switch, tap-time route and zero console errors.
