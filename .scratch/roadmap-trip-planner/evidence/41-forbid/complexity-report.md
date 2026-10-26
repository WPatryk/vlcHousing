# Complexity

ESLint complexity rule, repository legacy config, raw results beside this report. All changed/new production functions and callbacks are at most 10. No suppression or dependency added.

| Function | Base | Current |
| --- | ---: | ---: |
| format | 2 | 3 |
| advance | 10 | 10 |
| buildDay | 6 | 10 |
| solve | 2 | 3 |
| isForbiddenDark | 1 | 1 |
| findSchedule | 6 | 4 |
| classifyApplication | 5 | 6 |
| planFromPosition | 6 | 7 |
| runPlan | 6 | 7 |
| BlockLine | 1 | 2 |
| DayCard | 4 | 4 |
| vault load | 7 | 7 |

New: waitForSunrise 3, partitionBlocks 3, scheduleBlocks 7, scheduledDarknessWarnings 1, actualDayIndex 2, searchContexts 5, scheduleInMode 4. Nested callbacks are also measured in the raw JSON. The runPlan base was reconstructed from the fixed base commit for measurement after the review fix; the planner/workspace/vault baselines were recorded before their logic edits.

Validation: focused planner/re-plan/workspace regression suite (255 tests) and full verify (1125 tests/build) passed after review fixes. Final browser receipt is recorded separately in LEDGER.md.

Round-2 correction: buildDay remains 10, advance remains 10 (complexity-review2.json). Removed the now-unneeded actualDayIndex helper. Only the elapsed/display clock bound changed; driving schedules and input anchors remain intact. Updated full verify passes 1135 tests in 94 files; tsc passes. Earlier counts above are historical checkpoints.

CI cleanup correction: production source is unchanged from the round3 CLEAR head. The E2E cleanup hook remains complexity1; all new contention-probe callbacks are <=10 (complexity-ci-cleanup.json). The child script only opens/holds/commits one local write and uses a bounded1000ms hold; cleanup uses the repository's existing5000ms busy-timeout convention.
