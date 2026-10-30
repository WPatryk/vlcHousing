# #64 delivery candidate

Base source: `15483cf5695236e48de2fbb376a31030f8337a02`. Implementation family: OpenAI only, codex / gpt-6.1-sol, medium/default. Candidate SHA and independent review task/verdict will be recorded in `delivery.log` / `review-round-1.log` after the candidate is committed and pushed, then copied into the batch ledger after integration.

## Proven behavior

- Reused and hash-verified saved OSRM/Valhalla responses; both use OSM. Raw connection comparison saves 42.082 km / 31.273767 minutes. Actual catalog replacement saves 40.8 km / 28 typical minutes, with no Google scaling or unrelated R1B/Dijon/Italy change.
- All four corridors × both entry legs agree across composition, active day plan, cost calculation, map projection and newly built saved documents. A2 nodes/segments are unchanged. Default R1/S8 retained; new plans choose A72.
- Actual temporary SQLite tests cover both partners, an empty trip's deliberate connection change, stale connection writes, old town/GPS/odometer records, held and locked Hermsdorf stays, hotel details, missing preconditions and additive migration from tables without the new columns. No household data read or changed.
- Existing plans/check-ins default conservatively to Hermsdorf. Check-ins or held/booked stays block a connection change. Durable queues capture their original connection; old unversioned entries remain legacy, never silently reinterpreted. Local queues block settings changes; an older queue on another device after an explicit empty-trip change is rejected/retained because the server cannot inspect another browser's offline storage.
- Existing #62/#63 timing, progress, entry-leg/corridor guards and restoration remain covered. Historical golden timing fixtures explicitly use their original path rather than weakening their assertions to fit a new ranking. New path-specific consumers are tested separately.

## Commands, environment and outcomes

Windows PowerShell, isolated bound worktree only; Node 24.21.0, pnpm 9.15.5 including nested commands via the batch-local shim. Every seed/build/dev/verify/E2E invocation ran after assert-local.ps1 checked absent TURSO process/config names without reading values. No .env.prod read, remote DB access, main checkout changes, billable runs, manual deployment or destructive reset/clean.

- `corepack pnpm@9.15.5 exec tsc --noEmit`: exit 0, `typecheck-final.txt`; repeated sequentially after E2E-generated types in `typecheck-after-e2e.txt`.
- `corepack pnpm@9.15.5 verify`: exit 0, `verify-candidate.txt`; lint, **1191 unit tests in 98 files**, production build. Only the unchanged PropertyIngestionModal image warning and ValenciaNeighborhoodMap hook-dependency warning remain.
- `corepack pnpm@9.15.5 test:e2e` with `E2E_PORT=3164` and `A72_BROWSER_EVIDENCE=1`: exit 0, **71 passed in 4.9 minutes**, `e2e-candidate.txt`. Isolated seeded `.e2e/properties.db`; port bind-reserved before start, server owned by E2E global setup/teardown.
- First full E2E had 70 passed plus a new test's exact-label locator timeout; context retained in `e2e-first-failure.md`. Changed the test to use the existing accessible combobox role, focused journey passed (`e2e-focused.txt`), then the entire suite passed. No product expectation weakened.
- `git diff --check`: clean. Package/lock files unchanged. Research checkout remains clean at its original SHA.

## Actual browser proof

T3 preview_open/navigate succeeded on the live local login page. Both current snapshots failed with `Preview automation snapshot timed out after 15000ms.` Details in `browser-tools.md`; the documented fallback was used.

Standalone Playwright Chromium drives the actual saved A72 journey through settings save, reload, confirmed town check-in, partner visibility and blocked connection change after progress. It checks 1440×900 and 390×844, English and Polish, then reopens both pocket card and emergency dossier and verifies the A72 note. Sixteen screenshots and `browser/observations.json` retain the results. The touched connection control measured **434×44 px** desktop and **324×44 px** mobile in both languages; recorded console/page errors: **[]**. Desktop/mobile screenshots were visually inspected, including mobile settings and reopened dossier. Existing full-suite cases also retain the original route's documents, offline queue, daylight and booking journeys.

No Chrome DevTools, Safari, Firefox, physical-phone or production acceptance is claimed. Server logs retain navigation-aborted requests; the changed browser journey's console/page errors remained empty.

## Complexity

Measured with ESLint's complexity rule against the actual base source and candidate; full per-function data in `complexity.json`.

| Function | Before | After |
| --- | ---: | ---: |
| composeRoute | 6 | 10 |
| route node builder | 8 | 9 |
| route segment builder | 8 | 9 |
| assertRouteWrite | 8 | 9 |
| settings async submit callback | 9 | 9 |
| queue replay | 5 | 6 |

New/touched functions stay at most 10; existing higher functions in the command center and unrelated actions are unchanged. No new library or speculative planning control was added.

## Remaining delivery gate

Commit and push this verified candidate; verify remote SHA; obtain a fresh strictly read-only cross-family exact-SHA CLEAR; only then open/link the PR, inspect comments and watch it. Merge only on matching reviewed head and green required checks, then close only #64. #65/#66 remain unstarted until #64 is integrated. No batch-completion claim yet.
