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
| Estimated cost | Estimate | Szacunek |
| Confirmed amount | Verified amount | Zweryfikowana kwota |

The last seven terms guide later area tickets; #80 does not claim those areas are already reviewed. A target is not a computed result, a tentative stop is not a reservation, and removing a hotel record in the app never cancels an outside booking.

Keep user-authored names, addresses, notes, booking references, imported listings and saved document text as entered. Do not infer the original language or rewrite saved records. Preserve official names (NIE, EX-18, RIVIA, SIP, SEPA, ZUS, Ryczałt) and required recipient-language declarations. Explain an unfamiliar name in the interface language. The document ticket owns clear intended-language labels.

Reuse `LanguageContext` and the existing flat translation dictionary. The saved local preference remains supported; the cookie supplies server rendering and the provider keeps `html.lang` current. Use selected-language number formatting. Read trip clock times with `trip_format.ts`, preserving their saved local offset. Input values, exchange rates, dates and calculations retain their meaning.

Expected action failures are translated at their display boundary. Keep the error code or untranslated reason in state and translate it while rendering, so a language switch updates it. Recognise a refusal by the constant the server code throws (for example `ARRIVAL_BEFORE_DEPARTURE_ERROR`), never by a copied sentence. Say where errors are shown; do not mention highlighted fields unless fields are actually marked. Preserve field identity, stale-screen codes, offline refusal and reload actions. Unexpected details receive a translated explanation asking the user to reload and check before retrying: an uncertain response does not prove a save failed. Shared notifications translate their controls; the action that creates a notification owns its message and action label.

## Ownership

| Ticket | Surfaces and all their normal, empty, loading, invalid, saving, success, rejected and offline states |
| --- | --- |
| #80 | Login and PIN feedback; language preference/page metadata; brand subtitle; desktop/mobile menu and header; search chrome, built-in navigation/actions and item summaries; required setup; all four settings tabs; diagnostics and backup control; shared notification controls, currency input and offline banner/fallback. |
| #81 | Road Trip and packing interiors, routes/maps, position, check-in queues and rejected replay, driving adjustments, stops, hotels, previous-plan preview/restore, car/courier messages and notification producers. Reuse #66–#70 protections. |
| #82 | Overview/readiness, task/timeline interiors, Warsaw handover editor, task notifications and generated task explanations. |
| #83 | Housing search/import/viewing interiors and household finance tools, calculations, validation and notifications. |
| #84 | Pet travel and Valencia registration/healthcare/banking interiors and generated instructions. |
| #85 | Document catalog descriptions (including their search results), previews, print/export controls, recipient-language labels, calendar subscription interior and export responses. #80 owns the shared entry buttons and diagnostics backup recovery. |
| #86 | Reconcile every inventory and cross-area switch/reload/formatting/error journey. Record actual device gaps; automated Chromium does not complete #71. |

Each owner covers text supplied by its actions/calculations as well as component literals and dictionary entries. Shared search preserves saved text whose origin cannot be safely distinguished; the area owners must review app-generated saved defaults without rewriting household data. Machine-required ICS/CSV/JSON tokens and units are intentional exceptions. The service worker's plain-text fallback is explicitly bilingual because the app may not have loaded a language preference.

Detailed #80 state inventory, evidence and known gaps: `.scratch/plain-language-en-pl/evidence/80/HANDOFF.md`.
