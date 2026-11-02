# Checkpoint 2

Branch/base confirmed; no existing test repair and no running server/test worker. Keep-awake 49452 untouched. No TURSO_* variable names present at preflight. Wrapper pins pnpm 9.15.5.

Latest retry-1 trace: sign-in 5.72s; road-trip document loads 4.70s, 4.67s, 5.03s; Apply starts 28.55s; Mulhouse assertion finishes 31.53s; tentative/map/notification assertions pass through 32.22s; fourth navigation starts 32.23s; browser closes at 36.35s. The test deadline was 30s. No completed assertion failed before the deadline. Retry-2 log reports the same overall deadline while waiting for Mulhouse; no retry-2 trace was recorded, so its exact request completion is unproved.

Hypotheses: H1 accumulated navigation/hydration consumes the test budget; predicts bounded delays reproduce overall timeout and a measured journey budget passes unchanged assertions. H2 failed save; predicts Mulhouse never appears with adequate time. H3 app crash; predicts page/console errors independent of total duration.

Saved incoming PNG/JSON bytes and hashes (including #84 captures) in private ignored test-results/incoming-history.zip before browser work; earlier archives remain untouched. Scratch harness copies the full actual spec, changes imports and adds only bounded 3s delays to its six road-trip document navigations. No app mocking, assertion changes, retries or expectation timeout changes. Next: old-budget red run before editing candidate.
