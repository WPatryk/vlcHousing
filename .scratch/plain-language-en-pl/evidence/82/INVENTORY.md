# Ticket 82: screens and states

Candidate based on `9cf238fb668df0b67c777236aab2ac9c50277100`. Read against live issue 82 (no comments; blocker 80 closed). This inventory is for independent review, not a completion receipt.

| Area | States and text owned by 82 | Evidence |
| --- | --- | --- |
| Overview preparation card | Three score bands, four parts of the move, expand/collapse, weighted scores, generated explanations, unfinished tasks, owner, due date and section buttons | Readiness rendering test, existing calculation tests, four browser views |
| Overview task summary and cards | Personal/shared tasks and empty lists, completion/undo, counts, packing and housing summaries, recorded expenses and savings, selected route, travel reminders | Task notification helper shared by three callers; browser views; source review |
| Overview document dates | DGT/RIVIA not started, within time, soon, urgent, expired; rabies waiting/met date; selected-language dates/counts and generated next steps | Existing date calculation tests, rendering test and browser overview; all status branches source-reviewed |
| Task timeline and priority table | Stage/topic/partner filters, empty filtered list, stored title/description, owner/status, due date, add/edit/delete and confirmation | Task rendering tests; browser add/completion/undo/filter; source review of both tables |
| Task forms | Add/edit, all stage/topic/priority/owner/status choices, required title/date guidance, pending, saved, uncertain save and delete recovery | Task tests; browser form/save; source review of edit/delete paths |
| Task notifications | Confirmed completion, pending again, Undo, uncertain save/undo failure, language changes while message is open | Task tests, real completion/undo in four browser views |
| Calendar subscription | Partner selection, subscription vs downloaded copy, Apple/Google links, QR label, clipboard copied/refused, manual-copy recovery, download/close | Calendar refusal rendering test, four browser views; URL/QR existing tests; no external calendar account used |
| Warsaw summary | Inventory/important counts, estimated value and exchange rate, condition counts/share, entered reading count, key total, room filters, prepare/add controls | Four browser views and existing inventory tests |
| Warsaw meters | Built-in names/locations/notes, custom text unchanged, empty/invalid/valid readings, lower-final warning, difference and units, photo reminder | Rendering test with custom names and invalid reading/language switch; existing validator/difference tests; invalid browser views |
| Warsaw keys | Built-in/custom labels/descriptions, total, zero/disabled decrement, increment/decrement accessible names and sizes | Custom-name rendering/action test; legacy browser case; four browser views |
| Warsaw inventory | Known room/category and condition labels, preserved item names/notes, search/filter/reset, empty results, row/all selection, bulk delete count/confirmation, edit/delete/condition action, uncertain save | Legacy add/condition browser case; four language views/empty search; source review of bulk/delete/error paths |
| Warsaw item form | New/edit, title/room/category/quantity/condition/value/important/notes, native numeric limits, translated required/invalid guidance, pending, confirmed saved and uncertain save | Rendering tests for invalid quantity and rejected save; legacy real save; four invalid form views |
| Handover document preparation | Intended Polish language, people/address/type/notes, copy success/refusal, preview/config tabs and print/open/close labels | Four preparation views, existing legacy print-open check; source review |

## Boundaries and preserved data

- Ticket 85 owns the official Polish handover print view, declarations and generated document text; this candidate changes the surrounding preparation screen only. Existing print content may contain bilingual legacy labels; it is not claimed reviewed here.
- Ticket 85 owns ICS/CSV document content and server export responses. Calendar subscription controls belong to 82, as explicitly required by its live acceptance criteria; the guide's previous overlap is corrected.
- Housing/finance interiors remain 83; pet/Valencia/DGT interiors remain 84. Their overview summaries and the mounted overview document-date card belong to 82.
- Saved titles, partner names, pet descriptions/compliance notes, inventory names/notes, readings, serials, addresses and amounts remain as entered. Known room/category options and built-in meter/key labels translate for display. Unknown labels stay untouched; no records or generated historical documents are rewritten.
- Readiness formulas, default scores, weights, thresholds, ranking and saved task routing remain unchanged. Descriptions no longer claim a score verifies legal compliance or that an unfinished task is booked. App defaults such as sample document people/dates/readings are preserved, with their limitations recorded in the handoff.
- Meter/key edits currently remain in this page's state. They feed the document but do not persist across reopening. The photo control only marks a reminder; it does not upload a photo. The copy now says this explicitly.
- Browser proof is Chromium at 1440×900 and 390×844. Physical phone checks remain open under 71.
