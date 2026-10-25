# Ticket #41.8: Active Route on Map, Offline Tiles, Pocket Card & Dossier Sync

**Module**: `src/components/maps/RouteAMap.tsx` (rename → `RouteMap.tsx`), `src/lib/maps/route_map_data.ts`, `src/lib/export/transit_pocket_card.ts`, `TransitPocketCardPrintView.tsx`, `RoadTripEmergencyPrintView.tsx`, `MasterDossierModal.tsx`, `public/sw.js` / `src/lib/pwa/service_worker_config.ts`  
**Branch**: `feat/41-8-map-and-dossiers`  
**Skills**: `execute-ticket`, `tdd`  
**Priority**: **Tier 2 (Nice-to-have, may land en route)**  
**Depends on**: #41.6

---

## 🎯 Context & Objective
The map, the offline tile cache and the printable dossiers still describe the old Route A: Nuremberg / Valence / Girona, 2,650 km, and pet data. They need to reflect the **active route and plan**, and offline tiles must cover whichever route is chosen.

---

## 🏗️ Architectural Specification
- **Map**
  - Draw the active route's composed polyline from the catalog, with the other routes as faint dashed lines that can be selected.
  - Markers for the current position, the day-end overnight nodes (locked = solid, suggested = outline) and borders.
  - Remove `ROUTE_A_WAYPOINTS` / `ROUTE_A_CORRIDOR_COORDS`. The Valencia neighbourhood data in `route_map_data.ts` stays, ideally moved to `valencia_map_data.ts`.
- **Offline tiles**
  - Pre-warm the `vlc-tiles-v1` cache for the active route's corridor at zoom 6–10 with a ~10 km buffer.
  - Trigger: an explicit "Download route for offline" button, showing size and progress. Respect a storage budget cap.
  - Re-run the download when the active route changes.
- **Pocket card & road emergency dossier**
  - Days, overnight stays (locked only, with addresses and booking references), border crossings, and emergency numbers for **each country on the active route** (add CH for R3).
  - Toll and vignette notes per route, and equipment status (3PMSF / socks).
  - Remove microchip/pet panels when the profile has 0 pets (#41.9).
- **Master dossier** shows departure and arrival anchors.

---

## ✅ Acceptance Criteria
- [ ] The map renders all 4 routes, with the active one highlighted. Switching routes updates it without a reload.
- [ ] Offline E2E: after "Download route", the route map tiles load while offline (mobile project).
- [ ] The printed pocket card for R3 includes the Swiss vignette and CH emergency numbers. R1 does not.
- [ ] No "2,650", "Schwabach", "Valence" or "Girona" literals remain outside route catalog data (grep test).
- [ ] `pnpm verify` and `pnpm test:e2e` green.
