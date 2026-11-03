# Ticket 85: files safe to commit

Source (46 files): exactly the paths in `source-manifest.json`.

Evidence in `.scratch/plain-language-en-pl/evidence/85/`:
- `HANDOFF.md`, `INVENTORY.md`, `VERIFICATION.md`, `COMPLEXITY.md`, `OTHER-TICKET-FINDINGS.md`, `ALLOWLIST.md`, `browser-preview.md`, `CHECKPOINT-0.md` … `CHECKPOINT-9.md`
- `source-manifest.json`, `source-manifest-initial.json`, `versions.txt`, `complexity.txt`, `complexity-final.txt`, `complexity-raw.json`
- `red-*.txt`, `green-*.txt`, `tsc-*.txt`, `verify-final.txt`, `verify-final-2.txt`, `capture-*.txt`, `e2e-documents-1..4.txt`, `e2e-targeted*.txt`, `e2e-final-redacted.txt`, `e2e-final-2-redacted.txt`, `historical-restore-receipt-*.txt`
- `red-preview-toolbar-390/`, `browser/` (PNG, PDF, ICS, measurements JSON)
- Tools: `run-check.ps1`, `run-e2e-final.ps1`, `manifest.py`, `measure-complexity.cjs`, `preserve-history.py`, `scan-secrets.py`, `edit-*.py`, `show-received.py`

Keep private (do not commit): `e2e-final.txt` and `e2e-final-2.txt` (test PIN), `redact-log.py` (holds the patterns it removes), `historical-before.zip`, `historical-hashes.json`, `test-results/`, traces, cookies, and the preview start script and server log in the local temp folder.

Scan: `python -I scan-secrets.py e2e-final.txt e2e-final-2.txt redact-log.py` reports no matches in the list above.
