# #41.5 real-run evidence — 2026-10-25

Implementation was resumed in the existing clean worktree at `e8ae6d9`. No earlier Claude code or WIP was observed. Only OpenAI/Codex contributed implementation in this checkout. The final commit's Claude co-author trailer is retained solely because the supplied worker contract explicitly requires that exact trailer; it is not evidence of a Claude implementation contribution.

## Technical reference: isolation and commands

- Worktree: `C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-45522f71`.
- Branch renamed in place from `t3/live-position-checkins` to `feat/41-5-live-position`; no checkout was created or discarded.
- Initial `git status --short` was empty; `git rev-parse --show-toplevel` matched the pinned worktree.
- `.env.local` contains only the four authorized private settings copied from the main checkout. No values were printed. No `.env.prod`, remote DB or production operation was used.
- `local-env.ps1` asserts the exact worktree, an unset shell `TURSO_DATABASE_URL`, and no `TURSO_*` entry in `.env.local`. It prepends a local command shim; `pnpm-version.txt` proves **9.15.5** through the same PATH used by nested verify commands. Guards ran before DB setup, probes, dev, verify and E2E.
- `corepack pnpm@9.15.5 install --frozen-lockfile`; then `corepack pnpm@9.15.5 add -Dw @testing-library/react jsdom` for actual DOM component tests. The optional better-sqlite3 build could not find Visual Studio; install exited 0 and LibSQL/Drizzle probes passed. No system package was installed.
- `pnpm db:push`, `pnpm db:seed`: local `data/properties.db` only, successful logs in `db-push.txt` and `db-seed.txt`. An initial push needed the missing local `data/` directory; it was created before the successful rerun.
- `pnpm exec vitest run --config .scratch/roadmap-trip-planner/evidence/41-5/probe.config.ts --reporter=verbose`: **2 tests passed**, local action/catalog results in `local-probes.txt` and `catalog-probes.json`. This separate config deliberately targets the worktree database rather than the normal temporary test DBs. The action probe removes only its own inserted IDs and confirms prior rows remain unchanged.
- `pnpm dev -p 3002`: isolated app, stopped before production build and E2E. `dev.txt` records startup and requests.
- `pnpm exec tsx .scratch/roadmap-trip-planner/evidence/41-5/live-smoke.mts`: eight screenshots and `live-smoke-results.json`; private local session configuration stays in memory.
- `pnpm verify`: **exit 0**, lint passed with existing image/dependency warnings, **926 tests in 69 files passed**, production build passed. Full output: `verify.txt`.
- `pnpm test:e2e`: **50 passed in 2.0 minutes, exit 0**; full output in `e2e.txt`. The repository's E2E setup recreates/seeds its isolated `.e2e/properties.db`, never the worktree database or Turso.

## Observed scenarios

1. Görlitz A4 `[51.1997, 14.9591]`: **547.4 km**, 0 km off route, correct border node; meets ±5 km tolerance against researched catalog distance.
2. Dresden A4 `[51.0772, 13.6836]`: **647.2 km**, continuous from either side of the boundary in unit tests.
3. Paris centre `[48.8566, 2.3522]`: **300.97 km off route**, `off_route`; never offered as a GPS save candidate.
4. Mulhouse `[47.7650, 7.3301]`: **1409.1 km**, 0 km off route.
5. Valencia `[39.4692, -0.3763]`: **2766.8 km**, 0 km off route. Floating-point tails are retained in probe output; UI displays rounded kilometres.
6. Real SQLite actions: record tap at Dresden, record odometer at 700 km, reject 5000 km beyond the route, reject Dresden/10 km mismatch, read as Marlena after Patryk's writes, select the odometer via `currentPosition`, undo it and select the Dresden tap again. All assertions passed through existing actions.
7. Existing mounted overview and road-trip pages: **1440×900 EN, 390×844 EN, 1440×900 PL, 390×844 PL**. Each scenario has **0 console errors and 0 uncaught page errors**. Screenshots: `{width}-{language}-overview.png` and `{width}-{language}-roadtrip.png`. Mobile layout is exercised after selecting the workspace with desktop navigation; the existing full E2E suite separately covers the mobile drawer.
8. Testing Library component tests cover unavailable/denied GPS with no console errors, explicit GPS confirmation, off-route refusal, next-three checkpoints, offline queue survival across remount, reconnect replay, departure/current odometer, pending and saved undo, Polish controls, surfaced validation errors, lost-response reconciliation and unavailable storage.

