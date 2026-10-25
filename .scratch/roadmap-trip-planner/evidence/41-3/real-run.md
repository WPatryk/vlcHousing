# #41.3 real-run evidence (2026-10-25)

Environment: worktree `D:\workspace\vlcHousing\worktrees\41-3-trip-plan-persistence`, branch `feat/41-3-trip-plan-persistence`, local SQLite `data/properties.db` only. `TURSO_DATABASE_URL` asserted unset in the shell before every dev/E2E/verify run; `.env.local` holds only APP_PIN_PATRYK, APP_PIN_MARLENA, SESSION_SECRET, CALENDAR_TOKEN (no TURSO_*/VERCEL_OIDC_TOKEN). pnpm 9.15.5. No secrets are recorded here.

## Commands
- `pnpm exec tsc --noEmit` → clean.
- `pnpm dev -p 3002` (`pnpm dev -- -p 3002` forwards `-p` as a directory and fails) → `dev-rerun.txt`.
- `npx tsx .scratch/roadmap-trip-planner/evidence/41-3/real-run.mts` (Playwright/Chromium; signed session cookies for each partner built at run time from the local `.env.local` secret).
- `pnpm verify` → `verify.txt`: lint (warnings only, pre-existing), **898/898 unit tests in 65 files** (baseline 885), production build compiled.
- `pnpm test:e2e` (isolated `.e2e/properties.db`, recreated and seeded) → `e2e.txt`: **50 passed** (baseline 49 + new `e2e/trip_persistence.spec.ts`), exit 0.

## Live scenarios (output in `live-results.json`)
1. Desktop 1440×900, EN, Patryk: Settings → arrival date `0001-01-01` → server rejects it, inline field error shown, saved anchors unchanged.
2. Patryk saves arrival `2026-11-07` → success toast; page reload; reopening Settings shows `2026-11-07` (persisted in SQLite).
3. Marlena (new signed session), PL, desktop: Settings shows Patryk's `2026-11-07` (cross-partner read).
4. Marlena, PL, mobile 390×844: `0001-01-01` rejected with the inline error; then restored to `2026-11-06` and saved.
5. Road-trip tab with a fresh DB: shows "No overnight stays booked…" and no "Check-in QR Pass" or fake booking passes.
6. Touch sizes: arrival date input 44 px high at 1440 wide and at 390 wide; Save button 52 px.
7. Console/page errors: **0** across the whole run. The earlier `live-errors.json` hydration warning listed only an injected `style="caret-color: transparent"` on a date input (tooling attribute, not app markup) and did not reproduce.

## Screenshots
`desktop-initial.png`, `desktop-en-saved.png`, `desktop-pl.png`, `mobile-pl.png`, `mobile-pl-rejected.png`, `mobile-en.png`.

## Limits (honest scope)
There is no planner / limits / stay-editing UI yet (#41.4 / #41.6). Persistence of limits, equipment, stays, locks and check-ins across partner sessions is proven by the real-SQLite action tests in `src/db/trip_persistence.test.ts`, not by a browser form. The only browser-visible trip control is the existing Settings/Setup arrival date, now backed by `trip_plan`.

## Round 3 (additive auto-migrate, 2026-10-25)
- Change: `initializeDatabase()` runs the additive steps (`createAllTables`, missing columns, default `trip_plan` row via ON CONFLICT DO NOTHING) on every environment; `purgeLegacyTransitFixtures`, `migrateTripMilestonesIfNeeded` and the `move_date` mirror update run only when `shouldRunDestructiveMigrations()` (= not `isRemoteDatabase()`). Base `relocation_profile` DDL now includes the 5 roof-box columns.
- Remote-mode tests (`src/db/remote_migration.test.ts`): isolated temp SQLite file; "remote" simulated by setting `TURSO_DATABASE_URL=file:<tmp>/remote-sim.db` inside the test process only (client is pinned to a temp `E2E_DATABASE_PATH`); no network URL. Old production shape = fresh DDL, then trip tables and 5 columns dropped, profile `move_date` 2026-11-15, fake receipt + stint, 4 sample milestones. After two `initializeDatabase()` runs: tables/columns exist, exactly 1 default plan row, `move_date` still 2026-11-15, fake rows and sample milestones intact, `getSavedTrip` / profile `findFirst` / backup selects succeed. Local mode: purge, milestone replacement and mirror sync still happen. `createAllTables()` alone yields the 5 columns.
- Gates: `tsc --noEmit` clean; `pnpm verify` exit 0 with **903 tests / 66 files** (was 898 / 65); `pnpm test:e2e` **50 passed**.
- Live re-check (port 3002, local SQLite, `live-round3.mts`): `/` 200 desktop and mobile. The first run after a cold dev start logged one `Invalid or unexpected token` console error (dev compile transient); two reruns: 0 errors.
