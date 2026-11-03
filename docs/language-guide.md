# English and Polish in the app

Use short, direct sentences and sentence case for labels and headings in both languages. Explain what a person can see or do. Search group headings use the menu name of their section, or name the kind of saved item (Homes in Valencia, Boxes and parcels). Use neutral Polish actions and statuses where gender is unnecessary. Keep internal symbols stable; the labels below are for people.

| Meaning | English | Polish |
| --- | --- | --- |
| Start page | Overview | Przegląd |
| App areas | Sections | Sekcje |
| First menu group | Plan and budget | Plan i budżet |
| Second menu group | Moving and settling in | Przeprowadzka i nowe miejsce |
| Login action | Sign in | Zaloguj się |
| Setup action | Set up your move | Zaplanuj przeprowadzkę |
| Shared profile editor | Move settings | Ustawienia przeprowadzki |
| Save a form | Save changes | Zapisz zmiany |
| Search | Search | Wyszukiwanie |
| Connection and backup tools | App status and backups | Stan aplikacji i kopie zapasowe |
| Intended arrival | Target arrival | Docelowy przyjazd |
| Computed arrival | Planned arrival | Planowany przyjazd |
| Tentative stop, no reservation | Tentative stop | Wstępny postój |
| Confirmed hotel reservation | Booked stay | Zarezerwowany nocleg |
| Hotel list | Overnight stays | Noclegi |
| Current saved position | Recorded position | Zapisana pozycja |
| A saved check-in (tap, GPS or odometer) | Position update | Aktualizacja pozycji |
| Check-ins still in the outbox | Position updates waiting to send | Aktualizacje pozycji czekające na wysłanie |
| Pinned anchor | Keep … fixed (departure, arrival, days) | Stały wyjazd / przyjazd / stała liczba dni |
| Value the planner computes | Calculated … | Obliczony … |
| Held stop | Tentative, not booked | Wstępny, bez rezerwacji |
| Locked stay | Booked stay | Zarezerwowany nocleg |
| Cancel a locked stay in the app | Remove booking from the app | Usuń rezerwację z aplikacji |
| Release a held stop | Remove tentative stop | Usuń wstępny postój |
| Driving allowance | Driving hours | Godziny jazdy |
| Driving block | Driving stretch | Odcinek jazdy |
| Daily cap | Daily driving limit | Dzienny limit jazdy |
| Corridor R1/R1B/R2/R3 | Rhône valley / Lorraine / Massif Central / Switzerland route | Trasa przez dolinę Rodanu / Lotaryngię / Masyw Centralny / Szwajcarię |
| Polish entry leg / German connection | Road through Poland / Road through Germany | Droga przez Polskę / Droga przez Niemcy |
| Stints and telemetry | Driving stretches, driving log | Odcinki jazdy, dziennik jazdy |
| Hotel QR pass | Hotel check-in card | Karta zameldowania w hotelu |
| Car trunk channel | In the car | W aucie |
| Courier freight channel | By courier | Kurierem |
| Car boot | Boot | Bagażnik |
| Payload | Car load | Ładunek auta |
| Estimated cost | Estimate | Szacunek |
| Confirmed amount | Verified amount | Zweryfikowana kwota |
| Weighted overview result | Overall progress | Łączny postęp |
| Part of the move | Stage | Etap |
| Unfinished task | To do | Do zrobienia |
| Shared task owner | Both | Razem |
| Task completion action | Mark as done | Oznacz jako zrobione |
| Reverse task completion | Undo | Cofnij |
| Apartment document preparation | Prepare handover document | Przygotuj protokół |
| Readings at the start/end | Initial / final reading | Odczyt początkowy / końcowy |
| Listing search | Finding a home in Valencia | Szukanie mieszkania w Walencji |
| Add/import listing | Add a home | Dodaj mieszkanie |
| Listing appointment | Schedule a viewing | Umów oglądanie |
| Household finance | Money and budget | Finanse i budżet |
| Net earnings | Take-home income | Dochód na rękę |
| Available capital | Savings | Oszczędności |
| Monthly surplus | Left after monthly costs | Zostaje po miesięcznych kosztach |
| Rent-to-income comparison | Rent as a share of income | Czynsz jako część dochodu |
| Recipient documents | Documents for the landlord | Dokumenty dla wynajmującego |

A target is not a computed result, a tentative stop is not a reservation, and removing a hotel record in the app never cancels an outside booking. Road-trip screens say this next to every remove action. "Hotel check-in" keeps its normal hotel meaning; the app's own saved positions are "position updates", so the two are never confused. A setting the planner keeps fixed says "Keep … fixed"; a value it works out says "Calculated …".

Show trip dates and times with `formatTripDate`/`formatWallClock`, durations with `formatDuration`, money with `formatMoney` and weights with `formatKg` (all in `trip_format.ts`); show distances with `formatNumber` and the selected language. Do not use `toFixed` or raw ISO text on screen. Do not put CSS `capitalize` on translated text: it turns Polish sentence case into Title Case. On phones, give a select with long options its own row so the closed field shows the whole choice. Trip settings and driving-hour forms still take typed date-and-time text, so they show the expected format next to the field.