## Replay and duplicate-submission decision

The localStorage outbox (`vlc-checkins-v1`) stores the original timestamp and exact input plus the active route/entry key. Enqueue writes storage before any action call. Queue entries are removed only after a successful `recordCheckinAction` response or an identical saved payload found through `getTripStateAction`. Nullable DB fields are normalized for comparison. A thrown transport failure keeps the entry; a structured action failure is retained with an error and skipped on automatic replay. Route mismatches are surfaced rather than silently applied. Users can discard rejected entries and record a corrected check-in.

Before a network attempt, the entry is marked `hasAttempted`. Undo is disabled for an ambiguous attempted pending tap until sync resolves whether it reached the server. A never-attempted offline tap can be removed locally; a confirmed tap uses `undoCheckinAction`. The locked discard path checks the latest storage state too.

Web Locks serialize queue writes/replay among tabs where available. A mounted-instance guard also prevents overlapping replay. Browsers without Web Locks retain the per-instance guard; concurrent tabs there can still race. There is no server idempotency key: if a lost request is still committing when the next state read happens, or another device submits the same payload concurrently, duplicates remain possible. Shared-device route changes between a state read and insert also cannot be made atomic by the client. This is reconciliation-based delivery, not exactly-once delivery. No action/schema change was needed for the approved contract. Database-enforced idempotency/route-version validation would be separate coordinator work if strict concurrency guarantees are required.

Replay requires an open mounted card: initial mount, browser `online`, storage events or manual sync. There is no service-worker Background Sync, arbitrary mutation queue, third-party location sharing, `watchPosition`, POST cache, or new polling timer. Existing service-worker caching and offline-status events are reused without changing the worker or banner.

## Test-first and complexity evidence

- First checkpoint `efeb2cb` saved the failing position test. Its first invocation preceded finished dependency installation (`vitest` unavailable); `red-position.txt` was then replaced with the actual missing-position-module failure before implementation. `red-queue.txt` and `red-card.txt` show the next missing-module failures; each seam then passed before the next slice.
- Green checkpoint `5dd6a8f` saved the passing position/queue/card implementation; later failure-path additions are covered by the final full gate.
- `green-tests.txt`: **29 tests in 4 files**, including existing translation parity; **23 new tests** across 3 files.
- ESLint complexity limit 10 passes for all new production modules. `complexity-values.json` records every function/callback: file maxima **position 9**, **queue 5**, **hook 5**, **card 8**. The card's initial maximum was 13; moving its position readout into a focused component reduced it to 8. No legacy production function was touched, so no legacy baseline increased.
- The initial verify found `react/no-children-prop` in the new component test. The test now uses React.createElement's child argument; `verify-initial.txt` preserves the failure and `verify.txt` preserves the passing rerun.

## Browser tooling observations

T3 preview opened the local login page, but two snapshot attempts returned exactly `Preview automation snapshot timed out after 15000ms.` The permitted Playwright fallback was used. The first screenshot run injected Playwright's default `caret-color: transparent` while React hydrated, yielding a hydration warning. `live-smoke-initial.txt` preserves it. Screenshots now use `caret: "initial"`; all four final scenarios have zero errors. An intermediate smoke locator assumed Polish cookie initialization; the final script clicks the actual language control and checks the pinned translation text.

## Acceptance and handoff

Pure snap/odometer/tie-break/checkpoint logic, offline replay and failures, card interactions, bilingual parity and real catalog/SQLite proof are delivered. The card stays unmounted. Both tap→reload→other-partner and mobile offline-check-in E2E acceptance criteria move to **#41.6 (D3)** and are not claimed here. `RoadTripWorkspace`, `getDefaultCheckpoints`, actions, schema, DB startup, pet data and shared root docs were not changed.

Coordinator root-doc proposals and the complete docs inventory are in `docs-impact.md`. The dispatch preceded the merge of CI-pending Step 0 docs PR #44; that sequencing deviation is coordinator-owned. There are no unresolved implementation blockers; the concurrency limitations above are explicit handoff considerations.

## CI compatibility follow-up — 2026-10-25

PR #45 CI run 40200459889 failed before the 10 component tests could start. Earlier local green evidence above did not establish Node 20 compatibility and is superseded for runtime compatibility by the `ci-node20-*` logs.

