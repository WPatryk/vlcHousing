# #80 repair round 1 — report

Builder: Claude personal Opus 5.5, finishing the GPT (OpenAI GPT-6.1-sol) partial repair that stopped on a quota failure. The GPT partial diff (`gpt-repair1-partial.patch`) was kept and built on. Reviewed HEAD a1c1e31, base b47025c. Date 2026-10-31.

## Findings

**1. High — expected trip refusals hidden under "may not have saved".** Fixed.
- GPT partial: the dialogs store the raw server reason (`_save`) and translate it on render. It added EN/PL texts for arrival before departure, contradictory days and infeasible trip, and matched server sentences with regular expressions.
- Claude: replaced the sentence matching with constants exported from the code that throws them: `ARRIVAL_BEFORE_DEPARTURE_ERROR` and `OUTSIDE_PLANNER_YEARS_ERROR` (`src/lib/calculators/trip_planner_input.ts:12-13`, used at :92 and :125), and `TRIP_NOT_FEASIBLE_ERROR` (`src/lib/calculators/trip_settings.ts:12`, used at :51). Server messages and the action result shape are unchanged. The mapping is `saveRefusal` in `src/lib/i18n/shared_feedback.ts:8-15`. Unknown failures still get the uncertain-save text. Stale-plan and offline codes still reach `TripWriteFeedback` with its reload button. `FIELD_ERRORS_SAVE_REFUSAL` replaces the bare `"fields"` string in both dialogs (`SettingsModal.tsx:103`, `SetupWizardModal.tsx:104`).
- Removed the "days contradict dates" text: these saves always pin exactly two of departure/arrival/days, so that refusal cannot happen here. A test for it would test nothing.
- The Polish infeasible text now names the real menu section "Podróż samochodem" (was "Podróż autem").
- Tests (`src/components/wizard/shared_language.test.tsx`): mocks return the planner's real refusal messages, produced by calling `computeSavedTrip` (`plannerRefusal`, :16). Settings and setup arrival refusal (:47-69), infeasible trip (:71), year range (:40). Red: `red-refusal.txt` (GPT, on HEAD) and `red-refusal-claude.txt` (new mapping removed: 3 failures). Green: `green-refusal-claude.txt` 7/7.

**2. Medium — search rounded rent.** Fixed.
- GPT used `toLocaleString`, which showed €1,050.5. Claude went back to the project's `formatNumber`, with 2 decimals only when the rent has cents (`src/lib/search/command_palette_index.ts:16`, :544-549): €1,050.50 / €1050,50. Whole rents stay €1,200.
- Test `src/lib/search/command_palette.test.ts:339` (expected values captured from a placeholder run). Red on HEAD: `red-rent-claude.txt` (€1,051). Green: `green-rent-claude.txt` 21/21.

**3. Medium — unnatural or inconsistent labels.** Fixed.
- GPT: sentence case for settings labels in both languages, "Warsaw rental income", search headings, "Close search / Zamknij wyszukiwanie", "Save changes / Zapisz zmiany" (`src/lib/i18n/translations.ts`, e.g. :1069, :1101, :1176, :1191, :2276, :2308, :2383).
- Claude: the raw "LOT" badge became `t.shared.petBadge` = Documents / Dokumenty (`CommandCenterApp.tsx:142`, `MobileNav.tsx:78`, `translations.ts:68` and :1275). GPT had chosen "Flight / Samolot", which is wrong: the household drives, and the section is about pet documents. The Polish handover heading now matches the menu, "Zdanie mieszkania" (:2384). Search language actions use sentence case: "Switch to Polish (Polski)", "Switch to English", "Show the app in Polish/English" (`command_palette_index.ts:421-434`).
- Scope: reverted GPT's edits to the runway "EUR/PLN Exchange Rate" label and the unused setup "finish" label. Those belong to later tickets.
- Proof: browser captures and `browser-search-headings.txt` (headings match the menu in EN/PL at both sizes). No dictionary-copy tests added.

**4. Medium-low — errors stayed in the old language.** Fixed (GPT partial, kept).
- The dialogs store codes or untranslated reasons and translate during render (`SettingsModal.tsx:220`, `SetupWizardModal.tsx:182`). Errors clear when the dialog opens (`SettingsModal.tsx:69-71`, `SetupWizardModal.tsx:68-70`).
- Tests: `shared_language.test.tsx:47-69` (switch while open, close, switch back, reopen is clear) and :78. Red on HEAD code: `red-language-switch-head.txt`. Green: `green-refusal-claude.txt`.

