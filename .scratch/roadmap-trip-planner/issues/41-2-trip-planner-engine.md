# Ticket #41.2: Trip Planner Engine — Pure Day/Block Scheduler with Pinned Anchors

**Module**: `src/lib/calculators/trip_planner.ts` (+ `trip_planner.test.ts`)  
**Branch**: `feat/41-2-trip-planner-engine`  
**Skills**: `execute-ticket`, `tdd`, `codebase-design`, `cyclomatic-complexity`  
**Priority**: **Tier 1 (Must-have before 2026-11-01)**  
**Depends on**: #41.1 types. Development can start on a fixture route before the catalog data lands.

---

## 🎯 Context & Objective
A deterministic, offline, pure function that turns a route, a position, pinned time anchors, driving limits, and locked overnight stays into a day-by-day plan. It must also say whether that plan is feasible and how much slack it leaves. All UI, persistence and re-planning build on it.

---

## 🏗️ Architectural Specification

### 1. Inputs
```ts
interface DrivingLimits {
  preferredBlockMinutes: number;   // 240
  maxBlockMinutes: number;         // 300
  maxBlocksPerDay: number;         // 2
  maxDailyDrivingMinutes: number;  // 600 (hard cap, wheel time)
  dayElapsedWarnMinutes: number;   // 660 (soft warning, leave → check-in)
  midBlockStopMinutes: number;     // 15
  mainBreakMinutes: number;        // 60
  earliestStartLocalTime: string;  // "07:00"
  darkness: "warn" | "forbid" | "ignore";
  paceKmh: number;                 // 105 average moving speed
  speedCapKmh?: number;            // 130 with roof box; pace = min(pace, segment limit, cap)
}

interface TripAnchors {            // exactly two of three must be set
  departureAt?: string;            // ISO with offset
  arrivalAt?: string;              // ISO with offset, e.g. 2026-11-06T15:00:00+01:00
  days?: number;
}

interface TripPosition { kmFromStart: number; at: string; }   // default: origin, departureAt
interface LockedStay { nightIndex: number; nodeId: string; }
interface DaylightProvider { (date: string, lat: number, lng: number): { sunrise: string; sunset: string } }

function planTrip(input: {
  route: ComposedRoute; anchors: TripAnchors; limits: DrivingLimits;
  position?: TripPosition; lockedStays?: LockedStay[]; daylight?: DaylightProvider;
  vehicleHeightM?: number; equipment?: { has3pmsf: "yes" | "no" | "unknown"; carriesSocksOrChains: boolean };
}): TripPlan;
```

### 2. Output
```ts
interface TripPlan {
  feasible: boolean;
  derived: { departureAt: string; arrivalAt: string; days: number };   // the third anchor filled in
  slackMinutes: number;                                                // vs pinned arrival (negative = late)
  totals: { km: number; drivingMinutes: number; nights: number };
  days: PlannedDay[];
  warnings: PlanWarning[];          // typed codes, not strings: DAILY_CAP_EXCEEDED, DAY_TOO_LONG, AFTER_DARK, SEASONAL_RULE_UNMET, NO_OVERNIGHT_FITS_HEIGHT, LOCKED_STAY_UNREACHABLE...
}
interface PlannedDay {
  date: string; startAt: string; endAt: string; startKm: number; endKm: number;
  blocks: Array<{ startAt: string; endAt: string; fromKm: number; toKm: number; stops: Array<{ atKm: number; minutes: number; kind: "mid_block" | "main_break" }> }>;
  overnightNodeId?: string;         // undefined on arrival day
  lockedStay: boolean;
  warnings: PlanWarning[];
}
```

### 3. Behaviour rules
- **Two of three anchors.** Validation error if fewer than two, or three that contradict each other.
  - `arrival + days` → departure. Day 1 starts at `earliestStartLocalTime` on arrival date − (days − 1), unless the last day needs an earlier start.
  - `departure + arrival` → minimum days that fit.
  - `departure + days` → arrival.
- **Initial plans use preferred blocks.** `maxBlockMinutes` / `maxDailyDrivingMinutes` are only reached when needed to stay feasible, and every stretched day carries a warning.
- **Overnight snapping.** A day's natural end km snaps to the nearest `overnight_candidate` that keeps the day within limits. Ties go to the earlier node, so days never overshoot. When `vehicleHeightM` is known, candidates with `typicalGarageHeightM < vehicleHeightM + 0.05` are skipped and `NO_OVERNIGHT_FITS_HEIGHT` is raised if none remain.
- **Locked stays are fixed waypoints.** The plan is solved between them. If a locked stay can't be reached within the hard cap, the result is `LOCKED_STAY_UNREACHABLE`, never a silent move.
- **Position.** When `position` is given, only km > `position.kmFromStart` are planned, starting at `position.at`. This is the re-plan primitive used by #41.6.
- **Darkness.** Without a `daylight` provider, darkness is not evaluated (#41.7 supplies one). `forbid` makes after-dark blocks infeasible, and `warn` adds `AFTER_DARK`.
- **Seasonal rules.** A plan is flagged when a `dated_zone` rule is active on the date the segment is driven and the equipment doesn't satisfy it. `weather_triggered` rules always surface as informational.
- **Time zones.** PL, DE, CH, FR and ES are all CET (CEST ended 2026-10-25). Compute in UTC and format per node timezone anyway (`Europe/Warsaw` … `Europe/Madrid`) so DST edges stay correct.

### 4. Golden scenarios (must be unit tests)
1. R1 + S8/A4, arrival 2026-11-06 15:00, days unset, default limits → **4 days**, departure on 2026-11-03, `feasible`, every day ≤ 2 × 4h.
2. Same, but `days: 3` → feasible only by stretching to 5h blocks, with `DAY_TOO_LONG` / stretched-block warnings.
3. Same, `days: 2` → infeasible (`DAILY_CAP_EXCEEDED`).
4. R2 on 2026-11-04 with `has3pmsf: "no"`, no socks → `SEASONAL_RULE_UNMET` on the A75 segment. With socks → clear.
5. Position at Mulhouse 2026-11-04 18:00, locked stay night 3 at a Narbonne node → remaining plan respects the lock, and the slack is reported.
6. Vehicle height 2.05 m → candidates with a 2.0 m garage are skipped.

### 5. Glossary
Add **Driving Block**, **Pinned Anchor**, **Slack**, **Locked Stay** and **Re-plan** to `CONTEXT.md`.

---

## ✅ Acceptance Criteria
- [x] `planTrip` is pure: no `Date.now()`, no I/O. The clock comes in through `position.at` / anchors.
- [ ] All 6 golden scenarios pass, plus edge cases: zero remaining km (arrived), position past a locked stay, invalid anchors. **Partly met:** goldens 1, 3, 4, 5, 6 and all edge cases pass; golden 2 as written (arrival pinned 15:00 + days 3 → feasible) is infeasible on the real catalog, see `evidence/41-2/real-run.md`.
- [x] Cyclomatic complexity per function ≤ 10 (repo `cyclomatic-complexity` skill).
- [x] `pnpm verify` green.

## 🚫 Out of scope
Persistence (#41.3), UI (#41.4 / #41.6), sunset maths (#41.7), traffic.
