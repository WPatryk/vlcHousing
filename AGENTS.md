# Agent Instructions

This app is being rebuilt from a Warsaw → Valencia moving planner into **Casita**, a daily-life household app for Patryk and Marlena. Before any work read `docs/casita/ROADMAP.md` (steps, status, workflow, ledger) and `docs/casita/DECISIONS.md` (what Casita is and why). Every step updates all project documents listed in the roadmap (this file, `CONTEXT.md`, `README.md`, the `docs/casita/` files and the roadmap page).

## Communication

- Use simple, everyday words in all replies to Patryk. Explain technical terms only when needed. Describe what the user can do, what is finished, and what comes next. Keep commands, paths and IDs in a separate technical-reference section.

## Interface language

- For visible copy, errors, accessible labels and locale formatting, read `docs/language-guide.md`. Write English and natural Polish together using the existing dictionary (`src/lib/i18n/translations.ts`).
- Translate expected refusals at the screen from the constant the server code exports; keep the code in state, never the translated sentence. `TripWriteFeedback` now only translates the offline refusal of a Settings save.
- Preserve user text, official document names, amounts and business rules.
- Language selection is available at login and in Ustawienia. Keep the saved preference, server-rendered page language and client `html.lang` aligned.
- Valencia paperwork, car registration and pet helpers state only conditions the code checks and name each printout's language. Calculator text that reaches the screen takes `language` (English by default) or is looked up by id or step number while drawing, so a chosen status survives a language switch. Saved pet steps stay as entered.

## Commands

