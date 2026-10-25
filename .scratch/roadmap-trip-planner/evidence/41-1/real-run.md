# #41.1 real-run evidence — 2026-10-25

Current validation: [authorized toast fix and fresh checks](integration.md#authorized-toast-fix-and-current-validation), starting from 379a44d after origin/master 49c469e was merged. The user approved reusing one module-level empty toast server snapshot. Focused tests (44), full verify (696 unit tests plus lint/build), typecheck, complexity limit 10 and fresh full E2E (49) pass. Real local app login and Mission Control/Settings/Road Trip pass in EN/PL at 1440×900 and 390×844, with **zero console.error messages, zero page errors and zero console warnings**, without exclusions. Results and screenshots: `toast-browser/`; regression red and green: `toast-tdd-red.txt`, `toast-focused-green.txt`.

Fresh independent Gemini review of the final commit remains the coordinator's responsibility. No overall review approval is claimed.

## Historical implementation validation before the authorized toast fix

All evidence below, including the original failing console gate, is retained as historical. Its statements that the toast store was untouched and the console gate unresolved describe the earlier run, not current validation.

Branch: `feat/41-1-route-catalog`. Base: `e27ead6`. Worktree: `D:/workspace/vlcHousing/worktrees/41-1-route-catalog`.

**Status:** catalog implementation and automated checks pass; the additional **zero-console-error real-run gate is blocked** by a pre-existing toast-store warning reproduced on the unmodified base. This is not a claim that every requested gate is green. French research uncertainties are retained explicitly, not invented away.

## What changed

Four offline bodies compose with two Polish entry legs at Hermsdorfer Kreuz. Both entries continue through Nuremberg. The default is R1 + S8/A4, **2,766.8 road km**, displayed through the existing deterministic number formatter as **2,767 km**. Geometry is sampled from OSRM and cross-checked against Valhalla. Original research artifacts were recovered before further research; the original nominal S8 alignment was corrected because it used A2/A1.

The three legacy total constants are removed, with **no deprecated shims**. The requested UI, i18n, map-destination, dossier, search, calculator and E2E distance references now use the catalog. Intermediate checkpoint/hotel/map geometry data, seeded expenses and all pet features remain under their later-ticket owners.

The report records 141 PLN standard A2 / 137 PLN eligible videotolling, the free under-3.5-tonne S8/A4 entry, CHF 40 Swiss vignette validity, November Millau €11.30, fuel observations and prefecture findings. Unknown toll amounts use NaN with provenance and unverified confidence; consumers must reject non-finite complete price totals. See the [report](../../../../docs/research/route-alternatives-2026.md) for scope, exact sources and unresolved facts.

## Commands and database guard

Every shell command ran with the dedicated worktree as its working directory. Existing node_modules and a previously bootstrapped local database were present. The existing worktree environment file was checked to contain **only** the four allowed application keys; no secret values were printed. No production environment file was read. No remote database was used.

Before each database, dev-server or E2E command, these checks ran:

```powershell
if (Test-Path Env:TURSO_DATABASE_URL) { throw 'TURSO_DATABASE_URL set' }
if (Select-String .env.local -Pattern '^TURSO_DATABASE_URL\s*=' -Quiet) { throw 'Remote DB configuration' }
```

Actual bootstrap/dev commands:

```text
git -C D:/workspace/vlcHousing/worktrees/41-1-route-catalog branch --show-current
pnpm db:push
pnpm db:seed
pnpm dev -- -p 3001
```

Observed: correct branch; local schema push applied; seed found 14 milestones and skipped destructive replacement. The server used the worktree's own `data/properties.db`. E2E recreated its separate `.e2e/properties.db`, as the repository's existing harness requires.

The development server was stopped after browser checks. A later base-snapshot server on the same reserved port was also stopped. No worker server was intentionally left running.

## Browser transport and scenarios

T3 preview was attempted first: status, open, navigation, corrected freeform resize and two snapshots. Navigation reached `/login`, but both snapshots returned exactly:

```text
Preview snapshot failed: Preview automation snapshot timed out after 15000ms.
```

The user-authorized Playwright fallback then drove Chromium against **port 3001 and the real local database**. The script reads the local Patryk PIN privately from the worktree environment file and operates the actual keypad; it does not save the PIN or a login trace/video. Script: `tools/real_run.mjs`.

| Scenario | Viewport | Observed result | Evidence |
| --- | --- | --- | --- |
| Login as Patryk; desktop road-trip navigation badge | 1440×900 | 2,767 km visible | `desktop-mission-control.png` |
| Mission Control corridor summary | 1440×900 | 2,767 km visible in active workspace | `desktop-mission-control.png` |
| Open Settings, inspect corridor summary, close with close button | 1440×900 | 2,767 km visible | `desktop-settings.png` |
| Navigate to Road Trip; inspect progress HUD | 1440×900 | completed distance / 2,767 km visible | `desktop-road-trip.png` |
| Resize and inspect Road Trip HUD | 390×844 | 2,767 km visible | `mobile-road-trip.png` |
| Open mobile workspace drawer | 390×844 | Road Trip badge 2,767 km; measured button height **53 px** | `mobile-nav.png` |
| Switch EN → PL | 390×844 | same catalog total visible; both translation branches import the existing formatter's label | `browser-observations.json` |
| Old distance in navigation/HUD | both | no 2,650 / 2 650 label in checked navigation/HUD | script assertions |
| App console and page errors | both | **one console error-level React warning**, no separate page exception | `browser-observations.json` |

The seed's old expense name and the out-of-scope legacy final checkpoint are excluded from the distance-label assertion deliberately; their migration belongs to later tickets. Screenshots were visually inspected. No controls or touch-target CSS were changed.

### Console blocker and base proof

Exact warning:

```text
The result of getServerSnapshot should be cached to avoid an infinite loop
```

The source is the untouched `useSyncExternalStore` server snapshot callback in `src/lib/ui/toast_store.ts`, which returns a new empty array. An **unmodified `git archive e27ead6` application snapshot**, run on port 3001 with the same four-key local environment and a local database copy, reproduced this warning during login, Settings and Road Trip navigation. See `baseline-browser.json` and `tools/baseline_browser.mjs`. No unrelated production-store change was applied. The coordinator must resolve this real-run gate before treating delivery as fully clear.

The first base snapshot was placed under node_modules, which Next's compiler excluded; its browser attempt failed to load. A second snapshot under `.scratch/41-1-baseline` loaded normally and supplied the actual proof. One initial keypad attempt raced hydration; the warm-run base check succeeded. These failed setup attempts are not product verification results.

## Real-module rejection proof

```text
pnpm exec tsx .scratch/roadmap-trip-planner/evidence/41-1/tools/catalog_probe.ts
```

Observed on the actual module, without mocks:

- invalid route id → `RouteCatalogError`, code `UNKNOWN_ROUTE`;
- invalid entry leg → `RouteCatalogError`, code `UNKNOWN_ENTRY_LEG`.

The same probe captured all eight composed totals and explicit counts of unknown toll amounts. Full output: `catalog-probe.txt`.

## Tests, lint, build and complexity

```text
pnpm test src/lib/routes/route_catalog.test.ts
pnpm exec next lint --fix --file <each modified TS/TSX file>
pnpm verify
pnpm test:e2e
pnpm exec tsc --noEmit
```

- **TDD red:** the first catalog run failed to load the missing catalog module. A later data/provenance/price/overnight slice failed **19 of 30** tests before its implementation; saved in `catalog-red.txt`.
- **Catalog green:** **30/30** tests, including 4×2 continuity/geometry/distance checks, provenance, invalid selections, report price fixtures, honest unknown prices, seasonal alternatives, overnight spacing and legacy-constant grep.
- **Unit suite:** **695/695**, **60/60 files**, versus the prior worker's recorded base **665 tests / 59 files**.
- **Verify:** lint, tests and production build passed; full outputs in `verify.txt` and final `verify-final.txt`. Existing lint warnings remain in untouched property-ingestion image and neighborhood-map hook code.
- **Typecheck:** passes. Before repair, an archived base run reproduced **11 errors** in cargo/housing test fixtures (`baseline-typecheck.txt`). The two test files now reuse existing factories to supply schema defaults; removed nonexistent cargo `updatedAt` fields. No schema or production behavior was changed for this repair.
- **E2E first full run:** **48 passed / 1 failed** (housing bulk-selection test timed out while clicking the OCR tab after navigation). See `e2e.txt`.
- **Base focused E2E:** the same unchanged housing test passed **1/1** on e27ead6 (`baseline-e2e.txt`). Therefore the first failure is recorded as transient, **not proven as a reproducible base defect**.
- **E2E full rerun:** **49/49 passed in 2.0 minutes**, including all transit scenarios and the mobile/offline journey (`e2e-rerun.txt`). No test was weakened or skipped to get this result; only the two requested distance regexes changed.
- **Complexity:** ESLint complexity limit **10** passes on every new route-module function and test callback. Measured production functions: `node` **8**, `segment` **8**, `composeRoute` **6**, `kmFromStart` **5**, typed-error constructor **1**. Full measurement: `complexity-measured.txt`. Existing large UI functions only received literal/import replacements; no unrequested refactor was performed.
- **Translation parity:** both routeBadge entries were changed together; existing language tests and full build pass. Numeric grouping uses the pre-existing deterministic English formatter in both languages.

## Acceptance and remaining limits

The six ticket checkboxes are supported by the catalog tests and passing verify gate. Price assertions establish the exact scoped fixtures in the report, **not complete verified current French route totals**. The additional zero-console-error requirement remains **unmet** with base proof. No independent review has been claimed; the coordinator arranges Gemini because both Anthropic and OpenAI contributed.

Unverified/currently unknown facts include complete French through/gate pricing, the June ASF revision, exact A79/A71 billing, A9 border-zone interpretation, some local 2026–27 zone amendments and additional R2 departments, exact loaded clearance, engine fuel type and real hotel/security availability. Historical sparse S8 fixture alignment also used A2/A1; corrected segments were independently queried in both routing engines and the mismatch is disclosed in the report.

Shared-document changes, glossary text, decision-log corrections and compatibility notes are in [docs-impact.md](docs-impact.md). No deprecated shim remains. No PR was opened; no merge or force-push was performed.

## Workspace housekeeping

Automatic command policy rejected recursive cleanup of the temporary, verified-inside-worktree base snapshot with “blocked by policy.” It remains untracked at `.scratch/41-1-baseline`, outside the branch commit. The ignored node_modules baseline snapshot and local environment/database files also remain outside the commit. This housekeeping rejection does not affect the recorded test results.
