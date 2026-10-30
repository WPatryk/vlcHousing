# Recorded progress with two selected trip choices

Before the fix, a departure on 3 November and desired arrival on 8 November could produce a four-day journey. Updating it from a check-in added that calculated four-day count as a third requirement. The planner rejected it because the two dates cover six calendar days. The workspace then showed the original journey; suggestions could disappear too.

The remaining plan and suggestions now use the selected pair, just like saving the trip. They start from the recorded distance at the later of the check-in time and the supplied current time. The calculation does not write or delete history. Bookings, held stops, daylight rules and the planner's input validation keep their existing contracts.

When arrival and days are selected, the existing permission to start the final day early is retained. This can change which suggestions rank first. The captured default delay case offers the Mulhouse held-stop choice under the ordinary stop-change title; the browser test follows that visible choice instead of assuming the extend-today kind is first.

The default delayed Wrocław check-in (4 November, 10:00, 373.7 km) can now meet the 6 November 15:00 arrival by starting its final day at 06:04, instead of the usual 07:00. Its slack is zero, so the header says "on track". The adjustment banner remains because driving blocks are stretched. The top Nürnberg suggestion starts its final day at 04:10. These starts follow the existing arrival-plus-days rule; driving-before-sunrise warnings still appear in warn mode, and forbid mode keeps its daylight constraints. This is a visible difference from the old "behind" header, not merely a changed suggestion order. Patryk explicitly chose "Allow early starts and show on track" on 30 October 2026. Keep this behavior and the existing daylight warnings/forbid limits. The regression now pins the captured 06:04 final-day start, zero slack/on-track status and continuing stretched-block banner.

## Technical references

- Base: `7be7f759190fc28d449294f0551d4702502c9dc2`; branch `fix/62-progress-pinned-anchors`.
- `red-workspace.txt`: ignored position reproduced before editing the workspace.
- `green-workspace.txt`: same focused regression passes after the smallest fix.
- `red-replan.txt`: suggestions independently reproduce the contradictory extra day count.
- `green-focused.txt`: first run after sharing the fix; identifies the changed default suggestion order.
- `green-matrix.txt`, `green-suggestion-pairs.txt`: all selected pairs across midnight, latest position/time, future booked/held nights and daylight modes.
- `capture-default.txt`: actual default-delay plan and suggestion order used to update the existing browser journey.
- `capture-real-daylight.txt`: later-target suggestion case with the real offline daylight provider.
- `verify.txt`: lint, 1,145 unit tests in 94 files and build passed before adding three more suggestion cases. The final rerun in verify-final.txt passed with 1,148 tests in 94 files and a successful build.
- `tsc.txt`: concurrent dev-server startup regenerated Next types during this attempt; `tsc-final.txt` is the subsequent successful sequential check.
- `e2e-focused.txt`: 11 existing journeys passed; the new test initially requested Dresden before it was among the next three checkpoints. The test now taps Wrocław first, matching the existing interface. The corrected full browser gate passed all 67 tests (e2e-full.txt).
- `install.txt`: frozen pnpm 9.15.5 install exited 0. The optional transitive better-sqlite3 package could not build under Node 24/Windows without Visual Studio; the app uses LibSQL and all actual unit/build checks passed.

## Complexity

| Function | Before | After |
| --- | --- | --- |
| planFromPosition | 7 | 6 |
| contextFor | 5 | 5 |
| runPlan | 7 | 7 |
| computeSavedTrip | 6 | 3 |
| selectedTripAnchors | Existing replan selector: 4 | Shared selector: 4 |

ESLint measured the functions; JSON and legacy-config warnings are retained alongside this note. All touched functions are within the batch limit of 10. The shared selector has three existing consumers: saved-trip calculation, workspace planning and re-plan suggestions.

Documentation impact: no domain terms or application defaults changed. This note and the batch ledger describe the corrected behavior. Historical roadmap receipts remain untouched.

Final gates: verify-final.txt exit 0 (lint, 1,148 tests/94 files, build); tsc-final.txt exit 0; e2e-full.txt 67 passed. Browser-proof.txt and browser/results.json establish EN/PL, desktop/mobile and touch targets, with zero touched console/page errors. T3 fallback details are in t3-preview-attempts.txt. No physical-device or Chrome DevTools-specific acceptance is claimed.
