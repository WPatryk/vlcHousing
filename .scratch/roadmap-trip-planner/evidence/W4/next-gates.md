# Next gates: conflict scout (2026-10-26, master `5829012`)

Read-only scout for the three gates the close-out hands to the user, in D25 order. Nothing here is implemented. Sources: tickets `issues/41-8-*`, `issues/41-9-*`, `groups/GROUP-W4.md` §4 (D12, D25, D27), and the source tree on master `5829012`.

## Recommended order and why

1. **#41.8** first: it deletes the deprecated shims and touches the most files, and #41.9's pocket-card and dossier work lands on the same files.
2. **`forbid` follow-up (D12)**: pure planner work, file-disjoint from #41.8. It can run in parallel with #41.8 if the user wants.
3. **#41.9 after the trip (D25)**: share files with #41.8 (`MasterDossierModal.tsx`, pocket card), so it starts only after #41.8 is merged. It is also the only gate that touches the household profile and pet surfaces.

## Gate 1: #41.8 map, offline tiles, pocket card, dossier sync

**Touchpoints (current line counts on master)**

| Area | Files | Today |
| :--- | :--- | :--- |
| Map | `src/components/maps/RouteAMap.tsx` (388), `src/lib/maps/route_map_data.ts` (454) | Mounted in `RoadTripWorkspace.tsx:123` as `<RouteAMap />` with no props; reads `ROUTE_A_WAYPOINTS`; Leaflet `zoomControl: true`; waypoint marker 32 px; buttons are `px-3 py-1.5` (under 44 px). |
| Shared data | `route_map_data.ts` also exports `VALENCIA_NEIGHBORHOODS`, imported by `PropertyIngestionModal.tsx`, `ValenciaNeighborhoodMap.tsx`, `housing/filterProperties.ts`, `housing/useHousingWorkspace.ts`, `lib/parsers/property_ingestion.ts` | The ticket's "move to `valencia_map_data.ts`" must update all five importers. |
| Shims to delete | `calculateRouteACosts` in `driving_transit_costs.ts:63` (marked `@deprecated`), `getDefaultCheckpoints` in `transit_execution.ts:73`, `ROUTE_A_WAYPOINTS` in `route_map_data.ts:50` | Remaining runtime readers: `RouteAMap.tsx` (waypoints) and `MasterDossierModal.tsx:50,198` (`getDefaultCheckpoints`). The rest are tests. |
| Pocket card | `src/lib/export/transit_pocket_card.ts` (213), `TransitPocketCardModal.tsx`, `TransitPocketCardPrintView.tsx` | Takes departure/arrival anchors only; no route, no country list, no vignette or equipment line. Copy-summary text still has "Baron Microchip" and fixed emergency numbers. `panel3_pet` is hard-coded and validated. |
| Emergency dossier | `RoadTripEmergencyModal.tsx` / `RoadTripEmergencyPrintView.tsx` | Already fed by `toEmergencyCheckpoints(route, tripStays)` in the workspace; check CH numbers for R3. |
| Master dossier | `src/components/layout/MasterDossierModal.tsx` (410) | Uses `getDefaultCheckpoints()`, the canonical pet profile and the pocket card; needs departure and arrival anchors. |
| Offline tiles | `public/sw.js` (165, `vlc-tiles-v1`), `src/lib/pwa/service_worker_config.ts` (190) and its test (135) | Tile cache exists; no pre-warm. New: a download button, a corridor tile list at zoom 6–10 with ~10 km buffer, a size cap and progress, re-run on route change. Geometry helpers exist in `src/lib/routes/route_geometry.ts` (306). |
| Literal grep AC | ticket AC bans "2,650", "Schwabach", "Valence", "Girona" outside route catalog data | Currently present outside tests in: `SettingsModal.tsx` (1), `db/seed.ts` (2), `db/trip_migration.ts` (4), `db/trip_persistence.ts` (2), `driving_transit_costs.ts` (8), `road_emergency_protocols.ts` (6), `transit_execution.ts` (4), `route_map_data.ts` (9), `routes/route_catalog.ts` (2). The AC needs a decision on seed/migration history (see risks). |
| Translations | `roadTrip`, `roadTransit` sections, plus any new map labels | Keep to the touched sections (D2 rule). |

**Suggested order inside the PR**
1. Tests first for the pure parts: corridor tile list (buffer, zoom range, byte cap), pocket-card country/vignette/emergency-number selection per route (R3 has CH).
2. New `RouteMap.tsx` fed by the catalog and the active route, with the other routes as faint dashed lines; then delete `ROUTE_A_WAYPOINTS`.
3. Re-point `MasterDossierModal` to the active plan checkpoints; delete `getDefaultCheckpoints` and `calculateRouteACosts` together with their tests.
4. Pocket card and emergency dossier per route; leave the pet panel untouched until the revised #41.9 gate (see risks).
5. Offline pre-warm button and service-worker hook; mobile-project offline E2E.
6. Map controls ≥ 44 px (D27: moved here from 6b).

