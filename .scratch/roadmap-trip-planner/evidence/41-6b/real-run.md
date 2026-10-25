# #41.6b real run

Environment: worktree `t3-8eb2f19c`, Node v24.21.0 (CI is Node 20; not run on 20 locally), pnpm 9.15.5 through a PATH shim (`corepack pnpm@9.15.5 %*`, `pnpm -v` = 9.15.5, see `env.txt`), local SQLite `data/properties.db` seeded with `pnpm db:seed` (`pnpm db:push` not needed), `TURSO_DATABASE_URL` unset, dev server `pnpm dev -p 3002`.

Driver: Playwright script `tools/real_run.mjs` (Chrome DevTools MCP was not available; the T3 preview tools were loaded but a scripted browser was needed for clock control and repeatable runs). Log: `real-run-log.txt`. Screenshots: `*-0-top.png`, `*-0-settings.png`, `*-1-banner.png`, `*-2-confirm.png`, `*-3-applied.png` for `en`/`pl` x `1440`/`390`.

## Scenarios (each at 1440x900 and 390x844, EN and PL)
1. Real clock, seeded plan: header shows `Tue 3 Nov, 07:00 → Fri 6 Nov, 15:00` (PL `wt., 3 lis` / `pt., 6 lis`), slack badge `On track` / `Zgodnie z planem`, `0 / 2,767 km`, four day cards (Dresden, Mulhouse, Béziers, Valencia) with sunrise/sunset. Trip settings panel opens from the header. **0 console/page errors; 0 controls under 44 px in the touched surface** (header buttons, check-in card, settings panel inputs/selects/buttons, day-card buttons).
2. Simulated clock `2026-11-04T10:00+01:00`, check-in at Sieradz: banner shows start-earlier / shift-arrival / add-night; Apply on `add_night` opens the confirmation `Target arrival Fri 6 Nov, 15:00 → Sat 7 Nov, 15:00.` and nothing is saved until confirm (Escape cancels). Dialog buttons >= 44 px.
3. Check-in at Wrocław: banner offers change-stay / extend-today / start-earlier; Apply on `extend_today` changes day 2 overnight Karlsruhe → Mulhouse (state "Held, not booked"); it persists across reload; the Undo toast appears.
4. Rejection path: option that would move a locked hotel shows "Unlock first" with no Apply button (E2E journey step 5 and unit test).

## Findings
- The simulated clock makes the server render (real date) and the browser (2026-11-04) disagree in the existing `HeaderHUD` ("Departure" vs "Target arrival"), producing React hydration warnings. Real-clock runs have none. Not a product defect; the E2E journey does not assert console errors under the simulated clock.
- Pre-existing sub-44 px controls elsewhere in the workspace, not touched by 6b: Leaflet zoom/fit buttons (30 px) and the packing-card checkboxes (16 px).
- Fixed in 6b: MobileNav "Open more workspaces" button was 43.45 px wide at 390 px; now `min-w-[44px]`.
- Fixed in 6b: `useCheckinQueue` removed the acknowledged queue entry before refreshing server check-ins, so position flickered back and the banner/dialog unmounted mid-click. It now refreshes first.
