# #41.7 real-run proof (pure logic + live-app regression smoke)

Worktree `feat/41-7-daylight-model`; no UI changed by this ticket, so the live smoke proves nothing regressed.

## 1. Module probe on real catalog coordinates
`npx tsx evidence/41-7/module-probe.ts` → `module-probe.txt` (re-run in the continuation session; output byte-identical to the saved file).
- Route R1 via PL_S8_A4, departure 2026-11-03 07:00+01:00, target arrival 2026-11-06 15:00+01:00, real `getDaylight` as provider, darkness `warn`/`forbid`/`ignore`.
- Result: derived 4 days; `warn` feasible with `AFTER_DARK` on days 2–4 at km 647.2 / 1409.1 / 2151 (all are predawn starts at 07:00 before local sunrise at the engine-sampled start node, not late sunsets). Day 1 has none. `forbid` returns the same schedule marked infeasible (engine does not shift departure/days); `ignore` never calls the provider.
- Per-block sunrise/sunset at the sampled nodes (e.g. Warszawa 2026-11-03 sunset 15:03Z = 16:03 CET, matching the published 16:03).
- Invalid dates (`2026-02-29`, `tomorrow`) throw `RangeError`.

## 2. Live-app smoke (`pnpm dev -p 3003`, own local SQLite, TURSO unset, pnpm 9.15.5)
Playwright fallback script `live-smoke.mjs` → `live-smoke.txt`. Signed partner cookie, 3 pages (`/`, `?tab=road-trip`, `?tab=warsaw-handover`) × 1440×900 and 390×844 × EN and PL = 12 loads.
- All 12: HTTP 200, **0 console errors, 0 page errors** (`TOTAL_ERRORS 0`).
- PL/EN switching verified by `pl-check.mjs` (`pl-check.txt`): Warsaw handover shows the Polish heading in PL and the English one in EN (`<html lang>` stays `en` – pre-existing, untouched).
- Screenshot: `smoke-road-trip-1440-en.png`.
- No controls were added or touched, so the ≥44 px check is not applicable.

## 3. Gates (re-run this session)
- `pnpm verify`: 71 test files, 972 tests passed, lint + build ok (`verify.txt`, exit 0); `tsc --noEmit` exit 0 (`tsc-noEmit.txt`).
- `pnpm test:e2e`: 50 passed (`e2e.txt`, exit 0).
