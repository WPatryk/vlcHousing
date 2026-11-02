# Ticket 83 coverage inventory

This is the candidate inventory, not independent approval. Source work: Anthropic and OpenAI. Base b069a38f197ca2f21e81b79cfbca979a837ecd31. Existing translation provider, dictionary and formatters are reused.

| Area | Coverage and preserved meaning | Evidence |
| --- | --- | --- |
| Housing header and filters | Link entry, add-home/bookmarklet/documents/contract actions; currency modes; search, area/status/partner/price/bedroom filters; list counts and reset. Saved listing text and partner ownership stay intact. | Housing language unit tests; lifecycle and import-mode E2E; bilingual browser homes |
| Lists and home details | Table, cards and board; all six normal status labels plus legacy known codes; selection, delete, edit, status notifications and Undo; prices, areas, rooms and viewing dates. Table can scroll inside its own container. | Lifecycle E2E and browser homes/home-invalid |
| Import | Link, pasted listing text/image and page-code instructions; loading, supported-link refusal, partial read, anti-bot guidance, extracted counts, editable details, validation, saving, uncertain save and confirmed-save notice. Existing image upload reads filename/text, not a new OCR service. | Red/green unit test and browser import-refused/import-review; import-mode E2E |
| Viewing | In-person/video, date/time, people, address, notes and optional timeline copy; required/invalid values, refused/uncertain save, saving and confirmation only after success. | Housing unit test and browser viewing; existing viewing E2E |
| Inquiry | Style choices, people/pet/document options, intended Spanish date/message, copy success/refusal, WhatsApp and contacted action. Saved listing and user text retained. Generated formal text says documents prepared, no insurer pre-approval. | Landlord calculator regression and browser inquiry |
| Rental contract | LAU input labels, checked clauses, problems/warnings, Spanish replies, copy feedback and document controls. Polish agency fee is euros, not złoty. Legal clauses, thresholds and Spanish replies unchanged. | Calculator test, import-mode E2E and browser contract |
| Landlord documents | Income/rent/savings, source/custom numbers, attached-document choices, preview/print/copy controls, Spanish recipient-language labels. Print interiors remain #85. | Browser landlord-numbers; profile-sync E2E |
| Housing affordability and Warsaw rent | Net income, debts, Warsaw gross rent/admin costs/reserve/tax/exchange rate; estimates and 35% meaning explained; profile-save refusal uses existing translated recovery/reload. No formula changes. | Housing failed-profile-save unit test, lifecycle persistence E2E and browser homes |
| Money and budget | Temporary household income/tax/ZUS/rent/savings inputs explicitly distinguished from saved expenses; expense budget/remaining/paid/estimated; split presets/proportional split/settlement; empty category ledger and saved text preserved. | Finance language units, settlement E2E and browser finance/expense-invalid |
| Spanish tax | Selected-language explanations/labels and percentages; Polish tax titles and residency explanation; existing gross/expense/rate/RETA/IRPF/Beckham calculations retained. Print interiors remain #85. | Existing tax calculator tests and browser tax |
| Shared menu badge | Selected-language currency for expense total, including Polish decimal marks; no total calculation change. | CommandCenterApp regression |
| Valencia housing map | Area details, prices, tooltips and control labels use selected language; official area names/listing text stay as entered. Zoom and attribution touch targets are 44px. | Browser homes measurements |

## States and exceptions

All mounted forms retain the existing validation/business rules. Unit tests cover invalid values, rejected network saves and language changes while errors are open; browser tests cover a real HTTP import refusal, invalid forms, confirmed saved records and both screen sizes. Existing E2E covers reload persistence, viewing sync, bulk deletion and settlement. Clipboard refusal is covered by component handling; physical clipboard/WhatsApp delivery and external portals are not contacted in browser acceptance.

Saved/imported text may remain another language. Official Spanish names and landlord-directed messages/replies/reports are deliberate language exceptions. The generated report and print claims require #85 review; no stored household documents are rewritten. Unmounted RunwayB2BSimulator and PartnerSettlementCard remain unchanged. Real iPhone/Safari and Android/Firefox acceptance remains #71.

Current browser receipts and final check results are recorded in VERIFICATION.md. Earlier captures are retained in separate development folders; none replace the historical #66–#82 evidence.

Separately recorded inherited findings: OTHER-TICKET-FINDINGS.md. The contract form retains its original first-mount rent behavior; this wording task does not claim it loads every selected listing price.

New viewing tasks now use the screen language saved in the existing language cookie when they are created. Their generated title and description translate; the listing title, notes, location, date/time, ownership, status, phase, calendar identifier and save behavior stay unchanged. Existing saved tasks are not rewritten. The bilingual browser journey verifies the new task through the actual timeline after saving the viewing. The initial Polish case failed on the old English task title before this fix.
