# Why the complete-trip-save browser test failed on master

## Summary

The test's own setup step failed, not the app. On line 90 the test opens a direct database connection and adds a temporary trigger that makes the next save fail on purpose. That connection had no lock wait. When the app server was still finishing a request that read or wrote the same SQLite file, SQLite refused the trigger at once with `SQLITE_BUSY: database is locked`. On the slow CI machine this happened in all three tries of one case.

## Evidence

- CI log (run 41435289144, commit 6a142440584c6e97c3159f9e800d354d4dd30cc4): `LibsqlError: SQLITE_BUSY: database is locked` at `complete_trip_save.spec.ts:90:33`, cause `SqliteError: database is locked` from `Statement.run`. Same line on the first try and both retries. 111 other browser tests passed; 3 passed on retry.
- The server log shows `POST /?tab=road-trip` requests in the second before each failure. They follow the check-in tap on line 84, which sends the position to the server and refreshes the plan. Nothing else in the test worker had the database open at that moment: `resetTripState()` and the `afterEach` connection both close in `finally` blocks before line 88.
- The test database uses the default `delete` journal mode (nothing in the repository turns on WAL). In this mode a statement that changes the schema must wait until no other connection is reading or writing. Without a wait, it fails straight away.
- Real-file probe (`tools/lock-probe.mjs`, receipts `probe-unmodified-red.txt` and `probe-repaired-green.txt`): with another process holding a read or write lock for 1.5 s, the unmodified connection fails with `SQLITE_BUSY` after 1 to 2 ms. The same statement with `timeout: 5000` waits about 1.5 s, then succeeds. A lock held for 7 s still fails after about 5.5 s, so the wait is limited.

## Earlier master runs had the same failure

The saved logs in `../ci-failure-1/history-logs/` show this test-side lock error before:

| Master run | Test-side `SQLITE_BUSY` lines in the run | Complete-save case outcome |
| --- | --- | --- |
| 41173541309 (31 Oct, batch baseline) | line 90 and line 97 (`DROP TRIGGER`, same connection), plus `helpers/trip_state.ts:18` | 1440 Polish failed all 3 tries |
| 41226241488 (31 Oct) | line 90 | 1440 English passed on retry |
| 41302928191 (1 Nov) | line 90 | 390 English passed on retry |
| 41435289144 (2 Nov, this failure) | line 90 | 390 English failed all 3 tries |

So this is a known intermittent failure, not something new in ticket 83. In the last three runs the app server logged no lock errors of its own. Only the oldest run (older code) also shows the server's own startup step `bootstrapTripPersistence` (`src/db/trip_persistence.ts:22`) failing with `SQLITE_BUSY` after a 5214 ms request. That run is the only one where a 5000 ms wait (`trip_state.ts:18`) was also not enough. That is a separate server-side problem in older code. This repair does not cover it and does not claim to.

## Hypotheses checked

1. **Test connection has no lock wait while the server briefly holds the lock (confirmed).** Prediction: adding the project's 5000 ms wait lets the statement finish once the server's request ends. The probe shows exactly this.
2. **The app leaves a transaction open (rejected for this failure).** A lock that never ends would also block the app's own later saves, and the same flow passed at 1440 px in both languages and at 390 px in Polish in the same CI run. The server requests before the failure finished in 37 to 96 ms.
3. **Leftover journal or WAL files from earlier tests (rejected).** Journal mode is `delete`, and every browser run starts from a freshly seeded database.
4. **The driver already waits by default (rejected).** The failure arrives after 1 to 2 ms, which is not a wait. `@libsql/client` 0.17.4 only passes `timeout` to the native driver when it is set.

## Why this repair

The failing test is the one that runs a schema change (`CREATE TRIGGER`) right after a server request, so it is the one that broke. Its siblings already set a lock wait: `previous_plan.spec.ts` and `tonight_stop.spec.ts` pass `timeout: DATABASE_LOCK_TIMEOUT_MS` (5000), and `helpers/trip_state.ts` plus three other specs run `PRAGMA busy_timeout = 5000`. The app's own connection uses `timeout: 5000` (`src/db/index.ts:20`). The `timeout` option also covers the `SELECT 1` check the driver runs when it opens a connection, which a later `PRAGMA` cannot.

## Same risk elsewhere, not changed

Four other specs also open direct connections without a lock wait: `departure_exception.spec.ts:17`, `driving_allowance.spec.ts:18,30,124`, `overnight_stays.spec.ts:6` and `route_a72.spec.ts:24,47`. They have not failed this way in the recorded runs, and this repair is limited to the failing test. If one of them shows `SQLITE_BUSY` later, the same one-option change applies.

## Limits

- The probe runs on Windows; CI runs on Linux. The locking rule involved is SQLite's own and is the same on both systems, but the exact CI timing was not reproduced locally.
- The libsql wait blocks the test worker's thread for up to 5 s. This is safe here because the lock holder is the separate app server process; a holder in the same Node thread could not release the lock while the wait runs.
- The three other flaky tests in that run (sign-in, housing language, Road Trip journey) are not part of this repair.
