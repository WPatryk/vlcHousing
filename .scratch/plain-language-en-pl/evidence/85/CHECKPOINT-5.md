# Ticket 85 checkpoint 5: browser journey and targeted runs (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- New `e2e/documents_language.spec.ts`: EN/PL at 1440×900 and 390×844. Binder rows show the document language; contract-check preview (zoom, fit, check list) and handover preview; A4 PDFs and print-media screenshots for contract check, handover, emergency information and pocket card (pocket card asserted as 1 page; other page counts recorded: 2, 2, 1); calendar file name and reminders in the cookie language with machine fields kept; Todoist header unchanged; signed-out download message in the cookie language; no console errors. Every measured area is checked for ≥ 44 px controls, nothing off-screen, nothing cut off and no page overflow, except one recorded clipping exemption (binder footer at 390 px, finding 11). Captures in `browser/` (separate from historical captures).
- Fixes found by the journey:
  - Generic completeness hint said "This document has no details yet" even when the check passed (the preview shows hints for passed checks). Now an instruction. Red `red-generic-hint.txt` → green `green-generic-hint.txt` (40 passed).
  - Preview toolbar at 390 px: Print and Close were off-screen, title and language line cut off. `flex-wrap` on the action row; title and language line wrap. Layout edit, not wording; see finding 10. Before: `red-preview-toolbar-390/`; after: strict checks pass.
  - `transit_execution.spec.ts` still pinned the old pocket-card text (`3PMSF: yes`, `PL_A2`); updated to the captured new text.
- Spec development runs: `e2e-documents-1..3.txt` failed on my own test assumptions (fully compliant sample contract has no suggested reply; the 390 px layout problems; binder overlay after `page.pdf()`, finding 12). `e2e-documents-4.txt` 4 passed.
- Targeted runs (6 specs: new journey, statutory dossiers, road trip, daylight, A72 route, export contracts): `e2e-targeted.txt` 18 passed / 1 failed (the stale pocket-card pin) → `e2e-targeted-2.txt` road trip 11 passed → `e2e-targeted-3.txt` **26 passed, exit 0** after the toolbar fix with strict 390 px checks. `tsc-chunk5.txt` exit 0.
- Historical captures: `preserve-history.py save` (1,788 files) before the runs; `restore` after the targeted runs restored 0 files, all hashes match (`historical-restore-receipt-targeted.txt`). Port 3183 free afterwards; keep-awake 49452 present.

Next: complexity, T3 preview proof, docs (AGENTS, CONTEXT, language guide), final gates (tsc, verify, full E2E with trace), HANDOFF/VERIFICATION.
