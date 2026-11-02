# Checkpoint 2: lock failure reproduced and repaired with a real SQLite file

Saved 2026-11-02 by the test-repair worker (work Claude Opus 5.5).

- Probe: `tools/lock-probe.mjs`. It copies the freshly seeded browser-test database into a new temporary folder, starts a second Node process that holds a SQLite lock (like the app server while it handles a request), then runs the exact `CREATE TRIGGER` statement from `complete_trip_save.spec.ts:90` with the installed `@libsql/client` 0.17.4 driver. The database uses the default `delete` journal mode, so an open reader or writer in another process stops this statement from finishing.
- Red, unmodified test connection (`createClient({ url })`): `SQLITE_BUSY` after 1 to 2 ms against both a write lock and a read lock. Exit 1. Same result on two separate runs (`probe-unmodified-red.txt`, `probe-repaired-green.txt`). This is the CI error, and it fails at once, which shows the driver has no default lock wait.
- Green, repaired test connection (`createClient({ url, timeout: 5000 })`): the statement waits about 1.5 s until the other process releases its lock, then succeeds (1521 to 1626 ms). When the lock is held for 7 s, the wait stops with `SQLITE_BUSY` after about 5.5 s, so it is limited, not endless. Exit 0 on both repaired runs.
- The lock holder must be a separate process: the libsql wait is synchronous and would block a holder in the same Node thread. In the browser test the holder is the Next.js dev server, which is a separate process.
- A first probe version waited for the holder to exit before trying (an async function returned the exit promise). That version is replaced; its output is not used as evidence.

Repair now applied (uncommitted): `e2e/complete_trip_save.spec.ts`, 4 lines added and 3 removed (`repair.diff.txt`). It adds `DATABASE_LOCK_TIMEOUT_MS = 5000` and passes it as `timeout` to the three direct test connections. Confirmed: matches `e2e/previous_plan.spec.ts:12,19`, `e2e/tonight_stop.spec.ts:12,18` and the app's own `src/db/index.ts:8,20`.

Next: back up the historical browser evidence, run the five tests in the file once, restore the incoming bytes, then run verify and typecheck.
