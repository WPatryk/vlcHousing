# Ticket 83 implementation handoff

Uncommitted candidate for the coordinator. The ticket is not complete until the coordinator obtains independent Google approval and completes delivery. Contributors: Anthropic Claude Opus 5.5 (partial source/tests/copy) and OpenAI GPT-6.1-sol (continuation, repairs, tests, evidence and documentation). No nested agents were started.

## What people can do

- Housing search, the list/card/board views, statuses, filters, home editing and importing use English and Polish. Link refusal and partial-read guidance explain what to try. Pasted/imported listing text, titles, addresses, descriptions, notes and partner ownership remain intact. Imported details remain numbers to check, not verified facts. The existing image path reads file-name/text; the copy does not promise an OCR service.
- Viewings explain in-person/video, date/time, people and timeline copying. Confirmation follows a successful save. Invalid/refused/uncertain saves get selected-language explanations. Status changes and Undo use the current language and the actual saved title, including literal special characters.
- The landlord-message form labels its Spanish recipient language, explains the style/options, translates copy feedback and asks people to check the details before sending. The formal generated message no longer claims insurer pre-approval; it says the documents have been prepared. The existing recipient wording, contact details, numbers and other claims are otherwise preserved for review by the person sending it.
- Rental contract controls, checked-clause headings, problem counts and copy feedback use the selected language. Spanish replies are explicitly labelled. The Polish agency-fee explanation correctly uses euros. The result describes the checked terms, rather than claiming the entire contract has been checked.
- Landlord-document configuration labels, attached-document choices, source/custom-number explanations and preview/print/copy controls use both languages. The document itself and copied report remain Spanish. Printable document wording belongs to ticket 85.
- Household income, tax/ZUS, Warsaw rent, savings, moving budget, expense sharing and settlement explain the existing values in both languages. The screen states that income/rent/savings edits here are trial numbers that are not saved, while expenses are saved. Housing calculator inputs retain the existing profile persistence and now show translated refusal/reload recovery through the shared trip-save feedback.
- Affordability explains rent as a share of net income after loan payments, the existing 35% comparison and optional Warsaw rent. It is an estimate, never insurer approval. Spanish-tax controls/explanations and number formats use the selected language; its separate printable report remains 85.
- The housing map's area details, prices, tooltips and controls use the selected language. Known place names stay official. The shared menu expense amount now uses the existing currency formatter in Polish too.

## Small layout repairs

Touched controls measured below 44 px were raised to 44 px, including form fields, import reread, contract inputs, tax controls, housing filters, map zoom and attribution links. The long Polish Warsaw tax list gets its own row on narrow screens. Inquiry, home-edit and landlord-document dialogs scroll within the screen, with their close controls reachable. Landlord-document print styles remove the screen-only scroll limit. No new framework or dependency was added.

## Contracts retained

No financial formula, threshold, rate, exchange-rate default, legal clause, ownership code, route/save/version protection or database schema changed. All calculator edits are display explanations/titles only, except the generated formal message's unsupported pre-approval wording. Validation still uses the existing validators; the UI stores field/error identities and translates while rendering. Unexpected saves get recovery text rather than raw diagnostics. Known trip/profile refusals keep their codes and reload control. Existing unknown user text is preserved.

The dictionary, language provider, number helper and trip money/date helpers are reused. The money formatter accepts fractional precision for existing rounded cards; its previous callers retain their defaults. No application environment file or household/remote database was read or changed. Tests use only the seeded isolated E2E database.

## Coverage and proof

Read INVENTORY.md, VERIFICATION.md, COMPLEXITY.md and CHANGED-FILES.md. The exact source/test/guidance candidate is hashed in source-manifest.json. Browser evidence is EN/PL at 1440×900 and 390×844 in browser/. Earlier development captures remain in separate folders; they are not the final acceptance proof.

## Known limits and next ticket

- Physical iPhone/Safari and Android/Firefox acceptance remains open under 71. Chromium emulation does not complete it.
- T3 preview status and open were attempted. The local app opened, but both snapshot calls returned “Preview snapshot failed: Preview automation snapshot timed out after 15000ms.” Playwright supplies the documented fallback screenshots and measurements.
- Ticket 85 must review the Spanish generated report and print interiors, official legal wording, intended-language labels across the document catalog, and print/export behavior. This ticket translates their surrounding housing controls but does not rewrite existing household documents or redesign the A4 print engine.
- Unmounted RunwayB2BSimulator and PartnerSettlementCard remain unchanged. Existing temporary finance trial inputs remain temporary. External clipboard delivery, WhatsApp sending, portal accounts and physical devices were not tested.
- Existing map geometry/data and app defaults remain estimates/examples. Official financial/legal rules were not researched or changed by this wording task.

The coordinator owns checklist/ledger/resume, commit, independent Google review, push/PR/merge/issues and power actions. Keep-awake 52152 was left untouched (on 2026-11-02 the coordinator's helper is 49452, also untouched). ZIP backups, paused patch/path list, local scripts, __pycache__ and local bin are excluded from the candidate. Restore historical #66–#82 captures to the saved incoming bytes after full E2E; retain current 83 captures separately.

Final results (2026-11-02, see VERIFICATION.md): typecheck exit 0; verify exit 0 with 119 files / 1,348 unit tests and build; full isolated E2E run 10 passed 115 of 115 on port 3183. Runs 7–9 are disclosed there: one stale test expectation from this ticket (fixed), one Windows file-open refusal on a historical capture and one inherited offline-timing case. The 660 historical captures were restored to their incoming bytes (historical-restore-receipt.txt). The 2026-11-02 work-account Anthropic Claude Opus 5.5 session ran verification and docs and made one test edit: `e2e/mutation_boundaries.spec.ts` now expects the new `[Video viewing]` task title. Contributor families stay Anthropic + OpenAI, so independent Google review is still required. Ticket 83 is not complete until that review and delivery.

Separately recorded inherited findings: OTHER-TICKET-FINDINGS.md. The contract form retains its original first-mount rent behavior; this wording task does not claim it loads every selected listing price.

New viewing tasks now use the screen language saved in the existing language cookie when they are created. Their generated title and description translate; the listing title, notes, location, date/time, ownership, status, phase, calendar identifier and save behavior stay unchanged. Existing saved tasks are not rewritten. The bilingual browser journey verifies the new task through the actual timeline after saving the viewing. The initial Polish case failed on the old English task title before this fix.

The new viewing-task regression also includes a listing title containing literal `$&` and `{rent}` text. It first caught a replacement-order mistake in the new description. Native one-pass replacement now preserves inserted listing/notes text exactly; the browser test checks the stored timeline description as well as the title. The action's final complexity is checked against its original count, with no increase. No saved older task is rewritten.
