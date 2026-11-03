# Ticket 85 checkpoint 1: binder and A4 preview (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- `document_preview_helpers.ts`: `validateDocumentPreflight(type, data, language = "en")`. Same ids, same pass/fail rules, same pages; check labels/hints, title and "prepared for" text come from EN/PL tables keyed by check id. The 8 broken characters are gone. The switch moved to `findPreflightSpec` (complexity of the main function goes down, not up). No internal id in the title any more.
- `A4DocumentPreviewModal.tsx`: passes the language; translated paper size, "Fit", mobile print label; completeness badge name is its visible text ("Missing details: N"), tooltip translated; zoom buttons 44 px.
- `master_dossier.ts`: plain EN/PL titles and purposes (no "underwritten" or "100% exemption" claims), new `outputLanguage` per document; "EU Transit Corridor" → "EU".
- `MasterDossierModal.tsx`: list semantics, document language per row, translated reference/rules labels, "Available", page count label, dates via `formatWallClock`, translated close labels, preview gets the row title and language line.
- Dictionary: `documentPreview` and `masterDossier` rewritten in EN/PL; unused `preflightPassedAll`, `printAll`, `binderCatalog`, `pages` removed.

Red → green: `red-preview-checks.txt` (4 failed) → `green-preview-checks.txt` (20 passed); `red-binder-preview.txt` (3 failed) → `green-binder-preview.txt` (40 passed incl. `src/lib/export`). `tsc-chunk1.txt` exit 0.

Test corrections (copy changes, not weakening): RIVIA hint pin updated to the new English hint; catalog test fixtures given `outputLanguage`. One test expectation of mine was wrong (only recommended items missing keeps the badge green, an existing rule); the test now uses a missing required item.

Next: trip documents (emergency information, pocket card), then print bodies, exports, E2E and docs.
