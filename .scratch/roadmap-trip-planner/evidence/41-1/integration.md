# #41.1 integration refresh — 2026-10-25

Status: automated checks pass; **overall integration remains blocked by the required console gate**. No overall CLEAR claim, PR, or merge to master.

## Git and scope

- Existing worktree: `D:/workspace/vlcHousing/worktrees/41-1-route-catalog`, branch `feat/41-1-route-catalog`.
- Original implementation head: `fbe8b711a6524424807c012774921005dbed4a87`, original base `e27ead6`.
- Fetched origin/master: `49c469e9ec781c3dbe5b509c578da0673fdd826b` (planning and dependency fixes merged).
- Normal merge: `c9af5ce79d7bbed4e2ebe98a488b530f6382a2cb`. No conflicts; no rebase, amend, force push, new worktree or PR.
- No production edits in this refresh. `package.json`, `pnpm-lock.yaml`, `src/lib/actions/safe_action.ts` and `src/lib/ui/toast_store.ts` compare identically to origin/master after the merge. Reviewed route implementation retained.
- Untracked `.scratch/41-1-baseline/` remains untouched and excluded from staging. No coordinator ledger/group/root documentation edits.

## Local environment and commands

Before database/bootstrap, verification, E2E and dev/browser commands: asserted `TURSO_DATABASE_URL` absent from the shell and `.env.local`. The initial broader guard also checked loaded Next environment filenames; the sample `.env.local.example` contains a template remote key but is not loaded. No `.env.prod` access, remote database connection or secret values in evidence. The existing `.env.local` was retained.

Corepack pnpm **9.15.5** was used. A temporary `%TEMP%/vlc-41-1-pnpm9/pnpm.cmd` PATH shim calls `corepack pnpm %*` so nested scripts also use 9.15.5. It is outside the repository and uncommitted.

Commands (worktree working directory):

```text
git fetch origin master
git merge --no-edit origin/master
corepack pnpm install --frozen-lockfile
corepack pnpm audit --audit-level=high
corepack pnpm verify
corepack pnpm test:e2e
corepack pnpm exec tsx .scratch/roadmap-trip-planner/evidence/41-1/tools/catalog_probe.ts
corepack pnpm db:push
corepack pnpm db:seed
corepack pnpm dev -p 3001
node .scratch/roadmap-trip-planner/evidence/41-1/tools/real_run.mjs
```

For E2E only, four harness files were temporarily adapted from port 3000 to **3001**, including the server CLI port. `playwright.config.ts`, `e2e/server.ts`, `e2e/auth_session.spec.ts` and `e2e/helpers/auth.ts` were restored byte-for-byte in `finally`; git diff confirms no retained changes. E2E used its recreated `.e2e/properties.db`. The real browser check then used the worktree's own local `data/properties.db`; schema push passed and seed found 14 existing milestones, skipping replacement. The dev server was stopped after checks.

## Fresh results

- Frozen install: exit **0**, unchanged lockfile.
- Audit at high severity: exit **0**, **3 moderate**, no high/critical findings; no exceptions or suppression. See `integration-audit.txt`.
- Verify: exit **0**, **695 tests in 60 files**, lint and Next.js **15.5.28** production build passed. The two existing lint warnings remain (`no-img-element`, `exhaustive-deps`). See `integration-verify.txt`.
- E2E: exit **0**, **49 passed (1.9m)**, desktop Chromium plus mobile/offline journey; no skips or weakened tests. See `integration-e2e.txt`.
- Real-module probe: exit **0**, all eight compositions retained; invalid route and invalid entry reject with `UNKNOWN_ROUTE` and `UNKNOWN_ENTRY_LEG`. Display default **2,767 km**. See `integration-catalog-probe.txt`.
- Browser script: exit **1**, intentionally preserves the console failure. Every route-label/interaction assertion completed before that failure. See `integration-browser.txt` and `integration-browser/browser-observations.json`.

## Browser transport and observations

T3 preview first: status unavailable, open created a tab, navigation reached port 3001 `/login`. Freeform resize requested 1440×900; the tool reported measured 1280×800. Both snapshots failed verbatim:

```text
Preview snapshot failed: Preview automation snapshot timed out after 15000ms.
```

After those two failures, the authorized Playwright fallback ran the existing real-app script with only its output directory temporarily redirected to `integration-browser/`, then restored the script byte-for-byte. Chromium used actual 1440×900 and 390×844 viewports. PIN was read privately and clicked on the real keypad; no login trace or video saved.

- Desktop: login, workspace navigation badge, Mission Control summary, Settings open/close and Road Trip HUD all show **2,767 km**.
- Mobile: Road Trip HUD and drawer badge show **2,767 km**; route button height **53 px** (minimum 44 px); language switch to Polish retains the distance. Checked navigation has no old 2,650 label.
- Five screenshots saved under `integration-browser/`: desktop Mission Control, Settings, Road Trip, mobile Road Trip and drawer. Desktop/mobile Road Trip screenshots visually inspected.
- **One error-level console warning**, no separate page exception: `The result of getServerSnapshot should be cached to avoid an infinite loop`.

The untouched toast store's `useSyncExternalStore` server callback returns a fresh empty array. Prior `baseline-browser.json` reproduces this on e27ead6. This refresh reproduces it after the latest master merge. User approval to change that production code is pending; it was neither fixed nor masked. The required console gate therefore remains blocked.

## Review and documentation handoff

Both Claude and Codex contributed implementation; **Gemini independent review is required**. Prior Google review-1 on fbe8b7 found code/ticket acceptance criteria CLEAR, overall CHANGES REQUESTED solely for the console gate and missing latest-master sync. Master sync is now resolved; console gate is still unresolved. A fresh Gemini review will inspect the committed integration head and these results; its task ID/verdict is returned to the coordinator separately. Do not treat a code-only CLEAR as overall acceptance.

All existing research uncertainties remain: incomplete current French toll totals/gate pricing, ASF revision, A79/A71 billing, A9 zone interpretation, some local amendments, vehicle/fuel/clearance and hotel availability. No new research or redesigned catalog. Unknown toll amounts remain NaN with provenance/confidence; **#41.4 must use `Number.isFinite` and show an incomplete estimate**, never treat unknowns as zero. Current money consumers remain isolated from those unknowns, as prior review confirmed.

The complete inventory and exact W1 root-document changes remain in [docs-impact.md](docs-impact.md). No root document became newly stale due to this integration-only refresh. Owned evidence documents and this report were refreshed; ticket acceptance remains supported by the same six checks, with the additional console gate explicitly blocked.