### Diagnosis and smallest fix

- Started from clean `525851f1ed9ba6e57e838fd0ba25403dd7262398` in the existing worktree and branch. All four ticket commits remain intact. No checkout, branch, production code, workflow runtime, DB setting or test assertion was removed.
- The host default was Node 24. Downloaded the pinned `node@20.20.2` runtime through pnpm's package runner, then prepended its executable directory to PATH after sourcing `local-env.ps1`. The same guarded PATH selects Node **20.20.2** and pnpm **9.15.5**, including nested verify and Playwright processes. Platform is **Windows x64**, not Ubuntu; no claim of a local Linux reproduction is made. See `ci-node20-runtime.txt`.
- BEFORE changing dependencies, ran `pnpm exec vitest run src/components/transit/WhereAreWeCard.test.ts --reporter=verbose`: exit **1**, zero tests executed, failed forks-worker startup with `TypeError: Cannot read properties of undefined (reading 'bind')` at `undici/lib/interceptor/decompress.js:78:30`. Exact output: `ci-node20-red.txt`.
- Installed jsdom **30.1.3** declared Node `^22.22.2 || ^24.15.0 || >=26.0.0` and undici `^8.12.1`; the lock resolved undici **8.12.3** (Node `>=22.19.0`). Its decompressor initializes `createZstdDecompress.bind(...)` at module load. Node 20.20.2 returns `undefined` for that API, explaining the exact failure independently of the OS.
- Changed the direct test dependency to **jsdom ^29.1.1**, the latest published 29 release. Its declared Node support is `^20.19.0 || ^22.13.0 || >=24.0.0`; it depends on undici `^7.25.0`, resolving to **7.30.1** (Node `>=20.18.1`). Upstream compatibility: https://github.com/jsdom/jsdom/releases/tag/30.0.0 and https://github.com/nodejs/undici#long-term-support (undici 7 support through 2028-04-30). This retains the standard jsdom environment; overriding undici 8 with an incompatible major or polyfilling a missing compression API would conceal the unsupported dependency tree.
- `pnpm add -Dw jsdom@^29.1.1` updated only that dependency subtree and Vitest's jsdom peer reference. Frozen install then passed with no resolution changes (`ci-node20-frozen-install.txt`). An initial add without `-w` was rejected by pnpm's root guard before mutation, then corrected.
- The first compatible-environment run executed all 10 tests but exposed a saved-undo test race (9 passed, 1 failed): it could click the enabled undo for a never-attempted pending tap before replay began. The test now waits for the save call and zero queued items, then tests saved undo. No production behavior changed and all existing assertions remain.
- Explicit `tsc --noEmit` additionally found the existing Polish provider `createElement` call failed its required-children type contract (`ci-node20-typecheck-red.txt`). Converted that wrapper to JSX, renamed the component test to `.test.tsx`, and extended Vitest's existing include globs to discover TSX tests. No type suppression or lint exemption was added.

### Validation scope

The focused 10 component tests pass on Node 20 after both test corrections (`ci-node20-card-green.txt`). Full verify, explicit typecheck, audit and the existing isolated 50-test E2E suite are rerun on this runtime; exact final outcomes follow below. Shell/worktree remote-DB guards passed before each guarded command; no remote DB or production environment file was used. The E2E runner uses its existing isolated `.e2e/properties.db` and configured test server; the manual smoke port 3002 is unchanged. No new live-browser smoke, catalog probe or worktree-DB probe is needed because production modules and data are untouched. The previous D3 evidence and both E2E deferrals to #41.6 remain valid. Only OpenAI/Codex contributed this follow-up.

Final follow-up outcomes (Node **20.20.2**, pnpm **9.15.5**, Windows x64): frozen-lock install **exit 0**; focused component suite **10/10 in 1 file, exit 0**; explicit `pnpm exec tsc --noEmit` **exit 0**; existing isolated E2E suite **50 passed in 2.1 minutes, exit 0**; `pnpm audit --audit-level=high` **exit 0** with **3 moderate** findings and no high/critical findings. Full verify was rerun after the TSX/config correction: **exit 0**, lint passed, **926 tests in 69 files passed**, and production build passed; complete output is in `ci-node20-verify.txt`. Lint retains the two existing image/hook warnings. No new CI run was triggered manually, watched or polled; the normal push may trigger the existing PR workflow. Parent owns fresh review and CI follow-up.
