# Ticket 84 implementation handoff

Uncommitted candidate on branch `feat/84-plain-language-pets-valencia` (base `91b11e0`), worktree `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-80-plain-language-shared`. Ticket 84 is not complete: the coordinator owns review, commit, push, PR, merge and issue updates. Contributor: Anthropic Claude Opus 5.5 only. No nested agents were started.

## What people can do

- **Pets page.** Title, profile line, progress, alert, step list, empty list, add and edit dialogs, travel-mode cards and the clinic list read naturally in English and Polish. Step toggles say what they do and whether the step is done. Delete asks with the step's own title. Target dates use the trip date format; "Both" shows as "Razem". The flight and train facts are unchanged; the raw `$\le$` text is gone. The clinic list is labelled as a saved list, not a verified one. The pet travel papers window says the printed pass is in English.
- **Life in Valencia.** Paperwork cards, appointments (padrón, NIE Verde, Tasa 790-012), healthcare (SIP), bank and direct debits (SEPA), pet register (RIVIA) and car registration (DGT) explain what the step is for, who needs it, what to prepare and what to do next. Official names stay, with a plain explanation beside them. Fees, deadlines and legal references keep their exact values, now in the shared money format ("12,00 €" in Polish).
- **Car registration (DGT).** The helper says whether the Modelo 06 exemption applies instead of always claiming "100% saved", names the two other conditions the calculator already checks, and shows "No fee" for deregistering in Poland instead of "Exempt". The 60-day slider has a label ("Days since padrón registration" / "Dni od zameldowania (padrón)") and its deadline text explains the rule. The Road Trip card button now says "Open car registration steps".
- **Print controls.** "Preview A4" and the print buttons inside Polish dialogs are Polish. Printed pages are unchanged (#85).
- The two #83 notes on the Polish paperwork card are fixed (sentence case; translated stream titles and time windows).

## How it was built

- Text lives in `translations.ts` (new `dgtMatriculation` group; updated `petTransit`, `roadTrip.dgt*`, print-button keys). Calculator text that the screen shows uses small per-language tables in the calculator, picked by step number or id, with English as the default so print views and existing callers keep their output.
- Reused: `fillTemplate`, `formatMoney`, `formatTripDate`, `formatNumber`, `tasksUI.markDone`, `tasksUI.deleteConfirm`, `common.*`, `masterDossier.previewAction`. No new dependency, schema, migration or environment change.
- Saved household data (pet steps, notes, titles) is shown as saved. Seeded pet steps stay English (saved-data exception).
- **Two validators were restructured, with identical results.** `validateRiviaPrerequisites` (required fields read from one list) and `validateSipPrerequisites` (pathway checks read from two tables) changed only to offset the +1 complexity from the new `language` parameter. Same messages, same order; 809 related unit tests and the full suite pass. Details in COMPLEXITY.md. No fee, deadline, threshold or formula changed.
- Touched controls are at least 44 px; dialog headers wrap on phones; the pets step row wraps (it overflowed 13 px at 390 px).

## Proof

Type check and `pnpm verify` pass. **Full browser run 3 passed 119 of 119 (exit 0, no retries) on the unchanged files, with failure traces enabled; no trace was needed.** Earlier history, kept as recorded: Run 1 was 118 of 119: the trip-save spec at 390 px in Polish (save message did not appear); that spec then passed 5 of 5 alone. Run 2, on the same unchanged files, was also 118 of 119, but a different test failed: the departure-time spec at 390 px in English, only because the browser logged one `net::ERR_FAILED` console message. A follow-up diagnosis (`verification-diagnosis/DIAGNOSIS.md`, no files changed, no full run) proved that this message comes from the app's own service worker when a request it handles (a map tile or static file) fails with no saved copy. It did not prove which request it was or that the offline step caused it, and the journey passed 15 of 15 instrumented repeats. No fix or allow-rule is proposed on this evidence; keeping a trace of failures in the next full run (`--trace retain-on-failure`) would show the request. Both specs, the service worker and the screens they test were not changed by #84. The #84 browser journey passed in both runs. No repair was tried (failure count 2, repair attempts 0). Read VERIFICATION.md (check results), INVENTORY.md (every surface and its proof), COMPLEXITY.md and CHANGED-FILES.md (exact candidate and allowlist). Share the full-run logs as `e2e-final-redacted.txt` and `e2e-final-2-redacted.txt` (test PINs replaced, nothing else changed); the raw logs stay on disk. Share run 3 as `e2e-final-3-redacted.txt`. Browser captures: `browser/`, EN and PL at 1440x900 and 390x844, from full run 3 (run 2 copies in `work/browser-run2/`). T3 preview was used for the first review; the measured captures come from the Playwright journey (reasons in `browser-preview.md`).

## Handed to #85

Print bodies for Padrón, EX-18, SIP, RIVIA, SEPA, DGT and the pet transit pass, with their current language: table at the end of INVENTORY.md. The DGT print view mixes Spanish headings with English step titles.

## Known limits

- Problems outside this ticket are listed in OTHER-TICKET-FINDINGS.md, not fixed (for example "79 out of 60" days when the padrón date is in the future, the RIVIA "(2 cats)" title against a dog record, pet saves with no failure message).
- Physical phone acceptance remains #71; Chromium emulation only.
- The household should confirm which pets they have; the wording keeps the existing data.

The coordinator's CHECKLIST, LEDGER and RESUME were not edited. Keep-awake process 49452 was not touched. Only my own servers on port 3183 were started and stopped.
