# Documentation impact — #41.6d, 2026-10-25

## Coordinator-owned files (change requested)

- `ROADMAP.md` — change requested: mark only the hotel-vault portion of #41.6 delivered. Suggested insertion: “#41.6d delivers the saved-plan overnight vault (0–6 nights), persistent lock/cancel flow, 5 cm measured garage-clearance warnings, booked-address navigation and pet-free QR passes. Other #41.6 sub-tickets remain open.”
- `CONTEXT.md` — change requested: replace the “Overnight Pet-Friendly Transit Hotel Vault” entry with: “**Overnight Stay Vault**: Suggested nights come from the saved plan; hotel details and lock/cancel state are shared through `trip_overnight_stays`. Supports 0–6 nights and a saved default rate (€100). A garage needs the measured vehicle height plus 0.05 m; unknown vehicle or garage height never passes clearance. Locked stays retain address navigation and QR passes. The vault and pass exclude pet fields; household pet services and the pocket-card pet panel remain.” Keep the existing Locked Overnight Stay definition.
- `AGENTS.md` — change requested: replace the `calculators/transit_hotels.ts` inventory bullet with: “`calculators/transit_hotels.ts`: projects saved-plan overnight nodes and `trip_overnight_stays` into the mounted 0–6-night vault; calculates room/parking costs, checks measured garage clearance with a 0.05 m margin, builds navigation links and pet-free check-in passes. Existing stay actions persist locking/cancellation. Unknown heights are not certified. Household pet data, services and pocket-card pet panel remain.” Remove only the configurable-vault PLANNED claim from adaptive-trip-planning notes.
- `README.md` — change requested: replace the pet-friendly vault feature bullet with: “**Overnight Stay Vault**: 0–6 suggested or locked nights from the saved trip, shared persistent bookings, measured garage warnings, booked-address navigation and pet-free QR passes.” Use the same calculator inventory replacement as AGENTS; replace “Existing checkpoint, hotel and active-route planner integration is delivered by the remaining Wave 8 tickets.” with “The saved-plan hotel vault is delivered in #41.6d; checkpoint and workspace rewiring follow in the other Wave 8 sub-tickets.”
- `QUICK_START.md` — change requested: append to the Road Trip feature paragraph: “The overnight vault supports 0–6 nights from the saved plan. Enter hotel details to lock a night; cancellation and locking survive reload and are shared with the other partner. Check the measured vehicle height and garage limit; unknown clearance is never marked passed.”

No root documentation or coordinator-state files were edited. Historical €662.33 removal remains accurate; this sub-ticket adds no new fixed budget.

## All files under docs/

- `docs/agents/domain.md` — **no change needed**: Domain-doc discovery guidance is unchanged; coordinator receives the exact glossary replacement above.
- `docs/agents/issue-tracker.md` — **no change needed**: No tracker workflow changes or GitHub issue updates.
- `docs/agents/triage-labels.md` — **no change needed**: No label changes.
- `docs/architecture-review-ponytail.md` — **no change needed**: Historical architecture review has no current hotel-vault contract to revise.
- `docs/codebase-analysis-ux-dx-ax.md` — **changed**: Added a dated hotel-vault supersession banner and updated the Road Trip row while preserving remaining workspace work.
- `docs/deploy-ready-implementation-plan.md` — **no change needed**: Deployment plan does not define the hotel vault or stay lifecycle.
- `docs/deployment-runbook.md` — **no change needed**: No schema, migration, environment-secret or deployment behavior changes; settings/comparison mounting remains deferred.
- `docs/research/daylight-model-2026.md` — **no change needed**: No daylight behavior or UI is changed.
- `docs/research/pet-transit-compliance.md` — **no change needed**: Household pet services and travel documents remain unchanged under D17.
- `docs/research/route-alternatives-2026.md` — **no change needed**: Suggested towns remain unverified; booked-address navigation does not certify hotel availability or parking.
- `docs/research/spanish-rental-regulations.md` — **no change needed**: Rental rules are outside the overnight-vault change.
- `docs/research/warsaw-valencia-driving-route.md` — **no change needed**: Already carries a dated supersession banner for route, hotel and three-night planning claims.
- `docs/shared-access-and-deployment-architecture.md` — **no change needed**: Existing authentication, household ownership and storage architecture are preserved.

## Ticket and code documentation

- `.scratch/roadmap-trip-planner/issues/41-6-replan-options-and-overnight-locking.md` — changed: only the whole hotel-vault criterion is checked; delivery notes explicitly retain the other sub-ticket criteria.
- `src/lib/calculators/transit_hotels.ts` module header — changed: saved overnight vault and parking costs replace pet-friendly/dog surcharge claims.
- `calculateHotelVaultBudget` JSDoc — changed: room and parking costs; pet fees are no longer part of the API.
- `buildHotelVault` JSDoc — changed: cancelled and displaced bookings cannot leak into a new suggestion.
- `generateHotelCheckinPass` JSDoc — no change needed: structured check-in pass/QR description remains accurate after pet-field removal.
- `updateHotelBookingRef` JSDoc — no change needed: immutable reference update behavior is preserved for existing callers.
- UI files — no change needed to JSDoc: neither component had a behavior contract in JSDoc; visible labels now come from the assigned `transitHotels` translation sections only.
- `src/lib/e2e_suite_integrity.test.ts` — changed: loads the actual Playwright configuration to verify the isolated port instead of matching its source spelling.
- `playwright.config.ts`, `e2e/server.ts`, `e2e/helpers/auth.ts`, `e2e/auth_session.spec.ts` — changed: support the assigned isolated E2E port and run the new journey on desktop and the existing mobile project. Default remains 3000.
