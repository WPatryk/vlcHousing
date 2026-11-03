# Ticket 85 checkpoint 8: Spanish number and date formats (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- Finding 7: the seven documents printed in Spanish whatever the screen language (solvency summary, EX-18, Padrón, SIP, SEPA mandate, RIVIA, DGT) now show amounts as `12,00 €` / `15.000,00 €`, decimals with a comma (`28,9%`, `13,8 CVF`, `12,5 meses`) and dates as `02/11/2026`. New `src/lib/export/spanish_format.ts` (`formatEuroEs`, `formatNumberEs`, `formatDateEs`; `es-ES`, dates read as UTC; text that is not a YYYY-MM-DD date, such as "Vigente (< 3 meses)", is printed as given). `Language` and the screen formatters are unchanged. Values are unchanged; only how they are written.
- Fixed text written in the old order: EX-18 `€12,00`, `(€12.00)`, `€7.200` → `12,00 €`, `7.200 €`; DGT `0.00 € (Exento)` → `0,00 € (Exento)`; solvency `Límite Seguro: 35.0%` → `35,0%`; two default solvency checklist texts `(€15.000+)` → `(15.000 € o más)` and `(+€452/mes)` → `(+452 €/mes)`.
- DGT road-tax band was printed in English (`12 to 15.99 CVF`); the print view now maps the five calculator bands to Spanish (`De 12 a 15,99 CVF`), unknown bands print as given. The calculator and its test are unchanged.
- Red `red-spanish-formats.txt` (solvency `€1,200` order) → captures `capture-spanish-formats.txt` → green `green-spanish-formats.txt` (64 files, 793 tests). The format check ignores a `€` that ends the previous amount (`15.000,00 €12,5 meses` is two neighbouring values in the page text). Edit script `edit-spanish-formats.py` (byte-level, counts checked); `show-received.py` reads captured values.
- Complexity: every function ≤ 10 or unchanged (`complexity.txt`).

Not changed: the copyable Spanish Markdown report in `solvency_dossier.ts` (`markdownSolvencyReport`) still uses `€1,200` style; recorded.

Next: docs (HANDOFF, INVENTORY, findings, VERIFICATION, ALLOWLIST, COMPLEXITY, language guide), freeze manifest, final tsc, verify, full E2E.