Trip refusals are translated in `TripWriteFeedback`: callers store the code returned by `tripWriteError(error)` and pass their own unknown-error text as `fallback`. Add a new trip refusal by exporting its constant from the code that throws it and adding one entry there. Packing refusals use the same rule in `CargoWorkspace`. Show a success message only after the server confirms the save.

The breakdown help keeps official names, numbers and local terms (BAU, Notrufsäule, borne d'appel, Guardia Civil de Tráfico). The WhatsApp location message is written in the language the user picks for the person who receives it (Polish, English, French, Spanish or German), not the screen language.

Keep user-authored names, addresses, notes, booking references, imported listings and saved document text as entered. Do not infer the original language or rewrite saved records. Preserve official names (NIE, EX-18, RIVIA, SIP, SEPA, ZUS, Ryczałt) and required recipient-language declarations. Explain an unfamiliar name in the interface language. The document ticket owns clear intended-language labels.

Reuse `LanguageContext` and the existing flat translation dictionary. The saved local preference remains supported; the cookie supplies server rendering and the provider keeps `html.lang` current. Use selected-language number formatting. Read trip clock times with `trip_format.ts`, preserving their saved local offset. Input values, exchange rates, dates and calculations retain their meaning.

Expected action failures are translated at their display boundary. Keep the error code or untranslated reason in state and translate it while rendering, so a language switch updates it. Recognise a refusal by the constant the server code throws (for example `ARRIVAL_BEFORE_DEPARTURE_ERROR`), never by a copied sentence. Say where errors are shown; do not mention highlighted fields unless fields are actually marked. Preserve field identity, stale-screen codes, offline refusal and reload actions. Unexpected details receive a translated explanation asking the user to reload and check before retrying: an uncertain response does not prove a save failed. Shared notifications translate their controls; the action that creates a notification owns its message and action label.

Overview progress is an estimate from the existing preparation rules, not a legal check. Translate generated readiness descriptions from their values and states. Keep saved task and pet text as entered. Use count labels such as "Tasks: 1" / "Zadania: 1" to avoid incorrect singular/plural endings. Task notifications resolve their message and Undo label using the current language when displayed, including after a switch.

Handover forms translate known room/category choices and built-in meter/key descriptions at display time; unknown names, readings, serial numbers and notes stay as entered. The print view is always Polish (#85). Do not call its current photo-reminder toggle a photo upload, or the draft ready to sign. Meter/key edits only last on the open page; remind people to copy/print before leaving. The calendar offers a subscription, which the calendar app refreshes on its own schedule, or a file containing a one-time copy.

## Ownership

| Ticket | Surfaces and all their normal, empty, loading, invalid, saving, success, rejected and offline states |
| --- | --- |
| #80 | Login and PIN feedback; language preference/page metadata; brand subtitle; desktop/mobile menu and header; search chrome, built-in navigation/actions and item summaries; required setup; all four settings tabs; diagnostics and backup control; shared notification controls, currency input and offline banner/fallback. |
| #81 | Road Trip and packing interiors, routes/maps, position, check-in queues and rejected replay, driving adjustments, stops, hotels, previous-plan preview/restore, car/courier messages and notification producers. Reuse #66–#70 protections. Done in #81 except the DGT card (#84) and the pocket card and emergency information views (#85); #81 renamed only their opening buttons. |
| #82 | Overview/readiness and document-date cards, task/timeline interiors and dialogs, task notifications and generated explanations, calendar subscription controls (including clipboard feedback), Warsaw inventory/meters/keys and handover preparation form. Official print text is #85. |
| #83 | Housing search/import/viewing interiors and household finance tools, calculations, validation and notifications. |
| #84 | Pet travel and Valencia registration/healthcare/banking/car registration interiors (including the Road Trip DGT card) and generated instructions. Print views of these helpers are #85. |
| #85 | Document catalog descriptions (including their search results), previews, print/export controls, recipient-language labels and export responses. Calendar subscription controls were covered by #82; #85 owns ICS content/responses. #80 owns the shared entry buttons and diagnostics backup recovery. |
| #86 | Reconcile every inventory and cross-area switch/reload/formatting/error journey. Record actual device gaps; automated Chromium does not complete #71. |

Each owner covers text supplied by its actions/calculations as well as component literals and dictionary entries. Shared search preserves saved text whose origin cannot be safely distinguished; the area owners must review app-generated saved defaults without rewriting household data. Machine-required ICS/CSV/JSON tokens and units are intentional exceptions. The service worker's plain-text fallback is explicitly bilingual because the app may not have loaded a language preference.

Detailed state inventories, evidence and known gaps: `.scratch/plain-language-en-pl/evidence/80/HANDOFF.md`, `.scratch/plain-language-en-pl/evidence/81/HANDOFF.md`, `.scratch/plain-language-en-pl/evidence/82/HANDOFF.md`, `.scratch/plain-language-en-pl/evidence/84/HANDOFF.md` and `.scratch/plain-language-en-pl/evidence/85/HANDOFF.md`.

## Housing and household money (#83)

Explain the existing affordability ratio next to the result: rent as a share of income after loan payments, the 35% comparison and the optional Warsaw rental income. Say it is an estimate, not an insurer decision. Do not call imported/profile values verified. Keep Ryczałt, ZUS, LAU, IBI, IRAV and Seguro de Impago accurate, with the nearby explanation in the selected language. Preserve every formula, rate, threshold and ownership code.

Housing listing statuses and expense statuses translate for display; saved titles, addresses, notes, area names and messages remain intact. App-generated notifications insert saved text literally, including `$&`. Invalid fields retain field identities and translate on render. Confirm saved homes, viewings and expenses only after the server responds. Housing calculator saves use `TripWriteFeedback`, including its reload control for an outdated page.

Household income/rent/savings changes in Money and budget are temporary trial numbers; expenses are saved. Housing calculator inputs keep their existing profile persistence. The interface states this difference. Landlord messages, contract replies and generated reports intended for a landlord remain Spanish, with explicit labels; review their claims before sending. Printed documents are covered in the #85 section. Unmounted legacy finance components are outside the visible journey and remain unchanged.

New tasks created by a scheduled home viewing use the language cookie for their app-written title and description. Insert the listing title and personal notes literally. Existing saved task text stays as saved, and calendar identifiers/date/ownership rules do not change.

## Pets and settling into Valencia (#84)

Each paperwork helper says what the process is for, who needs it, what to bring and the next action. Keep official names (padrón/Empadronamiento, NIE Verde, EX-18, Tasa 790-012, SIP, RIVIA, SEPA, Modelo 06, IEDMT, IVTM, ITV) and explain them once in the selected language. Fees use `formatMoney` ("Fee: none" when there is none), deadlines `formatTripDate`, counts the "label: N" form. State only conditions the code checks: the DGT exemption depends on filing Modelo 06 within 60 days of the padrón, 6 months of car ownership and 12 months living outside Spain. Lists the app cannot vouch for say "saved clinic list", never "verified".

Calculator text that reaches the screen is a `Record<Language, …>` table. Functions take `language` with English as the default, or the component looks the text up by id or step number while drawing (`localizeLandingStream`, `localizeUtilityItem`, `localizeMatriculationStep`), so a chosen status or ticked step survives a language switch. Known data strings such as opening hours and clinic or ITV services translate at display time; anything unknown shows as stored.

Every helper names the language of its printout (forms in Spanish, the pet pass in English, DGT headings in Spanish). Preview and print buttons follow the screen language (`masterDossier.previewAction` for "Preview A4"). Pet step names, notes, rules, pet type and names stay as saved, including the seeded English steps. On phones, dialog headers put their buttons under the title (`flex-wrap`, title `min-w-[16rem]`).

## Documents, printing and exports (#85)

The document binder shows each printout's document language. Recipient documents use the recipient's language: Spanish for Spanish offices, landlords and insurers (the Padrón and SIP forms keep their Valencian titles, the SEPA mandate its standard English title), Polish for the Warsaw handover record, English for the EU pet travel pass. Household records (emergency information, pocket card, rental contract check, tax summary) follow the screen language; the contract check labels its Spanish replies "(in Spanish)" and marks them `lang="es"`. Keep official names, form numbers, legal references and Spanish replies as written. Change only app-written text: English placeholders in Spanish forms become Spanish ("Pendiente …"), and claims the code cannot back are removed (the solvency summary is prepared by the applicants and is an estimate; the contract check is the household's own check, not legal advice; the RIVIA request asks the reader to check the rabies dates in the passport). New Spanish text is listed in the #85 HANDOFF for an independent language review.

Each binder row previews its own document. Completeness checks are looked up by document id in one table that holds the binder ids and the dialog ids; an unknown id gets the general "document details" check, and an unknown binder id still shows the solvency summary. Checks read the fields the document data really has.

Documents printed in Spanish format amounts, decimals and dates with `src/lib/export/spanish_format.ts` (`es-ES`: `12,00 €`, `28,9%`, `02/11/2026`; dates are read as UTC; text that is not a YYYY-MM-DD date prints as given). The screen formatters and the `Language` type stay English/Polish. Household records that need a date with a year use `formatTripDate(date, language, { isWithYear: true })` (`20 May 2027`, `20 maj 2027`).

Trip documents print the saved plan. Times are `<time dateTime>` elements with `formatWallClock` text. Car and insurance details have no saved source and print "Not in the app – fill in by hand"; pet panels print as stored. Completeness hints are instructions, because the preview shows them for passed checks too. On phones the preview toolbar wraps so Print and Close stay on screen.

Calendar files and download error messages follow the `vlc_lang` cookie. Calendar apps fetch subscriptions without that cookie, so subscriptions stay English. Translate app-written calendar text (calendar name, shared-owner tag, topic, stage, status, reminders); insert saved titles, descriptions and locations as entered with a replacer function, so `$&` and `{…}` stay literal. PRODID, UID, DTSTART, CATEGORIES, STATUS and TRIGGER, the Todoist CSV and the backup JSON are unchanged.
