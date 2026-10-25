# Ticket #41.3: Trip Plan Persistence, Departure/Arrival Anchors & Fake-Data Purge

**Module**: `src/db/schema.ts`, `src/db/seed.ts`, `src/app/actions.ts` (trip actions via `safe_action`), `src/lib/calculators/relocation_profile.ts`, `HeaderHUD.tsx`, `dossier_deadlines.ts`  
**Branch**: `feat/41-3-trip-plan-persistence`  
**Skills**: `execute-ticket`, `tdd`, `codebase-design`, `domain-modeling`  
**Priority**: **Tier 1 (Must-have before 2026-11-01)**  
**Depends on**: #41.2 types (`DrivingLimits`, `TripAnchors`, `LockedStay`)

---

## 🎯 Context & Objective
Today nothing about the trip survives a reload:
- Checkpoint toggles live in `useState`.
- The only date is `relocationProfile.moveDate` (default `2026-11-15`), which every countdown and deadline uses.
- The seed ships fake but real-looking data: Nov 15–18 fuel receipts and "confirmed" hotel booking references like `IHG-99281-WAW`. During the real trip this is dangerous.

This ticket persists the plan and its settings, introduces separate **departure** and **arrival** anchors, and removes the fake data.

---

## 🏗️ Architectural Specification

### 1. Schema (Drizzle, applied with `pnpm db:push` locally **and** against Turso production)
- **`trip_plan`** (single household row):
  - route selection: `activeRouteId`, `entryLeg`
  - anchors: `departureAt`, `arrivalAt`, `days`, `pinnedAnchors` (e.g. `"arrival,days"`)
  - every `DrivingLimits` field as its own column (repo style: explicit columns, no JSON blobs)
  - equipment: `equipment3pmsf` (`yes|no|unknown`), `carriesSocksOrChains`
  - `updatedBy`, `updatedAt`
- **`trip_overnight_stays`**:
  - `nightIndex`, `nodeId`, `status` (`suggested|locked|cancelled`)
  - hotel details: `hotelName`, `address`, `phone`, `bookingRef`, `nightRateEur`, `parkingFeeEur`, `garageHeightLimitM`, `parkingSecurityType`, `notes`
  - Replaces the static `getDefaultTransitHotels()` data.
- **`trip_checkins`**:
  - position: `nodeId?`, `kmFromStart`, `source` (`tap|gps|odometer`), `odometerKm?`, `lat?`, `lng?`, `accuracyM?`
  - `at`, `createdBy`
  - Used by #41.5. The existing `transitLogs` stint table stays as it is.
- **`relocation_profile` vehicle additions**: `roofBoxFitted`, `vehicleHeightWithBoxM`, `roofLoadLimitKg` (75), `roofBoxSpeedCapKmh` (130), `loadedConsumptionLPer100Km` (8.5).

### 2. Departure vs arrival semantics
- Add `getTripDeparture(plan)` and `getTripArrival(plan)` helpers. Keep `relocationProfile.moveDate` as a **synchronized mirror of the arrival date** for backward compatibility, and document it as deprecated in `CONTEXT.md`.
- `HeaderHUD` counts down to departure while it's in the future, then to arrival.
- Audit every `moveDate` / `2026-11-15` consumer and map it to the right anchor:

| Consumer | Anchor |
| :--- | :--- |
| `DocumentExpiryTracker` (travel docs valid on travel day) | departure |
| `dossier_deadlines.ts` Warsaw items (handover, utilities, courier) | departure |
| `dossier_deadlines.ts` Spain items (padrón, NIE, Modelo 06 60-day window, DGT 30-day) | arrival |
| `transit_pocket_card.ts`, `MasterDossierModal.tsx` | both, displayed |
| `pet_transit_compliance.ts`, `PetTransitDossierModal.tsx` | departure (gated by #41.9) |
| `relocation_profile.ts` countdown | next upcoming anchor |

### 3. Server actions (`safe_action` + Zod)
- `saveTripSettingsAction`: anchors (exactly-two-pinned validation), limits, equipment, route selection.
- `upsertOvernightStayAction`, `lockOvernightStayAction`, `cancelOvernightStayAction`.
- `recordCheckinAction` / `undoCheckinAction`.
- Every action stamps `updatedBy` with the partner session (`Patryk | Marlena`).

### 4. Seed & fake-data purge
- Delete `getDefaultFuelEntries()` and the other sample receipt and stint seeds, plus the hard-coded booking references in `transit_hotels.ts` and the `"checked_in"` Warsaw departure in `getDefaultCheckpoints()`.
- Seed **one** `trip_plan` row with the defaults: R1 + S8/A4, arrival `2026-11-06T15:00:00+01:00`, pinned `arrival` (days derived), default limits, `equipment3pmsf: "unknown"`. Seed **no** overnight stays.
- Regenerate the Phase 3 road-trip milestones from the derived plan, one per day, titled from real node names, instead of the 4 hard-coded leg titles.
- Update the `ROADMAP.md` gantt Phase 3 bar and its title ("Target Move Date") to the new anchors.
- Update `e2e/database_bootstrap.ts` fixtures accordingly.

---

## ✅ Acceptance Criteria
- [x] Settings, stays and check-ins persist across reloads and across partner sessions (real-SQLite action tests: limits/stays/check-ins as Patryk visible as Marlena; browser E2E covers the arrival date because no limits UI exists until #41.4/#41.6).
- [ ] Exactly-two-anchors rule is enforced on the server, with field errors surfaced in the form. *(Server enforcement and field errors are done and tested; no anchor-pin form exists yet (#41.4/#41.6). Arrival-date errors surface in the existing Settings form.)*
- [x] No string matching `2026-11-15` remains outside the migration/deprecation notes (grep test `src/lib/trip_date_audit.test.ts`). Every former consumer reads an anchor helper.
- [x] No seeded receipts, stints or booking references exist in a fresh `pnpm db:seed`.
- [x] Turso production migration steps are documented in `docs/deployment-runbook.md` (documented only; not run, awaiting explicit user approval).
- [x] PL/EN translation parity for all new labels.
- [x] `pnpm verify` (898 tests) and `pnpm test:e2e` (50) green.

## 🚫 Out of scope
The UI for editing settings (#41.4 / #41.6), GPS (#41.5).
