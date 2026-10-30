# Keep the Polish entry leg attached to recorded progress

Before the fix, an entry-leg change could keep check-ins measured against a different Polish approach. Route-change confirmation did not prevent this. The first real-action regression recorded a departure check-in and then changed S8/A4 to A2: the unsafe write succeeded (`red-entry-write.txt`).

Now both entry legs remain available before any check-in. Once any stored check-in exists, including an old row without a corridor or progress saved on another corridor, changing the shared entry leg is rejected. The form also checks its durable local queue before sending a change. Existing check-ins are neither rewritten nor deleted.

Every settings writer sends the corridor and entry leg it last saw. A stale form, corridor card, re-plan apply or undo cannot put back an older selection. Confirmed corridor switching retains its existing rule: leaving a corridor with progress requires confirmation, and switching back restores that corridor's own progress.

## Verification

- `red-entry-write.txt`: unsafe real server action accepted before the correction; new guard rejects it.
- `red-queued-entry.txt`: form sent a change despite a queued local check-in before the client correction.
- `green-entry-write.txt`, `green-guards-client.txt`: real local SQLite action tests and component checks pass for stored/legacy/other-corridor progress, stale forms, pre-progress switches, required expected-entry metadata, queued check-ins and English/Polish explanations.
- `verify.txt`: lint, 1,154 tests in 94 files and production build passed.
- `tsc.txt`, `tsc-final.txt`: explicit type checking passed before and after the build.
- `e2e-focused.txt`: all 14 journeys passed, including three new entry-leg cases and the existing route/re-plan/booking cases. The full suite passed all 70 tests (e2e-full.txt). All four actual-app browser views passed (browser-proof.txt, browser/results.json).

## Complexity

| Function | Before | After |
| --- | --- | --- |
| assertRouteWrite | 5 | 8 |
| TripSettingsPanel submit | 8 | 8 |

ESLint before/after JSON records all touched functions and callbacks; all remain within the batch limit of 10. No new dependency, schema change, general saving-system redesign or extra implementation worker was needed.

## Technical references

- Base: `8454affe343b026c906b5b150ea8c2f5c386714e`; branch `fix/63-protect-entry-leg` in the bound isolated working copy.
- The transaction reads only check-in corridor IDs to distinguish any progress (entry-leg protection) from current-corridor/legacy progress (corridor confirmation). Check-in data stays unchanged.
- All three callers of `saveTripSettingsAction` now supply `expectedEntryLeg`: settings form, corridor cards and re-plan persistence. Validation excludes this write metadata before calculating the saved trip.
- Tests and browser runs use local SQLite only, with fresh `.e2e` data and reserved port 3026. TURSO environment/configuration absence is checked before runs; no main-checkout server, household data or remote database access.
- Documentation impact: current AGENTS guard notes and the existing Entry Leg/Route switch glossary definitions reflect this protection. Dated roadmap receipts are preserved.

- Browser proof repeated pre-progress entry selection, stale partner rejection, queued and stored check-in protection, sync, confirmed corridor switch and restored225km in English/Polish at1440x900 and390x844. All measured controls≥44px, zero console/page errors across both partner contexts. Four screenshots clearly show the blocked-change explanation; capture-blocked.mts corrects framing of the long phone form.
- T3 preview was attempted afresh in an owned tab; two inspections timed out on the same step. The raw errors and justified Playwright fallback are recorded in t3-preview-attempts.txt. No physical Safari/Firefox or Chrome DevTools-specific acceptance is claimed.
- Own manual server was stopped after verifying its listener's parent command belongs to this worktree. The final sequential tsc-final.txt passed afterward.
