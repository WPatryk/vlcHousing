# Adjustable road trip — batch #66–#70 summary

All five tickets are merged into master and closed. Merging deploys the app automatically, and each deploy added one empty column to the live database. Nobody has checked the live site or the phones yet. That is #71.

## What changed for the traveller

- **Safe saves for both partners (#66).** A trip change saves completely or not at all. If the other partner changed the plan first, your screen says so and asks you to reload instead of overwriting their change.
- **Today's driving allowance (#67).** In Road Trip you can set how long to drive today, or on every remaining day, and see the effect before saving: tonight's stop, remaining nights, Valencia arrival and hotel cost.
- **A different departure time for one day (#68).** Any later trip day can start at its own time, for example 09:30. Today and earlier days cannot be changed.
- **Tonight's stop and hotel search (#69).** The app suggests up to three reachable listed towns for tonight, including "stop within another N hours". Each one has a Google Maps hotel search. You save the hotel's name, address and booking link in the Overnight Stay Vault, as tentative or booked.
- **Restore the previous plan (#70).** The app keeps one previous plan, with the day rules and hotel details, for both partners. You can preview restoring it from where the car actually is now. Undo after a re-plan option opens this same preview.

## What is live

| Ticket | PR | Merged as | New column added to the live database |
| --- | --- | --- | --- |
| #66 | #77 | 3430f8f | `trip_plan.plan_version` |
| #67 | #78 | b084da3 | `trip_plan.day_driving_allowances` |
| #68 | #79 | 0fea49b | `trip_plan.day_departure_times` |
| #69 | #87 | c9dc81a | `trip_overnight_stays.booking_url` |
| #70 | #88 | a1cb435 | `trip_plan.previous_plan` |

Final master a1cb435 passed typecheck, 1302 unit tests with lint and build, and 98 browser tests on a local test database.

## What stopped, and why

- **Stalled for about 3.5 hours overnight.** The #68 builder finished at about 02:31, but its report did not wake the coordinator. Work resumed at 06:13, when you asked. Nothing was lost.
- **GPT hit its usage limit twice.**
  - During #67, its work was already complete.
  - During #70, the code was done and its last browser run finished on its own.
  - Both times Claude made the review fixes, and Gemini then reviewed instead of Claude.
- **One browser-test crash on #70.** The test machinery crashed (Windows access violation) before any test ran. The one allowed rerun passed 98/98.
- **The T3 preview browser timed out.** All browser proof uses Playwright Chromium instead. There was no Chrome DevTools, real phone or Safari check.
- **The sleep step was dropped at your request.** Keep-awake is stopped at the end, and nothing puts the PC to sleep.
- **#65 has no independent review on record.** PR #76 was merged before this batch. This is recorded as a known gap, not redone.

## Decisions for Patryk to review

All of them are listed in `.scratch/adjustable-road-trip-final/LEDGER.md`, under "Decisions for Patryk to review". The ones most worth checking:

1. A 12-hour allowance still caps driving at 10 hours while the trip uses two 5-hour blocks. The screen explains this and points to the block setting (#67).
2. Departure and arrival are still typed as full date-time text in the allowance panel, not picked from a calendar (#67).
3. On the test server only, "today" is fixed at 1 Nov 2026 10:00, so the browser tests keep passing after that date. The live app always uses the real clock (#68).
4. Hotel details are entered in the Vault after choosing the town. The folded pocket card still shows only booked hotels' name and phone (#69).
5. Every trip edit replaces the previous plan. Settings saves replace it only when they change the arrival date. A previous plan on another route cannot be restored (#70).
6. Undo after a re-plan option now opens the restore preview instead of undoing instantly (#70).

## What to try on the phones (#71)

1. Both phones: change today's driving allowance on one phone, save it, then reload the other. Both should show the same plan.
2. Edit on phone A, then try to save an older screen on phone B. Phone B should ask you to reload.
3. Set a 09:30 start for 5 November and check the day card and documents.
4. Open tonight's stop. Tap a hotel search link, then save a hotel as tentative and later as booked.
5. Make a change, then use "Preview previous plan" and restore it. Check the hotel details come back.
6. Turn on airplane mode: plan edits should be refused, and check-ins should still queue.

## Technical reference

- **Records:**
  - `.scratch/adjustable-road-trip-final/LEDGER.md`, `RESUME.md`, `CHECKLIST.md`
  - per ticket: `evidence/<n>/HANDOFF.md`, `VERIFICATION.md`, `review-round-*.md`, `coord-*.txt`
- **Final gates:** `evidence/FINAL/final-gates.txt`, `final-typecheck.txt`, `final-verify.txt`, `final-e2e.txt`. Node v24.21.0, pnpm 9.15.5 via corepack, E2E_PORT 3166, isolated `.e2e/properties.db`.
- **Models:** coordinator claudeAgent_claude_personal/claude-opus-5-5.
  - **Builders:** codex/gpt-6.1-sol (reasoningEffort medium, serviceTier default), with claude-opus-5-5 (effort medium) as fallback.
  - **Reviewers:** from a family that contributed no code to that ticket, either claude-opus-5-5 or antigravity/gemini-4-argon-high.

  | Ticket | Built by | Repaired by | Reviewed by |
  | --- | --- | --- | --- |
  | #66 | GPT | GPT | Claude, Claude |
  | #67 | GPT | Claude | Claude, Gemini |
  | #68 | Claude | Claude | Gemini, Gemini |
  | #69 | GPT | GPT | Claude, Claude |
  | #70 | GPT | Claude | Claude, Gemini |
- **Merges:** each merge used `gh pr merge <n> --merge --match-head-commit <cleared SHA>`, with all checks passing, before the 3 Nov 06:00 cut-off.
- **Keep-awake:** PID 31276, started 2026-10-30 21:55 Europe/Warsaw, stopped at the end. The sleep helper was not launched, at your request.
