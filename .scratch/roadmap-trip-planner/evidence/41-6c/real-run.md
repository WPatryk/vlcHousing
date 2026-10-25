# #41.6c real-run evidence

Date: 2026-10-25. Worktree: C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-8c7e0c38. Local branch: feat/41-6c-cargo-fonts. App port: 3003. All app work used the worktree’s local SQLite; E2E uses its isolated .e2e/properties.db. No remote database was accessed.

## Environment and commands

Node v24.21.0; pnpm 9.15.5 through the worktree PATH shim running corepack pnpm@9.15.5. Node 20 was unavailable locally; CI is the Node 20 arbiter. Before database/dev/verify/E2E commands, TURSO_DATABASE_URL was asserted unset in the shell and absent from .env.local. Only the four permitted secret keys were copied privately.

- pnpm db:push: initial failure because data/properties.db did not exist yet; see db-push.txt. pnpm db:seed succeeded and the app initialized its schema. No schema changes were required.
- pnpm dev -p 3003; node .scratch/roadmap-trip-planner/evidence/41-6c/live-run.cjs.
- corepack pnpm@9.15.5 exec tsc --noEmit: exit 0 (tsc-final.txt).
- pnpm verify with NODE_OPTIONS loading block-google-fonts.cjs and FONT_NETWORK_LOG set: exit 0 (verify-final.txt).
- E2E_PORT=3003 through PowerShell, then pnpm test:e2e: 54 passed in 2.9 min (e2e.txt). The final cargo spec passed all seven tests after making its switch test independent of earlier tests (e2e-cargo-final.txt).

T3 preview opened, but two snapshot calls returned “Preview automation snapshot timed out after 15000ms.” The repository-authorized Playwright fallback drove the real browser and live SQLite app.

## Scenarios and observations

live-success.txt and live-results.json record all four 1440×900 / 390×844 × EN / PL combinations. Each passed: trunk starts at 180 kg; add a roof item; set empty-box weight to eliminate roof capacity; see a full 100% red bar; switch off; reload; bar hidden, existing roof items and payload warning retained; roof option absent for new cargo; inject a roof option to exercise server rejection; switch on; reload; capacity bar restored. No rejected item was saved. Escape, close button and backdrop dismissal passed. The script measures every clicked control at least 44×44 CSS px. It also touches standard 44 px form fields by keyboard. Zero console errors and zero page errors across the four journeys.

Screenshots: {width}-{language}-settings.png, -zero-capacity.png, -unfitted.png, -rejected.png, -restored.png.

## Typography and network proof

before-1440.png / after-1440.png and before-390.png / after-390.png show the original Google font loader and replacement local loader. All typography is pixel-identical: mobile has zero changed RGB channels; desktop differences are confined to x=1…154, y=836…899 (Next development issue badge). No text or layout differs.

font-sources.json lists official Google Fonts CSS and fonts.gstatic.com WOFF2 URLs for Latin and Latin Extended subsets. Licences are copied from google/fonts/main/ofl/{plusjakartasans,newsreader,jetbrainsmono}/OFL.txt. Existing CSS variables, weights and Newsreader normal/italic styles are retained. The two inherited combined font files remain preserved from the previous attempt; layout uses the explicitly sourced subset files.

The blocked-host preload intercepts fetch, DNS lookup, and HTTP/HTTPS request/get for both Google font hosts. font-network-final.txt records guard loading in the build processes and has zero BLOCKED entries; verify-final.txt records a successful production build. No next/font/google import remains in application source. Neither next.config.ts nor middleware CSP referenced Google font hosts, so no CSP change was needed. Existing unused service-worker host classification is preserved; local fonts already fall under /_next/static/.

The final focused unit pass is 38 tests in three files (unit-final.txt); full verification is 1,010 tests in 74 files. Existing unrelated lint warnings remain in PropertyIngestionModal and ValenciaNeighborhoodMap; neither was changed.

## Regression and complexity proof

cargo-baseline-red.txt reproduces the inherited roof test against an isolated cdb65fe calculator copy: 1 failed / 26 passed. The current calculator and real-SQLite placement action tests pass (32 tests in two files). This reconstructs red evidence after takeover; the original worker’s red run was not available. No prior work was reset or discarded.

complexity.json records ESLint complexity before/after against cdb65fe. summarizeRoofBox is 7 → 7. SettingsModal is 85 → 85, CargoWorkspace 11 → 11 (legacy render complexity preserved). RootLayout is 1 → 1; server helpers max 4 → 4; new E2E callbacks are 1. No exported API changed, and no replan/vault API is part of 6c.

Contributing families: Claude (inherited uncommitted cargo changes and initial assets), GPT/Codex (completion, sourced subset fonts, regression coverage, real run, gates, docs and commits). GPT commits carry only the GPT attribution. No reviewer family is claimed.
