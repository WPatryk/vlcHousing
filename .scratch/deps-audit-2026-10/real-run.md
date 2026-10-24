# Dependency audit fix — real-run evidence (2026-10-24)

Branch `chore/deps-audit-2026-10` (base 003cca5). Isolation: worktree `.env.local` held only APP_PIN_*/SESSION_SECRET/CALENDAR_TOKEN; `TURSO_DATABASE_URL` unset in every shell; local `data/properties.db` via `pnpm db:push` + `pnpm db:seed`; port 3009 only.

## Audit (`pnpm audit --audit-level=high`)
- Before: 25 vulnerabilities — 1 low | 11 moderate | 9 high | 4 critical (exit non-zero)
- After:  3 vulnerabilities — 3 moderate (exit 0)

## Versions (lockfile)
next 15.5.28, eslint-config-next 15.5.28, sharp 0.35.5 (transitive via next, no direct dep added), vite 6.4.5, vitest 4.1.12 (was 3.2.7; drops tinypool 1.1.1), zod 4.6.7 (was 3.25.76), tinypool no longer vulnerable (audit clean).
New `pnpm.overrides`: `shell-quote >=1.11.0`, `source-map-js >=1.2.2`, `brace-expansion@<1.1.20 -> 1.1.20`, `brace-expansion@>=5 <5.0.11 -> 5.0.11`.
Code change: `src/lib/actions/safe_action.ts` — `parsed.error.flatten().fieldErrors` -> `z.flattenError(parsed.error).fieldErrors` (zod 4; `.flatten()` is deprecated). Contract unchanged. No audit exceptions were needed.

## Checks
- `pnpm test` baseline (untouched base): 59 files / 665 tests passed. After: 59 files / 665 tests passed (vitest 4.1.12).
- `pnpm verify` (lint + test + build): green (2 pre-existing lint warnings: no-img-element, exhaustive-deps).
- `pnpm test:e2e`: 49 passed (desktop chromium + mobile-chromium).
- `pnpm install --frozen-lockfile`: passes.

## Smoke (`smoke.mjs`; Playwright chromium; Patryk login via keypad, PIN read from .env.local at runtime, never logged)
Run against `next dev -p 3009` and `next build && next start -p 3009`, viewports 1440x900 and 390x844 (raw output: dev-result.txt, prod-result.txt).
- Login, Mission Control, Road Trip: ok in all four runs; 0 console errors in all four runs.
- Validation / fieldErrors: the profile Settings modal (desktop) shows a field error for cleared Origin City, and saves cleanly after restoring/valid input. First-run onboarding wizard (desktop, before profile existed): cleared move date -> 1 field error, then valid submit closed the wizard.
- Mobile 390px: the header Settings button is not exposed (pre-existing layout; step skipped, not a regression).
- Note: no app server action uses `createSafeAction` (only its unit tests), so zod 4 runtime exposure is limited to those tests; forms use `relocation_profile.ts` validators, not zod.
