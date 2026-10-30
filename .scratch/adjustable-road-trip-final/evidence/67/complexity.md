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
