# Complexity evidence

Measured on the final application tree with the installed ESLint complexity rule at threshold zero so every function/callback is reported. Full locations and counts are in complexity.json. Base is HEAD 8e43331 (application source equals master 85797f7).

| File | Highest before | Highest after |
| --- | ---: | ---: |
| src/app/actions.ts | 32 | 32 |
| src/app/page.tsx | 1 | 2 |
| src/components/CommandCenterApp.tsx | 21 | 21 |
| src/components/transit/ReplanBanner.tsx | 6 | 7 |
| src/components/transit/RouteComparisonCards.tsx | 8 | 8 |
| src/components/transit/TransitHotelVaultCard.tsx | 8 | 7 |
| src/components/transit/TripDayPlan.tsx | 8 | 7 |
| src/components/transit/TripSettingsPanel.tsx | 9 | 9 |
| src/components/transit/replan_persistence.ts | 8 | 4 |
| src/components/useSyncedProfileDates.ts | 4 | 4 |
| src/components/wizard/SettingsModal.tsx | 85 | 85 |
| src/components/wizard/SetupWizardModal.tsx | 63 | 63 |
| src/db/index.ts | 4 | 4 |
| src/db/schema.ts | 1 | 1 |
| src/lib/actions/trip_validation.ts | 9 | 9 |
| src/lib/i18n/translations.ts | 0 | 0 |
| src/db/trip_version.ts | new | 2 |
| src/components/transit/TripWriteFeedback.tsx | new | 4 |

Every new or changed function/callback is at most 10 except the existing large view functions listed below, whose counts are unchanged. No unrelated high-complexity functions were edited.

| Function / transaction | Before | After |
| --- | ---: | ---: |
| Complete trip save transaction | new | 8 |
| claimPlanVersion | new | 2 |
| writeSuggestedStay (three callers) | new | 6 |
| Booking save transaction | new | 6 |
| Connection upgrade transaction | 6 | 7 |
| Profile/arrival transaction | 6 | 7 |
| Lock-stay transaction | 9 | 9 |
| Replan apply | 3 | 2 |
| Replan undo callback | 3 | 7 |
| Automatic-adoption result callback | 3 | 4 |
| CommandCenterApp view | 13 | 13 |
| Existing keyboard listener | 21 | 21 |
| SettingsModal view | 85 | 85 |
| SetupWizardModal view | 63 | 63 |

No unrelated refactoring, new dependency, interface hierarchy or generic transaction framework. Existing lock checks were kept visible in each action; the shared stay writer has three real callers (complete save, standalone suggestion, booking save). Tests cover the public actions and rendered journeys.

Touched and new test/E2E functions were also measured in complexity-tests.json; their highest complexity is 10 (none above 10).

## Repair round 2

Measured against committed R2 starting HEAD dbb50ae. Exact ESLint locations/counts are in r2-complexity-before.json and r2-complexity.json (installed rule, threshold zero). Earlier numbers above are historical R1 measurements.

| Touched function | Before R2 | After R2 |
| --- | ---: | ---: |
| RoadTripWorkspace | 8 | 8 |
| Complete-save transaction callback | 8 | 9 |
| Setup wizard handleNext | 8 | 8 |
| claimPlanVersion (comment correction only) | 2 | 2 |
| New setup test callbacks | — | 1 |
| New stale-route action test | — | 1 |
| Complete-save E2E callbacks (highest) | 2 | 3 |
| Entry-leg E2E callbacks | 1 | 1 |
| Transit-execution E2E callbacks (highest) | 8 | 8 |

All new/touched logic remains <=10. The existing setup view stays at 63; its unchanged JSX is outside the repaired callback. Existing unrelated actions reach 32 and are untouched. No new abstraction or dependency.
