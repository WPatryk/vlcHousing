# Ticket #41.7: Sunrise/Sunset Model for Darkness Warnings

**Module**: `src/lib/calculators/daylight.ts` (+ tests)  
**Branch**: `feat/41-7-daylight-model`  
**Skills**: `execute-ticket`, `tdd`  
**Priority**: **Tier 2 (Nice-to-have, may land en route)**  
**Depends on**: #41.2 (`DaylightProvider` interface)

---

## 🎯 Context & Objective
Darkness is set to `warn` by default. Early-November sunsets run from about 16:45 in Bavaria to about 18:05 in Valencia, so two 4h blocks plus breaks barely fit in daylight. The planner already accepts a `DaylightProvider`. This ticket implements one offline: no API, no dependency.

---

## 🏗️ Architectural Specification
- Implement the NOAA solar position algorithm (solar declination + equation of time, −0.833° altitude for sunrise/sunset) as `getDaylight(dateIso, lat, lng): { sunrise, sunset, civilDusk }` in UTC ISO.
- Evaluate a block against daylight at the **block's end-node coordinates**. When a block crosses a segment with a significant longitude change, use the coordinates where it ends.
- Wire it as the default provider in the workspace and route cards. Darkness modes:
  - `warn` → `AFTER_DARK` warning with "minutes after sunset";
  - `forbid` → the block is infeasible;
  - `ignore` → skipped.
- Show sunrise and sunset on each `TripDayPlan` day card.

---

## ✅ Acceptance Criteria
- [ ] Unit tests within ±3 min of published times for:
  - Warsaw, Nuremberg, Lyon and Valencia on 2026-11-03 → 06;
  - Valencia on 2026-06-21 (summer sanity check).
- [ ] Golden scenario 1 from #41.2 yields `AFTER_DARK` only where expected. Switching to `forbid` changes days or departure accordingly.
- [ ] `pnpm verify` green.
