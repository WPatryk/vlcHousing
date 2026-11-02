# Checkpoint 1: what the failed CI unit step actually printed

Written 2026-11-02 by the test diagnosis helper (work Claude account, Opus 5.5). Read-only: no source, test or config change, no CI rerun, commit, push, PR, issue or power action.

## Run

- Run 41416951581, attempt 2, job 125204773633, head `f8c81613a977586c0f4250df8e95ab4535398037`, 09:48:23–09:50:45 UTC.
- Steps: lint passed; unit tests failed; Chromium, E2E, audit and build skipped.
- Unit result: 118 of 119 files passed; 1346 of 1348 tests passed; 2 failed. Unit duration 90.36 s (attempt 1: 86.5 s; earlier passing run: 54 s).
- `src/components/transit/WhereAreWeCard.test.tsx`: 20 tests, 2 failed, 3787 ms. The other 18 took 31–297 ms each.

## The two failures

1. `shows Polish controls and does not silently drop a rejected item`, line 220, failed after 1033 ms (the `findByText` default limit is 1000 ms).
   - Waited for: `Tej aktualizacji pozycji nie zapisano. Serwer jej nie przyjął. Odrzuć ją i zapisz pozycję ponownie.`
   - Page at the time: Polish card, `Aktualizacje pozycji czekające na wysłanie: 0`, `Nie zapisano jeszcze pozycji.`, all three `Jesteśmy w: …` buttons enabled, **no alert and no queued item**.
2. `undoes a saved tap through the action and restores the next checkpoint`, line 232, failed after 1048 ms.
   - Waited for: `Position updates waiting to send: 0`
   - Page at the time: English card, `Position updates waiting to send: 1`, and an alert with **`This position update was not saved. The server refused it. Discard it and save your position again.`** plus `Discard this position update`.

Test 2 has no rejection set up of its own. The rejected item in its page is the English version of the message test 1 was waiting for.

## Earlier CI history of this file

The same file passed in all 20 earlier logs available (18 history runs from ci-failure-1, plus the passing PR-head run and attempt 1): 986–1892 ms each, no failures. Attempt 2 is the first failure seen.

## Raw files (ignored by git: `*.log`)

- `raw/job-attempt2.log`: full job log from `gh run view --job 125204773633 --log`. Contains no cookies or tokens (unit step only, no browser run). `raw/job-attempt2.stderr.log` is empty.
- `raw/job-attempt2-plain.log`: the same log without colour codes. Signal lines: 275–297 (file summary), 536–600 (failure 1 page), 1337 and 2053 (stack lines 220:16 and 232:16), 1347–1460 (failure 2 page), 607–613 (totals).
