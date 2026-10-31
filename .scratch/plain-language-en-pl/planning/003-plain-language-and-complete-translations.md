# Plan 003: Use plain language everywhere and complete English/Polish coverage

## Status and intent

Added to the roadmap on 31 October 2026 at Patryk's request. This covers the entire application, not just the Road Trip workspace. The final scope and unattended rules are approved; seven GitHub issues (#80–#86) and their kickoff are published. This conversation has not started implementation or changed runtime behavior.

Inspected source baseline: remote master 0fea49ba89fc6484ac6eb224823c7f4626384df2. The main checkout is older; examples must be checked against current remote source again before implementation. #69–#70 are now delivered; recheck their new hotel and previous-plan text during the language pass. The current master receipt is b47025c (31 October), with passing checks and two browser retries.

## User requirement

“I want EVERYTHING EVERYWHERE to be written in plain, human-understandable language.”

“Double check English ↔ Polish translations”; investigate missing and mixed-language wording rather than assuming complete dictionaries mean a translated application.

Use natural everyday English and Polish. Polish is reviewed for meaning and normal usage, not a literal translation of awkward English.

## What counts as everywhere

Inventory and review:
- All nine workspaces and every alternate table/card/detail view.
- Navigation, mobile menus, global search, readiness/home overview and timeline.
- Login, initial setup, settings, diagnostic and backup/export screens.
- Field labels, placeholders, help, headings, units and instructions.
- Buttons, confirmations, dialog titles, loading/saving/success states and undo.
- Validation/server errors, warnings, empty states, notifications and clipboard feedback.
- Screen-reader labels, tooltips and icon-only controls.
- Offline screens and queued/rejected-operation messages.
- Route names, map legends, route facts and calculator-generated explanations.
- Document picker, print previews, headings, user-facing exports and generated travel documents.
- Displayed built-in examples/help and the visible defaults supplied by the application.

Record every surface with the selected language, both-language review status and evidence. A screen is incomplete if only its normal happy path was checked.

User-authored names, addresses, notes, imported listing content, booking references and other personal data are preserved. Internal variable names/translation keys need not be renamed merely because their developer terminology is technical. Focus on the text the person sees or hears.

Official document/form names, proper nouns and identifiers remain accurate. Explain them in plain language where needed. A document deliberately generated in Spanish for a landlord or in Polish for a handover keeps its intended document language, clearly labelled in the surrounding English/Polish UI. Do not invent legal definitions or rewrite the substantive meaning of required declarations.

## Initial confirmed examples

Current remote translation dictionary includes:
- “Relocation Execution Corridors” and Polish “Korytarze Wykonawcze Relokacji”.
- “Pin exactly two anchors.”
- “Composite Readiness”.
- “Driving Stints & Telemetry”.
- “Move Dates & Corridor” and “Move & Corridor”.
- Route labels ending in “corridor”.

These are actionable wording findings, not a count of all defects. The audit also inspects strings supplied directly by UI/calculators/actions, not only the central dictionary.

## Proposed wording guide

These are initial mappings to be applied by context, not a global search-and-replace:

| Existing wording | Plain English direction | Natural Polish direction |
| --- | --- | --- |
| Route corridor | Route | Trasa |
| Pin departure / pin arrival | Keep departure / arrival fixed | Ustal godzinę wyjazdu / przyjazdu |
| Pin exactly two anchors | Choose two values to keep fixed; the third is calculated | Wybierz dwie wartości, które mają pozostać stałe. Trzecią obliczymy. |
| Composite readiness / readiness index | How ready we are to move | Gotowość do przeprowadzki |
| Driving stints and telemetry | Driving log | Zapis przejazdów |
| Overnight stay vault | Overnight stays | Noclegi |
| Solvency dossier (navigation/action) | Documents for the landlord | Dokumenty dla wynajmującego |

Do not treat “departure fixed” and “arrival fixed” as interchangeable with ordinary editable fields. Preserve the actual selected constraints and clearly explain what changes automatically. Do not call a tentative stop a booking or claim that removing a booking in the app cancels it externally.

