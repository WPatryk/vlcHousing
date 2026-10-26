# #41.11 real run

Dev server `pnpm dev -p 3005` (pnpm 9.15.5, `TURSO_*` unset) on the worktree's local `data/properties.db`, seeded with `pnpm db:seed` (`pnpm db:push` not needed). Script: `real-run.mjs` (Playwright chromium, signed Patryk cookie, simulated clock 2026-11-03 09:00 +01:00). Raw results: `real-run-results.json`; screenshots: `screenshots/`.

Matrix: 1440×900 and 390×844 (touch) × EN and PL. Per combination:
1. All 8 packing checkboxes are ≥ 44×44 px (the input fills its row).
2. Tap "We're at Sieradz" → 225 / 2,767 km.
3. "Use this route" on R2 shows the confirmation (PL/EN text, both buttons ≥ 44 px). "Keep current route" (rejection path) leaves R1 and 225 km.
4. Confirming switches to R2 → 0 / 2,893 km. Switching back to R1 needs no confirmation (R2 has none) and restores 225 / 2,767 km.
5. Console and page errors: 0 in all four runs (hydration warnings included, which the simulated clock used to trigger).

Not covered by a browser: Chrome DevTools MCP pass (coordinator, D27); map controls (#41.8).

## Review 1 addendum (stale route write)
Step 6 per combination: partner Marlena (second context) switches R1 → R2 while Patryk's page still shows R1 with a check-in. Patryk then confirms "Switch route" to R1B from the stale page. Result in all four runs: the server rejects the write, the page shows the "partner changed the route" alert (EN/PL) and reloads, the stored route stays R2 (read from `trip_plan`), console errors 0. Screenshots: `screenshots/*-stale.png`.