Scripts are in `package.json` (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm verify`, `pnpm db:seed`, `pnpm dev`). Things the scripts do not tell you:

- `pnpm verify` is lint + unit tests + build; it does not run Playwright. Pull-request CI (`.github/workflows/ci.yml`) also runs the e2e suite.
- `pnpm test:e2e` recreates and seeds `.e2e/properties.db` on every run; it never touches `data/properties.db` or Turso. Journeys set the browser clock with `page.clock` and must not depend on the real date.
- One e2e file: `pnpm exec tsx e2e/database_bootstrap.ts && pnpm exec playwright test e2e/<file>.spec.ts`.
- Running e2e right after `pnpm build` can fail: both use `.next`. Run them one after the other, not straight after a build in the same folder.
- Docker may hold port 3000 locally; then run `E2E_PORT=3100 pnpm test:e2e`.
- The language specs write screenshots to the ignored `test-results/language-evidence/<spec>/`, replaced every run.

## Architecture & invariants

- **App frame** (`src/components/CommandCenterApp.tsx` + `src/components/casita/`): `AppNav.tsx` draws the phone bottom tabs, the top-right "Więcej" menu, the computer side menu and the "+" button (only Zadanie until later steps add theirs); `CasitaIcon.tsx` is the hand-drawn icon set; `PartnerChips.tsx` is the partner filter, shown only on Zadania and Dokumenty (Pieniądze, Pets and the exports always use the whole household); `AzulejoTiles.tsx` draws the tile field. One page; the section comes from `?tab=`: `today`, `money`, `shopping`, `calendar`, `tasks`, `ideas`, `papers`, `pets`, `settings`. Old ids `timeline`, `runway`, `pet-transit`, `valencia-landing` redirect. Today, Shopping, the Calendar half and Co robimy? are placeholders; the start screen is `tasks` until step 10.
- **Ustawienia** (`src/components/wizard/SettingsSection.tsx`, `?tab=settings`): Pets and Income and rent tabs, language, calendar/Todoist exports and the Backup copy card (downloads `/api/export/backup`).
- **Design tokens** (`docs/casita/DESIGN.md`): CSS variables in `src/app/globals.css` (with the materials `.plaster`, `.azulejo`, `.cenefa`, `.plaque`), mapped in `tailwind.config.ts` through `color-mix()` so opacity classes work; type sizes are `text-fs-*`. Old palette names point at the new tokens; Tailwind's `stone`/`slate`/`amber`/`emerald` are untouched. Light only.
- **Database**: LibSQL + Drizzle (`src/db/schema.ts`, `src/db/index.ts`), local SQLite `data/properties.db` or Turso. Startup runs only additive, idempotent steps (create missing tables and columns, insert the default `trip_plan` row) on every environment; data-rewriting steps (`src/db/trip_migration.ts` fixture purge) run on local SQLite only (`shouldRunDestructiveMigrations()`). `initializeDatabase()` runs one call at a time per server process; the local client waits for a lock (`BUSY_TIMEOUT_MS`). New features get their own tables.
  - Production tables come from `initializeDatabase()` (`src/db/index.ts`), not from `schema.ts`; the two differ, so `pnpm db:push` never recreates production. `src/db/schema_drift.test.ts` lists the known differences and fails on new ones.
  - `src/db/backup.ts` (daily job) copies every table and the database's own table and index definitions (`schema`) to JSON; `src/db/restore.ts` builds those tables and loads the rows into a database with no tables, and refuses one that has any table or a file without `schema`. Agents never run the restore against production (`docs/deployment-runbook.md`).
- **Old tables stay until step 12**: the relocation tables (including `trip_plan`, `trip_overnight_stays`, `trip_checkins`) and unused `relocation_profile` columns are still created at startup and exported in the backup, but no screen reads them. Unused translation keys also wait for step 12.
- **No trip code**: route, trip-planner and pocket-card code is deleted. `src/lib/removed_trip_code.test.ts` fails if any file imports it again.
- **Cat flight date**: `CAT_FLIGHT_DATE` (2026-12-30) in `src/lib/calculators/pet_transit_compliance.ts` drives both cat checks: rabies on travel day, RIVIA registration 30 days after arrival (`rivia_registry.ts`, `dossier_deadlines.ts`). DGT car registration counts from the padrón. There is no stored arrival date; step 11 makes the flight date editable.
- **Pure calculations live in `src/lib/` with unit tests**:
  - `calculators/currency_converter.ts`: Polish B2B income engine (ryczałt, 19% flat, tax scale, ZUS tiers) and PLN ⇄ EUR conversion. Money (steps 4–7) reuses it.
  - `calculators/relocation_runway.ts`: expense split and settlement between partners.
  - `calculators/relocation_profile.ts`: profile defaults, validation and household income totals.
  - `calculators/warsaw_rental_yield.ts`, `calculators/solvency_dossier.ts`, `calculators/spanish_tax_simulator.ts`.
  - `calculators/pet_transit_compliance.ts`, `rivia_registry.ts`, `dossier_deadlines.ts`, `cita_previa_dossier.ts`, `sip_healthcare.ts`, `sepa_migration.ts`, `dgt_matriculation.ts`, `valencia_landing.ts`: Pets and Papers helpers.
  - `export/calendar_feed.ts`, `export/calendar.ts`, `export/qr.ts`, `export/todoist.ts`: calendar feed, QR code and Todoist CSV; `export/document_preview_helpers.ts`: A4 preview zoom and completeness checks.
  - `diagnostics/health.ts`: backup snapshot shape and the `/api/diagnostics/health` check (used by e2e contracts, the middleware allow-list and service-worker tests; there is no diagnostics window).
  - `pwa/service_worker_config.ts`, `ui/toast_store.ts`, `actions/safe_action.ts` (Zod server-action wrapper), `rate_limit.ts`, `auth.ts`.
- **Authentication**: constant-time PIN check and an HMAC-signed `vlc_partner_session` cookie. Non-test environments need `SESSION_SECRET`, `APP_PIN_PATRYK` and `APP_PIN_MARLENA` (`.env.local.example`); the e2e server supplies test-only values. Ownership tags are `Patryk`, `Marlena` and `Both`.
- **Security headers** live in `next.config.ts` and `src/middleware.ts`.
- **Offline**: service worker `/sw.js`; `OfflineStatusBar` shows a banner when the phone is offline. Caches are `vlc-static-<v>` and `vlc-dossiers-<v>` with one `CACHE_VERSION` (now `v2`), set in both `public/sw.js` and `src/lib/pwa/service_worker_config.ts`; bump it in both when cached assets change (icons, fonts, manifest). After a bump, pages must be opened online once more to work offline.
- **Fonts** are self-hosted in `src/app/fonts/` (Young Serif, Schibsted Grotesk, JetBrains Mono for printouts) via `next/font/local` in `src/app/layout.tsx`, so builds need no Google Fonts access. Use complete font files: split latin/latin-ext files drop Polish letters.
- **App icons and name**: `public/icons/` and `public/manifest.json` (name Casita).

## Agent skills

- **`/tdd`**: test first for every calculation (money, tax, split, settle-up, import totals).
- **`/codebase-design`**: keep deep modules between server components, calculators and the database.
- **`/domain-modeling`**: update `CONTEXT.md` whenever terms change.

## Issue tracker

GitHub Issues on `WPatryk/vlcHousing` (Casita work uses the `casita` label). See `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md` and `docs/agents/domain.md`.
