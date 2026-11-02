# Test-only follow-up for ticket 83: lock wait in the complete-save test

## Problem and change

The complete-save browser test adds a temporary database trigger to force one failed save. Its direct database connections had no lock wait. When the app server was still finishing a request, SQLite refused the trigger at once with `SQLITE_BUSY`, and master check 41435289144 failed. The repair gives the three direct connections in `e2e/complete_trip_save.spec.ts` the same 5000 ms lock wait used by the sibling specs and the app: one named constant `DATABASE_LOCK_TIMEOUT_MS = 5000` and `timeout: DATABASE_LOCK_TIMEOUT_MS` on each `createClient` call. 4 lines added and 3 removed. No app code, assertion, test time limit or retry setting changes.

## Decisions for Patryk to review

- Fix only the failing spec. Four other specs open direct connections without a lock wait (listed in DIAGNOSIS.md). They have not failed this way, so they stay unchanged.
- Use the client `timeout` option, as in `previous_plan.spec.ts` and `tonight_stop.spec.ts`, rather than `PRAGMA busy_timeout`. The option also covers the driver's opening check, and it keeps the change to one option per line. No shared helper: the brief preferred a constant plus option, and the file already uses the name `database` for local variables.
- The server-side lock error seen only in the oldest master run (31 Oct, older code) is a separate problem and is not addressed here.

## Proof

Red/green with a real SQLite file and a separate lock-holding process (`tools/lock-probe.mjs`): the unmodified connection fails in 1 to 2 ms with `SQLITE_BUSY` (exit 1, twice). The repaired connection waits about 1.5 s for the lock to be released and succeeds, and stops after about 5.5 s when the lock is held for 7 s (exit 0, twice). All 5 tests in the file then passed on the first local try, with assertions unchanged. Details and receipts are in VERIFICATION.md.

## Limits and delivery

Issue 83 stays open until this follow-up is independently reviewed, merged and the integrated master check passes. Ticket 84 has not started. The exact CI timing was not reproduced locally (Windows probe, Linux CI); the SQLite locking rule involved is the same on both. The three other flaky tests in that run (sign-in, housing language, Road Trip journey) are not part of this repair.

Contributors: Anthropic work Claude Opus 5.5 only (diagnosis, probe, repair and checks). An independent review from another model family is needed. Raw CI logs and Playwright traces stay ignored and excluded because they can hold test session data.
