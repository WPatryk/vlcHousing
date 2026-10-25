# Live browser proof — #41.6d

Run from the ticket worktree on Node 24.21.0 with pnpm 9.15.5 through a temporary `.scratch/pnpm9/pnpm.cmd` shim (its contents are retained as `pnpm.cmd` in this evidence folder). The server used `pnpm dev -p 3004` and this worktree's real local `data/properties.db`. Before seed/dev, the shell and `.env.local` were checked for absence of `TURSO_DATABASE_URL`. Only the four approved secrets were copied privately; no remote database was used.

T3 preview status/open/navigation succeeded, but snapshot failed twice with the raw error: `Preview automation snapshot timed out after 15000ms.` The explicitly permitted Playwright fallback was used: `node .scratch/roadmap-trip-planner/evidence/41-6d/real-run.mjs`.

The script authenticates a real signed partner session, temporarily sets a measured height of 2 m in the local fixture profile, and restores its original value in `finally`. It uses the real rendered UI and existing server actions without mocking. EN and PL, each at 1440×900 and 390×844, passed:

- 2.04 m garage shows a warning and disables locking; 2.05 m permits locking.
- Real hotel name/address/reference persist after lock and reload.
- The rendered QR pass has booking details and no pet fields; address-based Google/Apple/Waze URLs match the entered hotel address.
- Escape, close button and backdrop each dismiss the pass.
- Cancellation persists after reload and restores a fresh suggested-night form.
- After clearing the local measured height and reloading, each language visibly reports unknown vehicle height without a passed-clearance claim.
- Every form input, booking button, navigation link and pass button is at least 44×44 px. Console and page errors: zero in all four sessions.

Machine results: `real-run-results.json`; screenshots: `en-1440-warning.png`, `en-1440-pass.png`, `pl-1440-warning.png`, `pl-1440-pass.png`, `en-390-warning.png`, `en-390-pass.png`, `pl-390-warning.png`, `pl-390-pass.png`. Unknown garage height and 0/6 nights are separately covered by unit checks. Unknown-vehicle screenshots are saved as `<language>-<width>-unknown.png`. The E2E journey also logs in as Marlena and reads Patryk's locked booking.

Initial harness runs exposed incomplete navigation-label matching; the retained script opens the Road Trip deep link directly. Those harness failures were corrected before the four successful evidence sessions.

`db:push` initially failed because the new worktree had no local database directory (`Unable to open connection to local database data/properties.db: 14`). `db:seed` then created and seeded the application's additive schema successfully. No production schema changes were needed.
