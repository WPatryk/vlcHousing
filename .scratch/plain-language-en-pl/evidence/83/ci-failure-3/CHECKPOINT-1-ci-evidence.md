# Checkpoint 1: what the master check actually shows

Saved 2026-11-02 by the test-repair worker (work Claude Opus 5.5).

- Master check run 41435289144, job 125243423053, exact commit 6a142440584c6e97c3159f9e800d354d4dd30cc4: browser tests 111 passed, 3 flaky (passed on retry), 1 failed.
- The failed test is `complete_trip_save.spec.ts:31` at 390 px in English. All three tries stopped at line 90 with `LibsqlError: SQLITE_BUSY: database is locked` (cause `SqliteError: database is locked`, thrown from `Statement.run` in the libsql driver).
- Line 90 is the test's own `CREATE TRIGGER fail_complete_trip` statement on a test connection opened at line 88 with no lock wait. The app was not asked to do anything yet at that point; the error happens in test setup.
- The server log shows several `POST /?tab=road-trip` requests in the second before each failure (for example 11:21:48.27 to 11:21:48.97 for the first try). These follow the check-in tap on line 84.
- The same test passed at 1440 px in both languages and at 390 px in Polish in the same run.

Raw log: `raw/failed-run-41435289144.log` (ignored by `*.log`; it contains the fixed test-only PINs, so it must not be committed).

Next: prove with a real SQLite file that a test connection without a lock wait fails at once while another process holds the lock, and that the project's existing 5000 ms wait succeeds once the lock is released.