## Delivery groups

The final seven-ticket shape was approved in the interview and published as #80–#86:
1. #80 — shared screens: login, menus, setup, settings, search and common messages.
2. #81 — road trip and packing: routes, driving, stops, hotels, car load and courier parcels.
3. #82 — overview, tasks and Warsaw handover.
4. #83 — housing and household finances.
5. #84 — pets and settling into Valencia.
6. #85 — document previews, printing and exports.
7. #86 — final whole-app English/Polish check, including errors and language switching.

Each ticket changes its visible wording and English/Polish coverage together and supplies tests and a handoff. #80 waits for #70. Area tickets #81–#85 depend on #80 and can proceed independently if another area stops safely; #86 waits for all areas. The normal run still uses numeric order, one ticket at a time. Phone acceptance #71 also waits for #81.

See [LANGUAGE-TICKETS.md](LANGUAGE-TICKETS.md) for issue links and the [unattended kickoff](KICKOFF-PLAIN-LANGUAGE-EN-PL.md) for the complete execution contract.

## Translation checks

Keep and improve the existing checks rather than duplicating them:
- Matching English/Polish translation keys at every actual nesting level used.
- Non-empty strings and matching replacement fields, with no unresolved fields shown in UI.
- Actual translated text used by components; raw English/Polish errors from actions/calculators must not leak into the opposite language.
- Natural wording, correct meaning and consistent terms for the same action across workspaces.
- Plural forms appropriate for the counts shown in each language.
- Dates, time zones, decimal numbers, units, amounts and currencies formatted for the selected language.
- Switching language updates mounted panels/dialogs and remains consistent after navigation/reopening.
- Printable/export controls respect the selected language, with intentional document-language exceptions clearly identified.

Identical text across languages is a review lead, not automatic proof of a missing translation: names, IDs, units and some official terms legitimately match.

## Acceptance

- A reviewed inventory accounts for every user-facing surface and non-default state in scope.
- All groups have natural English and Polish; missing/untranslated strings are resolved, not merely counted.
- Terms such as corridor, anchor and telemetry no longer appear as unexplained user-facing jargon.
- Important distinctions remain clear: actual vs planned position; suggested vs booked stay; desired vs calculated arrival; estimate vs verified amount; removing an app entry vs cancelling a real booking.
- Numbers, dates, money, units, warnings and legal/financial meanings are unchanged except for deliberate display formatting.
- User data and official names/declarations remain intact.
- No raw error messages, internal keys, unresolved replacement fields or accidental mixed language in tested flows.
- Desktop and mobile EN/PL proof covers the listed surfaces and states; longer Polish text does not clip or hide controls, with touch targets >=44 px.
- Focused tests catch plausible missing/incorrect-language rendering and language-switch regressions. Avoid tests that simply repeat every dictionary value, a giant banned-word list, or assuming every English-looking word is wrong.
- Project typecheck, normal verification and isolated E2E gates pass. The latest master check passes, with authentication and complete-save cases passing on retry. Keep these retries visible; wording work must not hide failures by weakening assertions.
- Project guidance, the human-facing terminology guide, task handoffs and roadmap are updated with each delivered group.

## Sequencing and boundaries

Finish or coordinate active #69–#70 edits before touching their shared wording. The Road Trip wording/translation pass should be included in the final travel-phone checks (#71). The rest of the app stays in scope even though #71 itself is a trip-flow acceptance ticket; a trip-only browser pass cannot close whole-app language work.

No new feature, financial formula, legal rule, routing service, hotel service, database rewrite, production data edit or bulk user-content translation is included. No production deployment is authorized merely by recording this plan.

## Evidence and limitations

The first review is read-only against current committed source. Structural dictionary parity does not prove understandable copy or complete translated runtime output. Final whole-app acceptance requires actual visible journeys, not a claim based only on matching dictionary keys.

## Checked source findings

