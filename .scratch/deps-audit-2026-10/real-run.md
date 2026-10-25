# Dependency audit fix — real-run evidence (2026-10-24)

Branch `chore/deps-audit-2026-10` (base 003cca5). Isolation: worktree `.env.local` held only APP_PIN_*/SESSION_SECRET/CALENDAR_TOKEN; `TURSO_DATABASE_URL` unset in every shell; local `data/properties.db` via `pnpm db:push` + `pnpm db:seed`; port 3009 only.

## Audit (`pnpm audit --audit-level=high`)
- Before: 25 vulnerabilities — 1 low | 11 moderate | 9 high | 4 critical (exit non-zero)
- After:  3 vulnerabilities — 3 moderate (exit 0)

## Versions (lockfile)
next 15.5.28, eslint-config-next 15.5.28, sharp 0.35.5 (transitive via next, no direct dep added), vite 6.4.5, vitest 4.1.12 (was 3.2.7; drops tinypool 1.1.1), zod 4.6.7 (was 3.25.76), tinypool absent from the lockfile.
Bounded `pnpm.overrides`: `postcss >=8.5.28 <9`, `esbuild >=0.28.2 <0.29`, `shell-quote >=1.11.0 <2`, `source-map-js >=1.2.2 <2`, `brace-expansion@<1.1.20 -> 1.1.20`, `brace-expansion@>=5 <5.0.11 -> 5.0.11`.
Code change: `src/lib/actions/safe_action.ts` — `parsed.error.flatten().fieldErrors` -> `z.flattenError(parsed.error).fieldErrors` (zod 4; `.flatten()` is deprecated). Contract unchanged. No audit exceptions were needed.

## Checks
- `pnpm test` baseline (untouched base): 59 files / 665 tests passed. After: 59 files / 665 tests passed (vitest 4.1.12).
- `pnpm verify` (lint + test + build): green (2 pre-existing lint warnings: no-img-element, exhaustive-deps).
- `pnpm test:e2e`: 49 passed (desktop chromium + mobile-chromium).
- `pnpm install --frozen-lockfile`: passes.

## Smoke (`smoke.mjs`; Playwright chromium; Patryk login via keypad, PIN read from .env.local at runtime, never logged)
Run against `next dev -p 3009` and `next build && next start -p 3009`, viewports 1440x900 and 390x844 (raw output: dev-result.txt, prod-result.txt).
- Login, Mission Control, Road Trip: ok in all four runs; 0 console errors in all four runs.
- Validation / fieldErrors: the profile Settings modal (desktop) shows a field error for cleared Origin City, and saves cleanly after restoring/valid input. First-run onboarding was skipped because the local profile was already initialized; the retained logs do not validate that flow.
- Mobile 390px: the header Settings button is not exposed (pre-existing layout; step skipped, not a regression).
- Note: no app server action uses `createSafeAction` (only its unit tests), so zod 4 runtime exposure is limited to those tests; forms use `relocation_profile.ts` validators, not zod.

## Fix round 2 — 2026-10-25 (Codex continuation)

- Preserved the interrupted Claude edits and completed the smoke error handling and docs impact corrections. README and Quick Start now require pnpm 9.15.5; roadmap #29.1 replaces the obsolete zero-vulnerabilities claim. AGENTS CI guidance matches the workflow and remains unchanged.
- pnpm 9.15.5 install and frozen install: exit 0. Compared the entire lockfile with be7916a after substituting only the four approved ranges: exactly 11 replacements (4 override entries, 1 importer specifier, 6 peer dependency ranges). No resolved package versions, snapshots, integrity hashes or importer versions changed. esbuild remains 0.28.2.
- Audit: exit 0, 3 moderate, 0 low/high/critical findings. No exceptions or ignores.
- Verification: exit 0; 59 files / 665 tests passed; lint and production build passed with the same two pre-existing warnings. Updated the three tests that required the old PostCSS/esbuild ranges to pin the approved bounded ranges.
- Local tooling: globally installed pnpm 11 was picked up by nested scripts during the first verify attempt. A temporary, uncommitted PATH shim routed nested pnpm commands through Corepack pnpm 9.15.5. The first actual unit run failed only on the three old-range assertions; after updating those, verify passed. Prettier was invoked via pnpm dlx because it is not installed in this repo; unrelated test formatting was excluded from the final diff.
- Dev smoke and production smoke: both exit 0 at 1440x900 and 390x844; login, Mission Control and Road Trip passed in all four contexts, desktop Settings rejected invalid input and accepted restored input, and all console error counts were 0. Onboarding and mobile Settings are explicitly SKIP. The step handler sets process.exitCode = 1 for failures and never labels a skipped step as ok; an isolated Node VM self-check exercised both paths successfully.
- Server commands: pnpm dev -p 3009 and pnpm start -p 3009. The requested pnpm dev -- -p 3009 forwards an extra separator to Next.js and exits 1; removing that separator starts the same requested server correctly.
- T3 preview was attempted first: status reported unavailable, open created a tab, and navigation reached /login once the server was running. Both snapshot attempts returned `Preview automation snapshot timed out after 15000ms.` The repository smoke script supplied the browser evidence instead.
- No .env.prod access, no remote database/OIDC keys added, no secrets recorded, and household pets were preserved. No production code changes in this round. Known base fixture type errors remain outside scope; standalone tsc was not rerun. IMPLEMENTATION_PROMPT was not present in this worktree; the supplied full implementation brief, AGENTS.md and CONTEXT.md were used.
- Model-family contribution: Claude supplied the original dependency migration and partial round-2 range/setup edits; Codex completed the interrupted work, corrected assertions/evidence, and performed round-2 verification. Independent review is owned by the coordinator.
- E2E: exit 0; 49 passed (1.9m), desktop Chromium plus mobile/offline journey. To comply with the 3009-only restriction, temporarily changed the server port/CLI arguments, baseURL, hardcoded auth URL expectations and auth helper URL. The initial port-only attempt hit the hardcoded URL expectations and was stopped; the corrected full rerun passed. All four harness files were restored byte-for-byte afterward; no port changes are committed. The suite recreated only its isolated .e2e/properties.db.
