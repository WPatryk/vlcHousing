# Verification of the complete-save lock repair

Run on 2026-11-02 in the isolated working copy `feat-80-plain-language-shared`, branch `fix/83-complete-save-test-lock`, base and HEAD 6a142440584c6e97c3159f9e800d354d4dd30cc4, repair uncommitted. Node 24.21.0 (CI uses Node 20.x), pnpm 9.15.5 through the batch's pinned wrapper. No `TURSO_*` variables were present before each command. Only the local, freshly seeded `.e2e/properties.db` and temporary copies of it were used.

| Check | Receipt | Result |
| --- | --- | --- |
| Lock probe, unmodified connection | `probe-unmodified-red.txt`, second run in `probe-repaired-green.txt` | RED as expected, exit 1 both times: `SQLITE_BUSY` after 1 to 2 ms with a write lock and with a read lock held by another process |
| Lock probe, repaired connection (`timeout: 5000`) | `probe-repaired-green.txt` (two runs) | GREEN, exit 0 both times: succeeds after 1521 to 1626 ms once the 1.5 s lock is released; stops with `SQLITE_BUSY` after 5511 to 5539 ms when the lock is held for 7 s |
| Every test in `e2e/complete_trip_save.spec.ts`, one local run, no retries | `e2e-targeted-complete-trip-save.txt` | 5 passed, exit 0: the four save journeys (1440 and 390 px, English and Polish) and the offline setup test |
| `corepack pnpm@9.15.5 exec tsc --noEmit` | `tsc.txt` | exit 0, no `.scratch` file reached the type check |
| `pnpm verify` (lint, unit tests, production build) | `verify.txt` | exit 0; lint shows only 2 existing warnings in app files; 119 test files and 1348 tests passed; build compiled |

What this proves and what it does not:

- The probe is the red/green proof of the cause. It uses the real driver, a real database file, the real schema and the exact trigger statement from line 90.
- The targeted browser run shows the repaired file still passes with every assertion unchanged. It does not reproduce the CI timing. A local browser run on the unmodified spec was not attempted; the proof for the unmodified connection is the probe.
- The full browser suite was not run locally for this 4-line test-only change. The pull request and merged master checks must run it.
- `e2e/` is excluded from `tsc`; Playwright compiled and ran the edited spec.

How to rerun the probe: run `pnpm exec tsx e2e/database_bootstrap.ts`, then `node .scratch/plain-language-en-pl/evidence/83/ci-failure-3/tools/lock-probe.mjs unmodified` (expect exit 1) and `... lock-probe.mjs repaired` (expect exit 0). Delete the `tmp_dir` each run prints after it exits.

Historical evidence: the run rewrote 28 of 29 files in `.scratch/adjustable-road-trip-final/evidence/66/browser/`. They were backed up first (`history/`, not for commit), the new captures copied to `browser/`, and the incoming bytes restored from the backup. Afterwards 0 of 29 SHA-256 hashes differ, and git still shows only the 4 incoming observation edits (`historical-restore-receipt.txt`).

Servers: the targeted run started its own Next.js dev server on port 3183; Playwright stopped it and nothing was listening on 3183 afterwards. No other server was started or stopped. The probe's temporary folders under the system temp folder were deleted after each run.
