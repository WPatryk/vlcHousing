# Complexity report

Measured with the installed ESLint legacy API and its `complexity` rule (threshold 10), against HEAD before this ticket. Reproduce with `node .scratch/adjustable-road-trip-final/evidence/69/measure-complexity.cjs`. The script reads source through git and lintText; it never edits it. Full per-function results: `complexity-results.json`; threshold exceptions: `complexity.txt`.

| Function | Before | After |
| --- | ---: | ---: |
| findTonightStops | new | 4 |
| candidatePreview | new | 5 |
| dayDrivingMinutes | new | 1 |
| TonightDraft | new (first draft 11) | 10 |
| TonightDraft save callback | new | 5 |
| TonightStopPanel | new | 2 |
| assertTonightStopWrite | new | 4 |
| complete-save transaction callback | 9 | 10 |
| complete-save schema check callback | 3 | 10 |
| writeSuggestedStay | 6 | 9 |
| OvernightStayCard | 7 (first draft 13) | 9 |
| OvernightStayCard save | 4 | 6 |
| buildHotelVault projection callback | 9 (first draft 11) | 10 |
| generateHotelSearchLink | new | 1 |

All new/touched functions, including callbacks and tests, are at most 10. No extra abstraction was introduced to hide branching: the Vault's fallback object includes the nullable URL, and existing form state/native controls are reused. Five unrelated existing functions in actions.ts remain above 10, unchanged: updateMilestoneAction 12, insertCargoBox 13, addPropertyAction 32, schedulePropertyViewingAction 20, addTransitReceiptAction 13.

The first direct ESLint command encountered the existing ESLint 9 flat-config default; the repo uses legacy eslintrc via Next. The corrected legacy API measurement uses the repository's actual config. Raw first attempt is retained in `complexity-initial.txt`; corrected measurements are in `complexity-results.json`.
