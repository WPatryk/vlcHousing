# Checkpoint 4

Controlled-latency green passed all original assertions, all six 3s document delays confirmed. Exact time in proof/green-summary.txt. Old budget red: timedOut at page.goto, 33,914ms including cleanup; all earlier completed checks passed. The scratch harness is the full real spec with only import relocation, bounded delays and the candidate two lines. No product bug reproduced.

Next run normal entire 11-case transit_execution.spec.ts with original config, service worker enabled and no injected delays. Then restore saved incoming PNG/JSON bytes and run final tsc, changed-file lint and pnpm verify once.
