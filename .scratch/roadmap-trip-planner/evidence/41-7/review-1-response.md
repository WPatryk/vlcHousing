# Review round 1 response (#41.7)

## [BLOCKER] daylight.test.ts absent-event test
Fixed. The `it.each` called `getDaylight(date, 0)` (two args), so `lng` was `undefined` and the longitude `RangeError` masked the latitude check; `tsc --noEmit` reported TS2554. Now calls `getDaylight(date, lat, 0)` and asserts `/solar event does not occur/`.
- The 60°N case was wrong (solar-midnight altitude about -6.56°, so all events occur). Replaced by 65°N (midnight altitude about -1.56°: no civil dusk).
- Added a positive boundary test: 60°N on 2026-06-21 returns sunrise, sunset and civilDusk in order.
- `tsc --noEmit`: exit 0, empty output (`tsc-noEmit.txt`).

## Why it slipped through
`pnpm verify` = lint + vitest + `next build`. Vitest (esbuild) strips types without checking, and `next build` type-checks only files reachable from the app, not `*.test.ts`. So test files are never type-checked by `pnpm verify`; the test passed at runtime only because of the longitude error. `tsc --noEmit` is now run explicitly.

## [MINOR] AC3
Ticked after `pnpm verify` (71 files, 972 tests, exit 0) and `tsc --noEmit` (exit 0) passed.

## Engine gaps
(a) block-start sampling, (b) no minutes-after-sunset field, (c) `forbid` not rescheduling: deferred to #41.6 Gate 1 per coordinator ruling; stated in the ticket and in `docs/research/daylight-model-2026.md`. Engine unchanged.
