# #68 complexity evidence

Measured with `evidence/68/measure-complexity.mjs` (the batch script with #68 output paths; ESLint `complexity` rule at threshold 0, `ESLINT_USE_FLAT_CONFIG=false`). HEAD `fde6488` is the before state. Full per-function lists: `complexity.json` (source) and `complexity-tests.json` (tests/E2E).

| File | Highest before | Highest after |
| --- | ---: | ---: |
| src/app/actions.ts | 32 | 32 (unchanged `addPropertyAction`) |
| src/components/transit/DrivingAllowancePanel.tsx | 10 | 10 |
| src/db/index.ts | 4 | 4 |
| src/db/schema.ts | 1 | 1 |
| src/lib/calculators/day_driving_allowance.ts | 6 | 6 |
| src/lib/calculators/trip_allowance.ts | 8 | 8 |
| src/lib/calculators/trip_planner.ts | 10 | 10 |
| src/lib/calculators/trip_planner_input.ts | 6 | 6 |
| src/lib/calculators/trip_settings.ts | 4 | 5 |
| src/lib/calculators/trip_workspace.ts | 8 | 8 |

| Touched/new function | Before | After |
| --- | ---: | ---: |
| `trip_planner.ts#canStartEarly` | 6 | 8 |
| `trip_planner.ts#nextDayStart` / `isLockDateMissed` / `buildDay` / `searchContexts` | 1 / 2 / 10 / 5 | 1 / 2 / 10 / 5 |
| `trip_planner_input.ts#resolveAnchors` / `assertValidLimits` | 6 / 4 | 6 / 5 |
| `day_driving_allowance.ts#departureTimeForDate` / `setDepartureTime` | new | 4 / 3 |
| `trip_settings.ts#computeSavedTrip` | 4 | 5 |
| `trip_workspace.ts#remainingPosition` / `departureToday` | 4 / new | 4 / 5 |
| `trip_allowance.ts#previewDrivingAllowance` | 8 | 8 |
| `trip_allowance.ts#changedDepartureDates` / `isDateRefused` / `stayConflicts` / `previewDepartureException` | new | 3 / 2 / 2 / 4 |
| `actions.ts#saveCompleteTripAction` transaction callback | 10 | 9 |
| `actions.ts#withStoredDayRules` / `assertDayRulesWrite` (replaces `assertDrivingAllowanceWrite`, 4) | new | 3 / 7 |
| `DrivingAllowancePanel.tsx#AllowancePreview` / `DrivingAllowancePanel` | 10 / 8 | 10 / 9 |
| `DrivingAllowancePanel.tsx#departureDates` / `DepartureReview` / `DepartureDraft` / `DepartureSection` | new | 5 / 7 / 10 / 5 |

`DepartureDraft` first measured 11; clearing the time input now resets to the normal start inside the input handler, which brought it to 10. `withStoredDayRules` moves the absent-keeps-stored rule out of the transaction callback so adding the second rule list did not push it over 10. No existing function got worse beyond the table; existing higher counts in `actions.ts` are untouched.

## R2 (measured against HEAD `d5435cf` with `measure-complexity-r2.mjs`; full lists in `complexity-r2.json`)

| Touched/new function | Before | After |
| --- | ---: | ---: |
| `server_clock.ts#serverNow` | new | 4 |
| `trip_allowance.ts#previewDepartureException` | 4 | 5 |
| `DrivingAllowancePanel.tsx#DepartureSection` | 5 | 6 |
| `actions.ts#assertDayRulesWrite` | 7 | 7 |

`e2e/server.ts`: function complexity unchanged. No other function changed.
