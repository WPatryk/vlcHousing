# Complexity evidence

Measured with the installed ESLint complexity rule (threshold zero); every function and callback is listed in complexity.json, with HEAD as the before state. No new/touched function exceeds 10; the existing high-count functions in actions.ts are unchanged. Test callbacks are in complexity-tests.json.

| File | Highest before | Highest after |
| --- | ---: | ---: |
| src/app/actions.ts | 32 | 32 |
| src/components/workspaces/RoadTripWorkspace.tsx | 8 | 8 |
| src/db/index.ts | 4 | 4 |
| src/db/schema.ts | 1 | 1 |
| src/lib/calculators/trip_planner.ts | 10 | 10 |
| src/lib/calculators/trip_planner_input.ts | 6 | 6 |
| src/lib/calculators/trip_planner_types.ts | new | 0 |
| src/lib/calculators/trip_replan.ts | 9 | 9 |
| src/lib/calculators/trip_settings.ts | 4 | 4 |
| src/lib/calculators/trip_workspace.ts | 8 | 8 |
| src/lib/i18n/translations.ts | new | 0 |
| src/components/transit/DrivingAllowancePanel.tsx | new | 10 |
| src/lib/calculators/day_driving_allowance.ts | new | 6 |
| src/lib/calculators/trip_allowance.ts | new | 9 |

The UI separates reviewing/accepting a proposal from editing/saving it. The remaining-position calculation keeps the existing planning function below 10. These are responsibility boundaries needed for the complexity gate, not general-purpose helpers or speculative options. Existing planner search functions retain their original limits; per-date allowance resolution is shared by search, warning checks and suggestions.

## R2 (repair round)

Re-measured with `measure-complexity.mjs`; HEAD (`8f7bba0`, candidate `19d0f26`) is now the before state, so `complexity.json`/`complexity-tests.json` compare the R2 working tree to the R1 candidate.

| Touched function | R1 | R2 |
| --- | ---: | ---: |
| `trip_workspace.ts#remainingPosition` | 5 | 4 |
| `trip_workspace.ts#todayStartKm` (split out of `remainingPosition`) | new | 6 |
| `trip_allowance.ts#previewDrivingAllowance` | 9 | 8 |
| `trip_allowance.ts#isPositionIgnored` (split out to keep the preview below 10) | new | 5 |
| `actions.ts#saveCompleteTripAction` transaction callback | 9 | 10 |
| `DrivingAllowancePanel.tsx#AllowanceDraft` | 10 | 10 |
| `DrivingAllowancePanel.tsx#AllowanceReview` (now renders the pins note and block-rule copy) | 4 | 5 |
| `useActiveTrip.ts#useActiveTrip` | 2 | 2 |

The highest per-file counts are unchanged except `DrivingAllowancePanel.tsx` (still 10) and `trip_allowance.ts` (9 → 8). Existing higher counts in `actions.ts` are untouched.
