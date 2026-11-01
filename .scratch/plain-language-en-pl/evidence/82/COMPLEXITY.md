# Complexity check

ESLint complexity counts against base `9cf238f`. Existing larger functions do not gain branches; all new source/test functions stay at or below 10. No broad calculation refactor was added for this wording task.

| Function | Before | After |
| --- | ---: | ---: |
| EditMilestoneModal | 22 | 22 |
| MissionControlWorkspace | 12 | 10 |
| HandoverItemModal | 35 | 34 |
| HandoverProtocolModal | 20 | 15 |
| HandoverRoomInventory | 13 | 8 |
| HandoverSummaryHUD | 20 | 6 |
| calculateWarsawExit | 12 | 12 |
| calculateCargoLogistics | 11 | 9 |
| calculateHousingSolvency | 16 | 15 |
| calculateValenciaLanding | 28 | 28 |
| deriveActionItems | 29 | 29 |

The meter-card callback decreased from 16 to 15; the item-submit callback decreased from 13 to 10. New browser functions have a maximum of 7, and the new unit-test functions have a maximum of 1 (`test-complexity.json`). New shared helpers were added only for existing concrete uses: task status feedback has three screen callers, and handover labels have multiple meter/key/room/category callers.

Behavior checks: focused rendering tests, existing pure calculation/validation tests, required typecheck and verify, and full isolated browser suite (final result in VERIFICATION.md). Raw measurements: complexity-raw.json and complexity-final.txt.
