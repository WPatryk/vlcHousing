# Ticket #41.7: Sunrise/Sunset Model for Darkness Warnings

**Module**: `src/lib/calculators/daylight.ts` (+ tests)  
**Branch**: `feat/41-7-daylight-model`  
**Skills**: `execute-ticket`, `tdd`  
**Priority**: **Tier 2 (Nice-to-have, may land en route)**  
**Depends on**: #41.2 (`DaylightProvider` interface)

---

## 🎯 Context & Objective
Darkness is set to `warn` by default. Published November 3–6, 2026 sunsets run from 16:50–16:46 in Nuremberg to 17:57–17:54 in Valencia (CET). The planner already accepts a `DaylightProvider`. This ticket implements one offline: no API, no dependency. See `docs/research/daylight-model-2026.md` for sources and current planner limitations.

**Approved W3 scope (2026-10-25):** pure `daylight.ts`, unit tests and integration tests with the merged engine. Default-provider wiring, route/workspace cards, translations and day-card display belong to #41.6. No shared engine changes are authorized here.

---

## 🏗️ Architectural Specification
- Implement the NOAA solar position algorithm (solar declination + equation of time, −0.833° altitude for sunrise/sunset) as `getDaylight(dateIso, lat, lng): { sunrise, sunset, civilDusk }` in UTC ISO.
- End-node evaluation is a follow-up engine gap: the merged engine passes start-node coordinates. The provider cannot recover a block endpoint from `(date, lat, lng)` alone.
- Default-provider wiring in the workspace and route cards is deferred to #41.6. Existing darkness modes:
  - `warn` → `AFTER_DARK` warning (the existing contract has no minutes-after-sunset field);
  - `forbid` → the block is infeasible;
  - `ignore` → skipped.
- Show sunrise and sunset on each day card in #41.6.

---

## ✅ Acceptance Criteria
- [x] Unit tests within ±3 min of published times for:
  - Warsaw, Nuremberg, Lyon and Valencia on 2026-11-03 → 06;
  - Valencia on 2026-06-21 (summer sanity check).
- [x] Golden scenario 1 from #41.2 yields `AFTER_DARK` only where expected. D12 switches to a daylight-only schedule when pins permit, retaining a pinned departure.
  - Captured then pinned: warn has predawn warnings on days 2–4; ignore skips the provider. Forbid returns the unchanged schedule as infeasible, so the scheduling-change clause remains unmet. See the sourced report; engine unchanged.
  - **Deferred to #41.6 Gate 1 (coordinator ruling, reviewer agreed):** (a) darkness is sampled at the block start, not the block end; (b) the warning has no minutes-after-sunset field; (c) `forbid` marks the plan infeasible instead of rescheduling. None is changed in #41.7.
  - **D12 follow-up, 2026-10-26:** scheduling clause implemented: future blocks wait for sunrise, bounded block partitions and overnight backtracking try daylight-safe schedules; explicit dark departure pins remain infeasible. Default R1 now fits with 9 minutes of slack. Original #41.7 delivery evidence above remains historical; follow-up receipts live in `evidence/41-forbid/`.
- [x] `pnpm verify` green (972 tests, exit 0) and `tsc --noEmit` exit 0 (see `evidence/41-7/verify.txt`, `tsc-noEmit.txt`).
