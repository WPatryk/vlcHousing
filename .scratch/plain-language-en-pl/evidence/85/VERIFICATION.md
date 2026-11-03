# Ticket 85 verification

## Final candidate (2026-11-03, after the accuracy repairs)

Frozen at 05:49: `source-manifest.json`, 46 files; `manifest.py check` matched before and after every check. Same tools and safeguards as below (no `TURSO_*` names, no env files, fresh `.e2e` database, port 3183).

| Check | Log | Result |
| --- | --- | --- |
| `tsc --noEmit` | `tsc-final-2.txt` | exit 0 |
| `pnpm verify` | `verify-final-2.txt` | exit 0: 124 files, 1,386 tests passed; build compiled; same 2 lint warnings in untouched files |
| Full `pnpm test:e2e --reporter=line --trace retain-on-failure` | `e2e-final-2.txt` (share `e2e-final-2-redacted.txt`) | **exit 0: 123 passed, 0 failed, 0 flaky** (22.5 min, 05:50–06:13); no retries, no traces kept |
| Complexity | `complexity-final.txt` | identical to `complexity.txt` |

History: restored 295 files from the existing archive (not re-saved); all 1,788 hashes match the incoming bytes, no new files (`historical-restore-receipt-final-2.txt`). Port 3183 free after; keep-awake 49452 untouched. Secret scan: no matches outside the raw logs. `browser/` now holds this run's captures.

## Initial candidate (2026-11-02, superseded)

The checks below ran on the first-round candidate (`source-manifest-initial.json`, 41 files; `manifest.py check` printed "manifest match" before and after the browser run). Date 2026-11-02. Node v24.21.0 locally (CI uses 20.x), pnpm 9.15.5 through the pinned wrapper, Playwright 1.63.0 (`versions.txt`). No `TURSO_*` names before every command, no env files, no household database: tests used only the fresh `.e2e` database on port 3183.

| Check | Log | Result |
| --- | --- | --- |
| `tsc --noEmit` | `tsc-final.txt` | exit 0 |
| `pnpm verify` (lint, unit tests, build) | `verify-final.txt` | exit 0: 124 files, 1,377 tests passed; build compiled; 2 lint warnings, the same as in #84 and in files #85 did not touch |
| Full `pnpm test:e2e --reporter=line --trace retain-on-failure` (port 3183) | `e2e-final.txt` (share `e2e-final-redacted.txt`) | **exit 0: 123 passed, 0 failed, 0 flaky** (22.4 min, 22:35–22:57); `CI` unset, so no retries; no trace kept because nothing failed |

## Red → green

| Change | Red | Green |
| --- | --- | --- |
| Completeness text in EN/PL | `red-preview-checks.txt` (4 failed) | `green-preview-checks.txt` |
| Binder titles and document language | `red-binder-preview.txt` (3 failed) | `green-binder-preview.txt` |
| Trip documents | `red-trip-documents.txt` (5 failed) | `green-trip-documents.txt` (96 passed) |
| Recipient print bodies | `red-recipient-print.txt` (4 failed) | `green-recipient-print.txt` (48 passed) |
| Contract check and tax summary | `red-lau-tax-print.txt` (2 failed) | `green-lau-tax-print.txt` (1,169 passed) |
| Calendar file and signed-out messages | `red-exports.txt` (3 failed) | `green-exports.txt` (59 passed) |
| Failed-download messages (500) | written after the change; no separate red run | `green-exports.txt` |
| Generic completeness hint | `red-generic-hint.txt` (1 failed) | `green-generic-hint.txt` (40 passed) |
| Preview toolbar at 390 px | `red-preview-toolbar-390/` (Print and Close off-screen) | `e2e-targeted-3.txt` (26 passed, strict checks) |

Expected values were captured from real output (placeholders first), never guessed.

## Browser proof

- `browser/`: EN/PL × 1440×900 / 390×844 screenshots of the binder, contract-check preview, emergency information and pocket card; print-media screenshots and A4 PDFs (contract check 2 pages, handover 2, emergency information 1, pocket card 1); PL/EN calendar files; `*-measurements.json` (all controls ≥ 44 px, nothing off-screen, no page overflow; the one recorded exemption is the binder footer clipping at 390 px, finding 11). No console errors in any of the four runs. These captures come from the final run.
- `browser-preview.md`: live T3 preview check in Polish at 390 px (own tab, closed; own server, stopped).

## Safety receipts

- Historical captures: saved before the runs (1,788 files). After the final run `restore` put back 292 files and all 1,788 hashes match the incoming bytes; no new files (`historical-restore-receipt-final.txt`). Earlier targeted runs needed no restore.
- Port 3183 free after every run; keep-awake 49452 present and untouched.
- Secret scan (`scan-secrets.py`): only the raw `e2e-final.txt` holds the test PIN; `e2e-final-redacted.txt` is clean. Raw logs, traces, the preview start script and server log stay private.
