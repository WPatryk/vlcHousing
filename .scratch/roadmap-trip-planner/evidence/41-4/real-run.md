# Real-run proof — #41.4, 2026-10-25

Worktree: `C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-03b2182c`, branch `feat/41-4-route-costs-and-cards`, dev port 3001. Local `data/properties.db` only. The worktree environment contains only the four approved authentication/calendar keys; no values are logged. Every database/dev/gate command first checks that the remote database URL is absent from both the shell and environment file.

Commands: `pnpm -v` → 9.15.5 through the temporary PATH shim; `pnpm install --frozen-lockfile`; `pnpm db:push`; `pnpm db:seed`; `pnpm verify`; `pnpm test:e2e`; `pnpm dev -p 3001`. The normal E2E workflow starts its own isolated server on port 3000 with `.e2e/properties.db`; no main checkout or main database is used.

D3: comparison cards and settings remain unmounted. Their success/rejection paths run through Testing Library + Vitest, not a temporary product route or persistence substitute. Real `saveTripSettingsAction` integration tests use signed partner sessions and isolated local SQLite. They reject one pin and a negative hotel rate with field errors; a second SQLite connection reloads the saved hotel/equipment fields. Vehicle fields reload through the profile action. `remote_migration.test.ts` simulates remote mode with a local temporary SQLite file, adds the column twice and preserves existing route/equipment/saved rate without rewriting household data.

Browser suite first run: 50 passed, new receipt test timed out because it sought “Variance” rather than the actual “Overview” button. Corrected locator and awaited server receipt save before reload. The final complete suite is recorded in `e2e.txt`.

## Live browser observations

T3 preview opened and navigated to the worktree login page. Both inspection attempts returned exactly: `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` The recorded fallback is `pnpm exec tsx .scratch/roadmap-trip-planner/evidence/41-4/real-run.ts`, using Playwright against the real port-3001 server and its local SQLite.

- 1440×900 EN and PL; 390×844 EN and PL: header and navigation show 2,767 km for saved R1. The mounted expense budget is €862.46, explicitly labelled as including the €92 French estimate.
- Each of the four scenarios rejects a blank receipt without adding a row, then saves a €100 toll receipt. Remaining budget becomes €762.46 and stays at €762.46 after a real reload. Test receipts are deleted afterward.
- Mobile drawer displays the active distance in both languages. All touched controls are at least 44×44 CSS pixels: language toggles, mobile drawer and road-trip navigation, receipt fields, toll/overview tabs, receipt save/delete. Exact measurements are in `live-observations.json`.
- Saved-route reader proof: the script uses `computeSavedTrip` to write R3 to the same local database, reloads, and observes `Aktywna trasa: 2,862 km` and `€926.25`. Original R1 settings are restored in `finally`. This checks persisted readers; mounted route-picking E2E remains moved to #41.6.
- **0 console errors, 0 page errors**, captured throughout all five live scenarios. No old 2,650 km or €662.33 text on mounted surfaces.
- Screenshots: `1440-en-header.png`, `1440-en-receipt.png`, `1440-pl-header.png`, `1440-pl-receipt.png`; `390-en-header.png`, `390-en-nav.png`, `390-en-receipt.png`, `390-pl-header.png`, `390-pl-nav.png`, `390-pl-receipt.png`; saved R3 in `390-pl-r3.png`.

Final automated results: `pnpm verify` passed (917 tests, 68 files, lint + production build); `pnpm test:e2e` passed **51/51**, including the isolated €100 receipt/reload case and mobile offline journey. Existing lint warnings in PropertyIngestionModal and ValenciaNeighborhoodMap remain warnings; there are no failing gates. The initial dependency install reported an optional better-sqlite3 build failure under Node 24 (Visual Studio tooling absent); installation completed, LibSQL-backed tests and both full gates passed.

The live script reads the worktree session secret privately to sign a session cookie; no key, PIN, cookie or environment value is logged or committed. It never opens a remote database.

## Integration browser decision (2026-10-25)

The merge introduces no mounted UI change: `WhereAreWeCard`, `RouteComparisonCards` and `TripSettingsPanel` are all still unmounted. The only #41.4 adaptation is its component-test environment (happy-dom to jsdom 29.1.1). Under the coordinator's instruction to resmoke only if integration changes behavior, the earlier desktop/mobile EN/PL screenshots and manual observations remain historical proof; no new manual browser run is claimed. New Node 20 automated results are in `integration-verify.txt`, `integration-targeted.txt` and `integration-e2e.txt`.

Post-merge automated result: **940 unit tests in 71 files; 51 E2E tests; lint/build/tsc passed on Node 20.20.2 and pnpm 9.15.5**. See `integration.md` for conflicts and scope; old manual screenshots were not regenerated because the merge changes no mounted UI behavior.
