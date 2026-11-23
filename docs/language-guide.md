# English and Polish in the app

Use short, direct sentences and sentence case for labels and headings in both languages. Explain what a person can see or do. Use neutral Polish actions and statuses where gender is unnecessary. Keep internal symbols stable; the labels below are for people.

| Meaning | English | Polish |
| --- | --- | --- |
| App areas | Sections | Sekcje |
| Second menu group (computer side menu) | Home and papers | Dom i papiery |
| Phone menu with the other sections | More | Więcej |
| Login action | Sign in | Zaloguj się |
| Shared profile editor | Move settings | Ustawienia przeprowadzki |
| Save a form | Save changes | Zapisz zmiany |
| Estimated cost | Estimate | Szacunek |
| Confirmed amount | Verified amount | Zweryfikowana kwota |
| Part of the move | Stage | Etap |
| Unfinished task | To do | Do zrobienia |
| Shared task owner | Both | Razem |
| Task completion action | Mark as done | Oznacz jako zrobione |
| Reverse task completion | Undo | Cofnij |
| Household finance | Money and budget | Finanse i budżet |
| Net earnings | Take-home income | Dochód na rękę |
| Available capital | Savings | Oszczędności |
| Monthly surplus | Left after monthly costs | Zostaje po miesięcznych kosztach |
| Rent-to-income comparison | Rent as a share of income | Czynsz jako część dochodu |
| Recipient documents | Documents for the landlord | Dokumenty dla wynajmującego |

Show dates with `formatTripDate`, money with `formatMoney` and weights with `formatKg` (all in `trip_format.ts`) and the selected language. The same file has `formatShortDate` ("27.11"), `formatShortDateTime` ("24.11 18:02", Madrid time), `formatMonthName` ("listopad 2026") and `formatAmountInput` (two decimals, no grouping, for an editable amount); Money amounts use `formatMoney` with `isAlwaysGrouped` so `pl-PL` writes "1 724,00 €". Do not use `toFixed` or raw ISO text on screen. Do not put CSS `capitalize` on translated text: it turns Polish sentence case into Title Case. On phones, give a select with long options its own row so the closed field shows the whole choice.

Settings saves translate the offline refusal in `TripWriteFeedback`: callers store the code returned by `tripWriteError(error)` and pass their own unknown-error text as `fallback`. Show a success message only after the server confirms the save.

Keep user-authored names, addresses, notes and saved document text as entered. Do not infer the original language or rewrite saved records. Preserve official names (NIE, EX-18, RIVIA, SIP, SEPA, ZUS, Ryczałt) and required recipient-language declarations. Explain an unfamiliar name in the interface language. The document ticket owns clear intended-language labels.

The language control is in Ustawienia and on the login page (there is no header switch any more). Reuse `LanguageContext` and the existing flat translation dictionary. The saved local preference remains supported; the cookie supplies server rendering and the provider keeps `html.lang` current. Use selected-language number formatting. Input values, exchange rates, dates and calculations retain their meaning.

Expected action failures are translated at their display boundary. Keep the error code or untranslated reason in state and translate it while rendering, so a language switch updates it. Recognise a refusal by the constant the server code throws, never by a copied sentence. Say where errors are shown; do not mention highlighted fields unless fields are actually marked. Preserve field identity, stale-screen codes, offline refusal and reload actions. Unexpected details receive a translated explanation asking the user to reload and check before retrying: an uncertain response does not prove a save failed. Shared notifications translate their controls; the action that creates a notification owns its message and action label.

Keep saved task and pet text as entered. Use count labels such as "Tasks: 1" / "Zadania: 1" to avoid incorrect singular/plural endings. Task notifications resolve their message and Undo label using the current language when displayed, including after a switch.

The calendar offers a subscription, which the calendar app refreshes on its own schedule, or a file containing a one-time copy.

## Ownership

| Ticket | Surfaces and all their normal, empty, loading, invalid, saving, success, rejected and offline states |
| --- | --- |
| #80 | Login and PIN feedback; language preference/page metadata; brand subtitle; desktop/mobile menu and header; settings tabs; backup control; shared notification controls, currency input and offline banner/fallback. |
| #82 | Document-date cards, task/timeline interiors and dialogs, task notifications and generated explanations and calendar subscription controls (including clipboard feedback). Official print text is #85. |
| #84 | Pet travel and Valencia registration/healthcare/banking/car registration interiors and generated instructions. Print views of these helpers are #85. |
| #85 | Document catalog descriptions, previews, print/export controls, recipient-language labels and export responses. Calendar subscription controls were covered by #82; #85 owns ICS content/responses. #80 owns the shared entry buttons and backup recovery. |
| #86 | Reconcile every inventory and cross-area switch/reload/formatting/error journey. Record actual device gaps; automated Chromium does not complete #71. |

Each owner covers text supplied by its actions/calculations as well as component literals and dictionary entries. The area owners must review app-generated saved defaults without rewriting household data. Machine-required ICS/CSV/JSON tokens and units are intentional exceptions. The service worker's plain-text fallback is explicitly bilingual because the app may not have loaded a language preference.

Detailed state inventories, evidence and known gaps: `.scratch/plain-language-en-pl/evidence/80/HANDOFF.md`, `.scratch/plain-language-en-pl/evidence/81/HANDOFF.md`, `.scratch/plain-language-en-pl/evidence/82/HANDOFF.md` and `.scratch/plain-language-en-pl/evidence/84/HANDOFF.md`.

## Pets and settling into Valencia (#84)

Each paperwork helper says what the process is for, who needs it, what to bring and the next action. Keep official names (padrón/Empadronamiento, NIE Verde, EX-18, Tasa 790-012, SIP, RIVIA, SEPA, Modelo 06, IEDMT, IVTM, ITV) and explain them once in the selected language. Fees use `formatMoney` ("Fee: none" when there is none), deadlines `formatTripDate`, counts the "label: N" form. State only conditions the code checks: the DGT exemption depends on filing Modelo 06 within 60 days of the padrón, 6 months of car ownership and 12 months living outside Spain. Lists the app cannot vouch for say "saved clinic list", never "verified".

Calculator text that reaches the screen is a `Record<Language, …>` table. Functions take `language` with English as the default, or the component looks the text up by id or step number while drawing (`localizeLandingStream`, `localizeUtilityItem`, `localizeMatriculationStep`), so a chosen status or ticked step survives a language switch. Known data strings such as opening hours and clinic or ITV services translate at display time; anything unknown shows as stored. Calculator defaults that print views read stay English until #85 changes those views.

Every helper names the language of its printout (forms in Spanish, the pet pass in English, DGT headings in Spanish). Preview and print buttons follow the screen language (`masterDossier.previewAction` for "Preview A4"); the printed bodies belong to #85. Pet step names, notes, rules, pet type and names stay as saved, including the seeded English steps. On phones, dialog headers put their buttons under the title (`flex-wrap`, title `min-w-[16rem]`).
