# Ticket #41.8: Active Route Map, Pocket Card & Dossier Sync

**Status:** Implemented and locally verified on 2026-10-26; independent review and PR exact-head gate tracked under `evidence/41-8/`.
**Branch:** `feat/41-8-map-and-dossiers`
**Priority:** Tier 2
**Depends on:** #41.6 and #41.11 (merged)
**Plan:** [GROUP-W5.md](../groups/GROUP-W5.md)

## Approved scope

This replaces the original offline-tile and alternative-route-map proposal. Google Maps supplies navigation and offline maps; this app supplies an accurate trip reference and printable documents.

### Map

- Draw only the active route's composed catalog polyline, including the selected Polish entry leg.
- Show the last recorded active-route position, borders and overnight stops, distinguishing locked, held and suggested states. With no check-in, invent no position.
- Keep route switching in the existing cards. Preserve confirmation, route-scoped progress and stale-write guards; switching updates the map without a page reload.
- Make interactive map controls at least 44 px in both dimensions at 390 px. Preserve visible attribution and PL/EN readability.

### Documents

- Keep the existing folding pocket card compact: route countries, emergency numbers, equipment and toll/vignette notes, and booked hotel contacts.
- Put the detailed day plan, hotel addresses and booking references in the existing emergency dossier. No new document type.
- Only locked stays appear as bookings. Held/suggested stops may appear in the itinerary with their actual status.
- Label unknown/unverified details explicitly. Unknown tolls remain incomplete, never zero; budget estimates are not verified quotes.
- Include applicable Swiss vignette notes and sourced CH emergency information for R3; exclude Swiss-only requirements on routes that do not enter Switzerland. Use catalog/research facts; verify missing facts against primary sources.
- Read the current saved trip when opening documents, including distinct departure, target arrival and scheduled arrival meanings. Reopening after saved changes uses the new state. Exported PDFs remain snapshots and must be regenerated.
- Leave pet panels, household data and pet features unchanged.

### Cleanup

- Migrate current runtime consumers to active route/plan data, then delete unused old helpers and obsolete tests. Expected targets: `ROUTE_A_WAYPOINTS`, `ROUTE_A_CORRIDOR_COORDS`, `getDefaultCheckpoints`, `calculateRouteACosts`; confirm actual readers first.
- Preserve Valencia neighbourhood data and housing consumers. Separate its module only if removing old route data requires it.
- Preserve exact historical fixture signatures, seed/migration records and historical evidence. No database changes or data rewrites.
- Replace the blanket place-name grep acceptance test with runtime data-flow checks. Genuine catalog names and historical migration constants are allowed.

## Outside scope

- Offline tile downloads/prefetch, provider migration, custom offline snapshots, offline readiness promises or installed-app requirements.
- Navigation, rerouting, continuous GPS tracking, alternative-route overlays or map-based route switching.
- Removing or expanding existing offline/service-worker features.
- Darkness `forbid` rescheduling and #41.9 pet visibility (separate later work; #41.9 after the trip).

## Acceptance criteria

- [x] Each catalog route and both entry legs render selected geometry; route-card switching updates the map without reload and preserves confirmation/progress behavior.
- [x] Last recorded active-route position, borders and overnight states are correct; no check-in means no invented position.
- [x] Touched controls measure at least 44 x 44 px at 390 px; PL/EN labels and attribution are readable at 1440 and 390 px.
- [x] Pocket card stays readable in its existing folding format; detailed itinerary stays in the existing dossier.
- [x] R3 documents contain applicable Swiss vignette/CH emergency content; non-Swiss routes do not show Swiss-only requirements.
- [x] Only locked stays appear as bookings; unknowns are labelled and pet panels remain unchanged.
- [x] Reopening after saved route/equipment/booking changes reflects current state; target and scheduled arrival remain distinct.
- [x] Obsolete runtime readers/helpers are removed without changing historical migration signatures or neighbourhood behavior.
- [x] Typecheck, `pnpm verify` and `pnpm test:e2e` pass with committed evidence; real local browser checks cover EN/PL, 1440/390 px, success and rejection paths and print readability.
- [x] Browser tools/evidence limits are accurately recorded; W4's outstanding Chrome DevTools-specific item is not silently closed.
- [x] Root docs and affected module documentation describe the reduced scope and delivered behavior.

Evidence: [W5 ledger](../evidence/41-8/ledger.md), including browser fallback and the still-open W4 Chrome DevTools-specific item. This acceptance records the documented fallback, not a claim that Chrome DevTools ran.
