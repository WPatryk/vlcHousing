# Ticket 85 checkpoint 3: printed recipient and record documents (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- Solvency summary (Spanish): the subtitle and the copied Spanish report no longer call themselves an "Informe Oficial de Suscripción" for named insurers; both now say the applicants prepared it and it is an estimate, not an insurer decision.
- EX-18 (Spanish): the unpaid receipt number prints "Pendiente: se obtiene al pagar en el banco"; the calculator default `tasa790Nrc` is now `""` (it was the English placeholder, never user-entered).
- DGT (Spanish): `nieNumber` default "Pendiente (solicitud EX-18)"; the 8 step titles and offices print from a Spanish table keyed by step number in the print view (unknown steps print as stored).
- RIVIA (Spanish): "Pasaporte europeo emitido en Polonia", "Vacuna de refuerzo en vigor".
- Pet travel pass (English): "Rabies (first dose or booster)", "48 to 24 hours before departure", "10-day window".
- Warsaw handover record (Polish): whole condition label (`split(" (")[0]`, so "Ślady użytkowania", "Wymaga naprawy"); rooms and categories via `handoverLabel(value, translations.pl)` because this document is always Polish. `getConditionBadgeConfig` unchanged.
- Rental contract check and tax summary: now follow the screen language (EN/PL clause titles, explanations, regime titles and the 183-day note already existed in the calculators). Spanish replies stay in Spanish under "Suggested reply to the landlord (in Spanish):" with `lang="es"`. "Dictamen Jurídico" (legal opinion) became "Our own check … It is not legal advice." Money via `formatMoney`, dates via `formatRelocationDate`, rates like the screen card. `lauAudit.sheetHelp` EN/PL updated (no longer "The sheet is in English"). New keys: 12 in `lauAudit`, 10 in `spanishTax`, `masterDossier.printedOn`.
- Padrón, SIP, SEPA bodies unchanged (official Spanish/Valencian; labelled in the binder).

Red → green: `red-recipient-print.txt` (4/4 failed), `red-lau-tax-print.txt` (2 failed, 4 passed) → `green-recipient-print.txt` (48 passed), `green-lau-tax-print.txt` (1169 passed in 94 files: `src/components/{export,housing,landing,handover,pet,transit,layout}` and `src/lib`). `tsc-chunk3.txt` exit 0.

New Spanish text needing a Spanish speaker's review: solvency note, EX-18 pending text, DGT pending NIE and the 8 step titles/offices, RIVIA passport and booster lines. Listed again in HANDOFF.

Next: exports (calendar file, Todoist/backup error responses), then the new E2E journey, browser proof, docs.