All references below are to committed source at 0fea49ba89fc6484ac6eb224823c7f4626384df2. Two read-only audits were used; the strongest examples and their display paths were checked again by the coordinating agent.

1. **Confusing language is actually displayed.** The dictionary contains “Korytarze Wykonawcze Relokacji” at src/lib/i18n/translations.ts:1189, “Pin exactly two anchors.” at :692 and “Household Executive Cashflow Command” at :537. These are not only internal symbol names.
2. **Login bypasses the ordinary dictionary.** src/app/login/page.tsx:186 displays “Web Crypto HMAC-SHA256 Encrypted Session”; its sign-in instructions are fixed English as well.
3. **Ordinary notifications can remain English.** src/components/workspaces/TimelineWorkspace.tsx:77 constructs a fixed-English task-status message and its undo label, outside the dictionary.
4. **Error text leaks from calculations/actions into translated forms.** src/lib/calculators/relocation_profile.ts:287 returns “Origin city is required”; src/components/wizard/SettingsModal.tsx:99 uses its validation messages directly. src/lib/calculators/cargo_budget.ts:260 returns an English roof-box error; src/components/workspaces/CargoWorkspace.tsx:143 displays returned action errors directly.
5. **Interactive administrative screens mix languages.** src/components/landing/SipHealthcareModal.tsx:346 has a fixed-English next-step button, while :521 contains a Spanish preparation instruction outside the printed document. src/components/landing/CitaPreviaModal.tsx:290 appends Spanish text to translated fee text. src/lib/calculators/sip_healthcare.ts:380 supplies a fixed-Spanish checklist instruction.
6. **Accessibility language is inconsistent.** src/app/layout.tsx:71 fixes the page language to English, while src/lib/i18n/LanguageContext.tsx changes the selected text/storage/cookie without changing that metadata.
7. **Offline copy can promise too much.** public/sw.js:156 supplies an English-only fallback. src/components/pwa/OfflineStatusBar.tsx:99–113 renders fixed document-ready text; it must not promise cached documents/maps are available without supporting evidence.
8. **Current checks do not prove natural language.** src/lib/i18n/translations.test.ts already tests key equality, non-empty strings and matching replacement fields. It also pins old technical navigation wording. Retain useful structural checks, replace obsolete wording assertions selectively, and test actual rendered language and recovery instructions.

The translation audit's in-memory recursive comparison reported 1,090 strings in each language with matching keys, non-empty values and matching replacement fields. No missing dictionary entry was established by that comparison. This is distinct from confirmed missing translations in runtime text outside those dictionaries. The coordinating agent checked the relevant existing tests and representative output paths; it did not rerun the count or launch the app.

Both audits inspected source only: no browser/actual-phone fit, pronunciation, or full linguistic acceptance is claimed. Polish needs natural-language review, especially phrases such as “Priorytetowe Dźwignie Gotowości” and “Weryfikacja Pre-flight”.

## Documentation and glossary alignment

The developer glossary currently prefers some technical display names. Patryk's new explicit instruction takes precedence for visible wording. Preserve precise internal definitions, add clear user-facing English/Polish terms, and prevent future features from reintroducing technical marketing-style labels.

The follow-up implementation must update guidance and its handoff with each delivered group, in the same PR as its copy changes. This planning conversation leaves those existing source/glossary files intact.

## Publication state

Published 31 October 2026 as GitHub issues #80–#86, labelled ready-for-agent and wayfinder:task, with native blocking links. Phone acceptance #71 also waits for travel wording #81. No implementation, keep-awake, sleep action, new conversation, PR or deployment was started here.

The user approved automatic gated delivery, documentation per ticket, safe wording defaults, GPT-to-Claude builder fallback, independent review, three unsuccessful repair attempts/four review rounds limits, deferred actual-phone checks and idle-only sleep. The user explicitly rejected a fixed time cutoff. See [the ticket index](LANGUAGE-TICKETS.md) and [kickoff](KICKOFF-PLAIN-LANGUAGE-EN-PL.md).

