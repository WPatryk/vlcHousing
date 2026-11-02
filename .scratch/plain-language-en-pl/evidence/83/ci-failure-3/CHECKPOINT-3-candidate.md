# Checkpoint 3: uncommitted test-only candidate ready for the coordinator

Saved 2026-11-02 by the test-repair worker (work Claude Opus 5.5). Repair attempt 1 of 3 for this failing check.

State: branch `fix/83-complete-save-test-lock` at 6a142440584c6e97c3159f9e800d354d4dd30cc4. The only source or test change is `e2e/complete_trip_save.spec.ts` (+4 / -3). Nothing committed, pushed or opened. Incoming changes to LEDGER.md, RESUME.md, earlier evidence and untracked files were left exactly as found. Issue 83 stays open; ticket 84 has not started.

## Exact safe allowlist for the commit

Test change:

- `e2e/complete_trip_save.spec.ts`

Evidence in `.scratch/plain-language-en-pl/evidence/83/ci-failure-3/`:

- `CHECKPOINT-1-ci-evidence.md`
- `CHECKPOINT-2-reproduction.md`
- `CHECKPOINT-3-candidate.md`
- `DIAGNOSIS.md`
- `REPAIR-HANDOFF.md`
- `VERIFICATION.md`
- `repair.diff.txt`
- `probe-unmodified-red.txt`
- `probe-repaired-green.txt`
- `e2e-targeted-complete-trip-save.txt`
- `tsc.txt`
- `verify.txt`
- `historical-restore-receipt.txt`
- `tools/lock-probe.mjs`
- `browser/` (28 new captures, 2.9 MB: 24 PNG screenshots and 4 observation JSON files; no session data). Optional: drop this folder if screenshot weight matters; the receipts above carry the proof.

Do not commit:

- `raw/` (ignored; the CI log contains the fixed test-only PINs)
- `history/evidence-66-browser-before.zip` and `history/evidence-66-browser-before.sha256.json` (local backup of earlier evidence)
- `test-results/`, `playwright-report/`, `.e2e/` (ignored; traces can hold sign-in session data)

The receipts and captures were searched for the sign-in session name, the secret setting name and both test PINs; none matched.