**Risks**
- **Pocket-card pet panel:** #41.8 says "remove microchip/pet panels when the profile has 0 pets", but the household has pets and #41.9 is deferred (D25). Recommend #41.8 leaves the pet panel alone and #41.9 decides the in-car gating.
- **Literal grep AC:** the seed, migration and persistence files hold the legacy 2026-10-25 constants on purpose. Either exempt them in the grep test or the ticket AC is unreachable. Ask the user before writing the exemption list.
- **Offline E2E:** tiles come from a third-party host; the test needs a stubbed tile route so it does not depend on the network.
- **Storage cap and iOS eviction:** the cap needs a number with units; Safari can evict caches regardless of the cap.
- **`translations.ts`** is shared; keep edits inside `roadTrip` and `roadTransit`.
- **Deploy:** master auto-deploys. No schema change is needed; keep it that way.

## Gate 2: `forbid` rescheduling follow-up (D12)

| Area | Files | Today |
| :--- | :--- | :--- |
| Planner | `src/lib/calculators/trip_planner.ts` (modes at ~318–428, `hasForbiddenDark` at ~548), `trip_planner_types.ts:17`, `trip_planner_input.ts:41,153` | `darkness: "forbid"` with a daylight provider already prefers dark-free plans, then falls back to a plan that breaks the rule. |
| Re-plan | `src/lib/calculators/trip_replan.ts:4` (header says "remains a Tier 2 follow-up (D12)"), `:205` | An option that still has `AFTER_DARK` under `forbid` is flagged, not rescheduled. |
| Settings | `trip_settings.ts:22` | The enum already accepts `forbid`. |
| Tests | `trip_planner.test.ts`, `daylight_planner.test.ts`, `trip_replan.test.ts` | Golden scenarios from #41.2 must stay unchanged except for intended daylight fields. |

**Order:** tests first (a `forbid` plan that can be made dark-free by shifting departure or a stop; one that cannot), then the planner change, then re-plan option generation, then the header comment and `AGENTS.md` / `ROADMAP.md` wording.
**Risks:** planner complexity (many functions are near the CC ≤ 10 limit; record bases); no UI change is needed unless the settings panel hides `forbid`; no schema. It is file-disjoint from #41.8 and #41.9.

## Gate 3: #41.9 after the trip (D25)

**Scope per D25 and the ticket's 2026-10-25 supersession:** gate only the in-car pet surfaces; no data zeroing; pets exist, no animals ride in the car. The original zero-pet reset is withdrawn.

| Area | Files |
| :--- | :--- |
| Profile | `relocation_profile.ts` (`petsCount` default 2 at line 107), `db/schema.ts`, `db/seed.ts` (do not change defaults or add a data fix) |
| Road-trip pet surfaces | Pocket card `panel3_pet` and the copy-summary line in `TransitPocketCardModal.tsx`; `MasterDossierModal.tsx` (`pet_transit_pass`, `rivia_pet_registry` cases at ~187–237) |
| Other pet code that must stay | `PetTransitWorkspace.tsx`, `PetTransit*`, `rivia_registry.ts`, `RiviaRegistryModal.tsx`, `readiness_index.ts`, `command_palette_index.ts`, `valencia_landing.ts`, translations |

**Order:** needs a revised Gate 1 from the user (what exactly counts as an in-car surface; likely only the pocket card pet panel and its copy text). Then tests, then the gating helper, then the surfaces. Starts after #41.8 merges (shared files: `MasterDossierModal.tsx`, pocket card). No schema, no data step.
**Risks:** over-gating would hide data the user needs at the destination; keep pet profile, Pet Transit, RIVIA, landlord and solvency mentions. Hotkey and palette changes are out of scope unless the revised Gate 1 says otherwise.

## Cross-gate conflict matrix

| Pair | Shared files | Verdict |
| :--- | :--- | :--- |
| #41.8 vs `forbid` | none | Parallel is safe. |
| #41.8 vs #41.9 | `MasterDossierModal.tsx`, `transit_pocket_card.ts`, `TransitPocketCardModal.tsx`, `TransitPocketCardPrintView.tsx`, `translations.ts` | Sequence: #41.8 first. |
| `forbid` vs #41.9 | none | Parallel is safe. |

## Questions for the user (before dispatch)
1. #41.8: should the "no Schwabach/Valence/Girona/2,650" grep test exempt the seed and migration history files?
2. #41.8: confirm the pocket-card pet panel stays untouched until the revised #41.9 gate.
3. #41.8 offline tiles: preferred storage cap (a size in MB) for the pre-warm.
4. #41.9: which surfaces count as "in-car" for the revised Gate 1?
