# Checkpoint 2: local reproduction of the CI unit failure

Written 2026-11-02 by the test diagnosis helper (work Claude account, Opus 5.5). Isolated worktree only, at `60cb211` (same tree as the merge `f8c8161`). Local Node 24.21.0, pnpm 9.15.5, Vitest 4.1.12, React 19.2.8, Testing Library React 16.3.3, jsdom 29.1.1. No `TURSO_*` variable names present before any run. No household database or secrets used. No repository source, test or config file changed.

## Results

| Loop | Test file | Runs | Result |
| --- | --- | --- | --- |
| Normal, one at a time | unmodified | 1 + 20 | 21 of 21 pass |
| Normal, 32 at once on 16 cores (tests about 4 times slower) | unmodified | 32 | 32 of 32 pass |
| Timing probe: React's draw step 5 ms late | unmodified | 10 | 10 of 10 fail: the same 2 tests, same lines `220:16` and `232:16`, about 1 s each, page dumps match CI |
| Probe, only the Polish test (`-t "silently drop"`) | unmodified | 1 | fails |
| Probe, only the undo test (`-t "undoes a saved tap"`) | unmodified | 1 | passes |
| Probe, proposed one-line wait (throwaway copy) | changed copy only | 10 | 10 of 10 pass, 20 of 20 tests |
| Normal, proposed one-line wait (throwaway copy) | changed copy only | 5 | 5 of 5 pass, 20 of 20 tests |
| Node 20.12.2 (only local Node 20) | unmodified | 1 | could not start: Vitest 4 needs a newer Node 20 (`ERR_REQUIRE_ESM`); CI uses 20.20.2 |

The timing probe (`tools/slow-immediate.setup.ts.txt`) replaces `setImmediate` with a 5 ms `setTimeout`. React's scheduler uses `setImmediate` to apply state updates that happen outside `act()`; Testing Library's `findBy*` and `waitFor` use `setTimeout`, `setInterval` and `MutationObserver`, so the probe only delays React's update. It was loaded through a throwaway config that reuses the real `vitest.config.ts`. Probe files are kept as `.txt` so the repository typecheck does not pick them up. The throwaway test copy was deleted; its change is in `tools/repair-proposal.diff.txt`.

Raw logs: `raw/*.log` (ignored by git).