**5. Medium-low — "Check the highlighted fields" was false.** Fixed (GPT partial, kept): "Check the fields named in the error messages." / "Sprawdź pola wskazane w komunikatach o błędach." (`translations.ts:81`, :1288). No test: word change only.

**6. Low — rabies wording.** Fixed (GPT partial, kept): "a valid rabies vaccination given at least 21 days before travel" / "ważne szczepienie przeciw wściekliźnie wykonane co najmniej 21 dni przed podróżą" (`translations.ts:92`, :1299). No test: word change only.

**7. Low — backup download link.** Fixed.
- GPT: the link is attached to the page before the click, removed after, and the file URL is released after `BACKUP_URL_RELEASE_DELAY_MS` = 1000 (`src/components/layout/DiagnosticsModal.tsx:17`, :82-87). The TS2683 errors were already fixed by GPT's `this: HTMLAnchorElement` annotation; typecheck passes. Claude removed a redundant code comment.
- Test `DiagnosticsModal.test.tsx:19`. Red `red-backup-2.txt`, green `green-backup.txt`. The browser download still succeeds in E2E (`download.failure()` is null). Physical Safari/Firefox not tested.

**8. Low — screenshots taken during transitions; wrong test name.** Fixed.
- All shared-screen captures use `animations: "disabled"` (GPT), and the car tab capture now waits for "Car model / Model samochodu" (`e2e/shared_language.spec.ts:90`, Claude). Re-captured under `browser/`. Inspected PL desktop pets, EN mobile money and PL mobile menu: the correct tab is selected.
- The test name now says "in the error summary" (`shared_language.test.tsx:25`).

**Documentation.** Done. Dated 2026-10-31 correction sections appended to `HANDOFF.md`, `VERIFICATION.md`, `CHECKPOINT.md` and `CHANGED-FILES.md`, including the reviewer correction: OpenAI + Anthropic built this, so Google Gemini reviews. `docs/language-guide.md` gained: sentence case, "Save changes / Zapisz zmiany", the search heading rule, and the rule to recognise refusals by exported constants and translate at render. AGENTS.md and CONTEXT.md needed no change (they point to the guide). LEDGER.md and RESUME.md not touched (coordinator-owned).

## Final gates (final tree)

- `typecheck-final.txt`: exit 0.
- `verify-final.txt`: exit 0; lint with the same 4 existing warnings; 1,314 unit tests in 111 files; production build.
- `e2e-final.txt`: exit 0; 103 passed, 0 failed, 0 flaky, no retries (12.6 min). The full run before the last wording change also passed 103/103 (`e2e-before-search-wording.txt`).
- Browser: 46 PNGs, EN/PL at 1440x900 and 390x844; touched buttons at least 44 px; no unintended console errors (only the deliberate 503 in the diagnostics failure case).
- Complexity (`complexity-final-summary.txt`): new `saveRefusal` 5; save handlers 8 → 6; no function above 10 got worse.
- Historical evidence under `.scratch/adjustable-road-trip-final/` restored after each E2E run; status clean. No listener left on ports 3180/3181.

## Changed files (uncommitted, on top of a1c1e31)

docs/language-guide.md; e2e/shared_language.spec.ts; e2e/trip_persistence.spec.ts; src/components/CommandCenterApp.tsx; src/components/layout/DiagnosticsModal.test.tsx; src/components/layout/DiagnosticsModal.tsx; src/components/layout/MobileNav.tsx; src/components/wizard/SettingsModal.tsx; src/components/wizard/SetupWizardModal.tsx; src/components/wizard/shared_language.test.tsx; src/lib/calculators/trip_planner_input.ts; src/lib/calculators/trip_settings.ts; src/lib/i18n/shared_feedback.ts; src/lib/i18n/translations.ts; src/lib/search/command_palette.test.ts; src/lib/search/command_palette_index.ts. Plus the evidence docs under `evidence/80/`. `historical-before.zip` was left alone; keep it out of the commit.

## Unresolved

- Backup download on a physical iPhone/Safari and Android/Firefox (#71).
- No browser capture shows a refused-save message. Unit tests cover it, and the existing year-range E2E (`trip_persistence.spec.ts`) covers one refusal in the browser.
- The search property heading names the item kind ("Homes in Valencia") rather than the menu name ("Find a home"). This is deliberate and written in the guide.

No commits, pushes, PRs, issue edits, PR watching or power changes were made. HEAD is still a1c1e31; nothing is staged.
