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
- Docker may hold port 3000 locally; then run `E2E_PORT=3100 pnpm test:e2e` (Patryk's PC uses `E2E_PORT=3117`).
- The language specs write screenshots to the ignored `test-results/language-evidence/<spec>/`, replaced every run.

## Architecture & invariants

- **App frame** (`src/components/CommandCenterApp.tsx` + `src/components/casita/`): `AppNav.tsx` draws the phone bottom tabs, the top-right "Więcej" menu, the computer side menu and the "+" button (Wydatek and Zadanie until later steps add theirs); `CasitaIcon.tsx` is the hand-drawn icon set; `PartnerChips.tsx` is the partner filter, shown only on Zadania and Dokumenty (Pieniądze, Pets and the exports always use the whole household); `AzulejoTiles.tsx` draws the tile field. One page; the section comes from `?tab=`: `today`, `money`, `shopping`, `calendar`, `tasks`, `ideas`, `papers`, `pets`, `settings`. Old ids `timeline`, `runway`, `pet-transit`, `valencia-landing` redirect. Today, Shopping, the Calendar half and Co robimy? are placeholders; the start screen is `tasks` until step 10. Full-screen overlays (`.fixed.inset-0`) get `margin: 0` from one rule in `globals.css`, so a parent's `space-y-*` cannot push them down.
- **Ustawienia** (`src/components/wizard/SettingsSection.tsx`, `?tab=settings`): Pets and Kategorie (`src/components/money/CategorySettings.tsx`) tabs (the Pets save writes only the pet fields of `relocation_profile`), language, calendar/Todoist exports and the Backup copy card (downloads `/api/export/backup`, signed-in partners only; the calendar key does not open it).
- **Money** (steps 4–7): Pieniądze = Budżet miesiąca | Dochody i wpłaty | Rozliczenie. `?tab=money&month=YYYY-MM` picks the month (from the first month with a plan or an expense, deleted ones included, to one month ahead; anything else shows the current month); `&view=income` opens Dochody i wpłaty (its own range: 12 months back to one ahead); `&view=settle` opens Rozliczenie, and the old `?tab=runway` lands there too. Rozliczenie is the old move screen (`RunwayWorkspace`) until step 6.
  - Tables `money_categories` (two levels through `parent_id`, `sort_order`, `is_hidden`), `money_expenses` (`amount_cents` EUR, `paid_by` `joint`/`Patryk`/`Marlena`, `entered_by`, soft delete `is_deleted`/`deleted_at`, unique `client_request_id`), `money_expense_changes` (one row per add/edit/delete/restore: who, when, old/new values; edit stores only changed fields, a no-op edit writes nothing, delete/restore store `{isDeleted}`) and `money_plan` (one row per month and subcategory). `seedMoneyCategoriesIfNeeded()` in `src/db/index.ts` inserts the Polish starting tree at startup only when `money_categories` is empty.
  - `src/app/page.tsx` loads the month and calls `copyPlanForwardIfNeeded()` (`src/db/money_plan.ts`) for the current month and, on `?tab=money`, the opened month: a month without plan rows gets the latest earlier month's amounts (0 when none).
  - `src/app/money_actions.ts`: `addExpenseAction` (a retry with the same `clientRequestId` adds nothing), `editExpenseAction` (refuses with `EXPENSE_CHANGED` when the expense's `updatedAt` differs from the one the sheet loaded), `deleteExpenseAction`, `restoreExpenseAction`, `savePlanAction` (only changed amounts), `addCategoryAction` and `renameCategoryAction` (a name already used next to it is refused with `CATEGORY_NAME_TAKEN`), `setCategoryHiddenAction`. Expense dates are limited to the end of next month.
  - Income (step 5): tables `money_income_setups` (per person and `valid_from` month: `tax_form` ryczałt/skala, `currency` EUR/PLN, ryczałt rate, social ZUS and health in cents; health is the minimum for skala), `money_income_entries` (one per month and person: gross in the entry's own `currency`, `exchange_rate` only for EUR, skala costs and social ZUS paid), `money_income_split` (one row: `average12` or `lastMonth`), `money_warsaw_rent` (`valid_from`, rent, fee, tax rate) and `money_closed_months` (frozen basis, month count, average nets and shares, who closed it and when). `seedIncomeSetupsIfNeeded()` adds the 2026 setups and the first rent row (from `relocation_profile`) only when the tables are empty. The fixed rate ("stały kurs") is the existing `relocation_profile.exchange_rate_eur_pln`, also read by Rozliczenie, until step 6 brings the NBP rate.
  - Income actions in `money_actions.ts`: `saveIncomeAction` (rate required only for EUR, `RATE_ONLY_FOR_EUR`; a month before any setup is refused with `INCOME_SETUP_MISSING`), `saveIncomeSetupAction` (a change of tax form must start in January, `TAX_FORM_CHANGE_NOT_JANUARY`), `saveWarsawRentAction`, `saveContributionSettingsAction` (split basis + fixed rate), `closeMonthAction` (`NO_SPLIT` when there is nothing to freeze; closing a closed month changes nothing) and `reopenMonthAction`. Every rate is limited to `MIN_EXCHANGE_RATE`–`MAX_EXCHANGE_RATE` with 4 decimals.
  - Screens in `src/components/money/`: `ExpenseSheet.tsx` (add/edit sheet with quick chips, the change log at the bottom, delete), `MonthBudget.tsx` (month view and "Edytuj plan"), `MonthExpenses.tsx` (expense list, folded "Inne w tym miesiącu" and "Usunięte w tym miesiącu" with Przywróć), `IncomeView.tsx` (Dochody i wpłaty: income per person, contributions, close/reopen, folded "Ustawienia dochodów"), `CategorySettings.tsx`.
- **Design tokens** (`docs/casita/DESIGN.md`): CSS variables in `src/app/globals.css` (with the materials `.plaster`, `.azulejo`, `.cenefa`, `.plaque`), mapped in `tailwind.config.ts` through `color-mix()` so opacity classes work; type sizes are `text-fs-*`. Old palette names point at the new tokens; Tailwind's `stone`/`slate`/`amber`/`emerald` are untouched. Light only.
- **Database**: LibSQL + Drizzle (`src/db/schema.ts`, `src/db/index.ts`), local SQLite `data/properties.db` or Turso. Startup runs only additive, idempotent steps (create missing tables and columns, insert the default `trip_plan` row) on every environment; data-rewriting steps (`src/db/trip_migration.ts` fixture purge) run on local SQLite only (`shouldRunDestructiveMigrations()`). `initializeDatabase()` runs one call at a time per server process; the local client waits for a lock (`BUSY_TIMEOUT_MS`). New features get their own tables.
  - Production tables come from `initializeDatabase()` (`src/db/index.ts`), not from `schema.ts`; the two differ, so `pnpm db:push` never recreates production. `src/db/schema_drift.test.ts` lists the known differences and fails on new ones.
  - `readFullSnapshot()` in `src/db/backup.ts` copies every table and the database's own table and index definitions (`schema`) to JSON, with the database's column names and values (`created_at`, `0`/`1`); the daily job and the Settings download (`/api/export/backup`) both use it, so both files can be restored. `src/db/restore.ts` builds those tables and loads the rows into a database with no tables, and refuses one that has any table or a file without `schema`. Agents never run the restore against production (`docs/deployment-runbook.md`).
  - Vercel Preview deployments use the Turso copy `vlc-housing-preview`, Production uses `vlc-housing-db` (`TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set per environment), so previews never touch live data.
- **Old tables stay until step 12**: the relocation tables (including `trip_plan`, `trip_overnight_stays`, `trip_checkins`) and unused `relocation_profile` columns are still created at startup and exported in the backup, but no screen reads them. Unused translation keys also wait for step 12.
- **No trip code**: route, trip-planner and pocket-card code is deleted. `src/lib/removed_trip_code.test.ts` fails if any file imports it again.
- **Cat flight date**: `CAT_FLIGHT_DATE` (2026-12-30) in `src/lib/calculators/pet_transit_compliance.ts` drives both cat checks: rabies on travel day, RIVIA registration 30 days after arrival (`rivia_registry.ts`, `dossier_deadlines.ts`). DGT car registration counts from the padrón. There is no stored arrival date; step 11 makes the flight date editable.
- **Pure calculations live in `src/lib/` with unit tests**:
  - `money/expense_rules.ts`: payers, limits, amount and plan parsing, quick chips (the 6 visible subcategories used most in the last 60 days, filled up from the tree), changed fields for the change log, Madrid date, `formatCents`, `isOtherCategory` (name starts with "Inne"). `money/month_budget.ts`: plan vs spent per group and subcategory (deleted expenses never count), Zostało, per-day amount, the inherited plan and the month range.
  - `money/income.ts`: the setup valid for a month, exact monthly net (ryczałt: base = gross − social ZUS − ½ health, base and tax in whole PLN; skala: advance from year-to-date income, 9 % health with a minimum; EUR converted at the entry's rate in whole-number arithmetic), refusal codes and the rate range. `money/contributions.ts`: the split (months before M where both people have income), Warsaw net rent and suggested contributions (Marlena gets the leftover cent).
  - `calculators/currency_converter.ts`: the old Polish B2B income engine used by the old simulators and Rozliczenie, and PLN ⇄ EUR conversion (Money reuses only the conversion).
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
