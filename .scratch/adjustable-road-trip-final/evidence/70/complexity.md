# Complexity

Measured with the installed ESLint legacy API and the repository config, comparing HEAD with the working tree. Reproduce with `node .scratch/adjustable-road-trip-final/evidence/70/measure-complexity.cjs`. All changed/new TypeScript files, including tests, are included. `complexity-results.json` contains every function before/after. `complexity.txt` lists functions over 10.

| Function | Before | After |
| --- | ---: | ---: |
| complete-save transaction callback | 10 | 8 |
| complete-save schema refinement | 10 | 10 |
| claimPlanVersion | 2 | 2 |
| ReplanBanner | 5 | 5 |
| RoadTripWorkspace | 9 | 9 |
| settingsForCompleteSave | new | 3 |
| cancelHeldNights | extracted | 4 |
| restorePreviousTrip | new | 8 |
| previewPreviousPlan | new | 9 |
| hasBookingConflict | new | 2 |
| isDifferentRoute | new | 3 |
| PreviousPlanDraft | new | 10 |
| PreviousPlanReview | new | 8 |
| PreviousPlanDays | new | 1 |
| RestoreButton | new | 6 |
| restore callback | new | 6 |

The previous-plan preview is separated from its save controls and data loading; the current day cards remain unchanged and editable. Settings selection and held-stop release have named transaction helpers, keeping the complete-save callback below 10. These small responsibility splits satisfy the brief's explicit complexity bound despite the normal preference to wait for three callers before extracting helpers.

The only functions above 10 are untouched existing actions: updateMilestoneAction (12), insertCargoBox (13), addPropertyAction (32), schedulePropertyViewingAction (20), addTransitReceiptAction (13). Their measurements are unchanged. No new/touched function exceeds 10.

Behavior checks: the focused action/planner/banner suite and full gates are recorded in `VERIFICATION.md`.

## Repair round 2

Measured against HEAD `8716e11` with `node .scratch/adjustable-road-trip-final/evidence/70/measure-complexity-r2.cjs` (same script, writes `complexity-r2-results.json`; functions over 10 in `complexity-r2.txt`, unchanged untouched actions only).

| Function | Before | After |
| --- | ---: | ---: |
| claimPlanVersion | 2 | 5 |
| updateRelocationProfileAction transaction callback | 7 | 7 |
| PreviousPlanReview | 8 | 8 |
| PreviousPlanStays | new | 3 (row callback 4) |
| RoadTripWorkspace | 9 | 9 |
| openPreviousPlanFromUndo | new | 3 |

No new/touched function exceeds 10.
