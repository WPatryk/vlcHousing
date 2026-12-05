# La Casita roadmap

> **How to use this file.** Every step below is done in its **own conversation**. Each conversation starts by reading this file and [DECISIONS.md](DECISIONS.md) (what Casita is and why) and ends by updating **every project document** (see *Documents every step updates*), including the Status table, the Ledger and the roadmap page. This file is the source of truth; the roadmap page is its readable view.
>
> **Roadmap page:** see the *Roadmap page* line in the Ledger for the link. Its source is [`roadmap.html`](roadmap.html); republish it to the same link after every change.

**Money go-live:** Money goes live as soon as steps 4–7 are done and Patryk has tested them, starting on the 1st of that month (expenses since the 1st are typed in once), so a month is never split between Excel and Casita. There is no fixed date; sooner is better. Step 14 (automatic backups) must be done before Money goes live.

## Status

| Step | Name | Depends on | Status | Issue | PR |
|---|---|---|---|---|---|
| 0 | Remove relocation sections | – | done | – | #98 |
| 1 | Foundation clean-up | 0 | done | #99–#104 | #105 |
| 2 | Design draft (huashu-design) | 0 | done | – | #106 |
| 3 | Design system + new app shell | 1, 2 | done | #107–#111 | #112 |
| 4 | Money A: categories, expenses, monthly plan | 3 | done | #118–#122 | #123 |
| 5 | Money B: income, tax setup, joint contributions | 4 | done | #125–#127 | #128 |
| 6 | Money C: settle-up, NBP rate, opening balance | 4, 5 | done | #129–#131, #134 | #133 |
| 7 | Money D: Excel history import, export, bills, balance check | 4, 5, 14 | done | #136–#140 | #141 |
| 8 | Shopping: groceries and things to buy | 3 (4 for "log this shop") | done | #143–#147 | #153 |
| 9 | Calendar and shared to-dos | 3 | done | #148–#150 | #151 |
| 10 | Today screen | 6, 8, 9 | done | #164–#166 | #167 |
| 11 | Papers per person + Pets rework | 3, 9 | done | #158–#160 | #163 |
| 12 | Retire old tables and leftovers | 11, 14 + fresh backup | done | #168–#170 | #171 |
| 13 | Co robimy?: ideas, restaurants, films | 3, 9 | done | #155–#157 | #161 |
| 14 | Automatic backups | 3 | done | #114–#115 | #116 |
| 16 | Money F: real tax and own costs on income | 5 | done | #182 | #183 |

Statuses: `planned` → `in progress` → `in review` → `done`. Steps 8, 9 and 11 can run alongside Money once step 3 is merged, but only one step is in review at a time so each PR is reviewed on its own.

## Steps

### 0 · Remove relocation sections
Removed Housing, Warsaw Handover, Cargo, Road Trip, Mission Control, the command palette and the master dossier binder, with every trip write action (settings, stays, check-ins, catalog upgrade); data tables kept. Document expiry dates moved to Papers; phones reach Settings from the menu. **Done when:** PR merged, live app opens on tasks/money/pets/papers.

### 1 · Foundation clean-up
- The people's arrival date is removed completely (no stored date): countdown, move date, setup wizard and trip anchors are gone. Both cat checks count from the booked cat flight **2026-12-30** (`CAT_FLIGHT_DATE`); DGT still counts from the padrón.
- Deleted the remaining route and trip code (route catalog, trip planner, re-plan, daylight, route costs, trip settings, `TripCostContext`) with its tests; a guard test stops it coming back.
- Deleted the transit pocket card with its made-up pet panel; nothing moved to Pets.
- Removed the diagnostics window; the backup download is now a card in Settings.
- Removed the Settings Car tab and the payload and roof-box maths.
- Language E2E screenshots go to the ignored `test-results/language-evidence/` folder.
- Deleted the legacy Python app, `plans/`, the root `ROADMAP.md` and `QUICK_START.md`; rewrote `README.md`, `AGENTS.md` and `CONTEXT.md` for the current app.
- Trip tables were still created at startup until step 12; unused translation keys also waited for step 12.
- **Done when:** no file imports route/trip code (guard test); `pnpm verify` and `pnpm test:e2e` pass; the cat checks count from the cat flight date.

### 2 · Design draft
- Nine clickable versions (styles Azulejo, Calma, Mercado × Claude Opus 5.5, GPT-6.2 Sol, Gemini 4 Neon) made with **huashu-design** (pinned `e1d3a59`, no cloud scripts) from one brief and one sample-data file; Polish text, invented amounts, phone and computer layouts; published as a private claude.ai page with a per-person "Nasz wybór" panel.
- Both partners chose **Azulejo** (GPT-6.2 Sol's version); three designer passes (one per model family) reworked it; **Po 1** (Opus) won. Light only; Kalendarz tab with to-dos inside; new **Co robimy?** tab (step 13).
- Full **ui-ux-pro-max** check on the winner; tokens, materials, icons, navigation and screen rules in [`DESIGN.md`](DESIGN.md); the chosen draft is in [`draft/`](draft/).
- **Done when:** Patryk (and Marlena) chose style, tab layout and Today order; choices and design tokens written to `docs/casita/DESIGN.md`.

### 3 · Design system + new app shell
- Implement [`DESIGN.md`](DESIGN.md): tokens, light only, self-hosted Young Serif + Schibsted Grotesk, the drawn azulejo materials and icon set, phone and computer layouts (bottom tabs + top-right menu on the phone, side menu on the computer), the global "+" button (only Zadanie for now), the name **Casita** (title, PWA manifest, app icon from `draft/icon.svg`, login page).
- **Ustawienia** becomes its own section (pets and income tabs, language, calendar export, backup).
- Existing Pets, Papers, tasks and Runway screens moved into the new shell unchanged in behaviour; old palettes point at the new tokens, old screens are not rewritten. Dziś, Zakupy, the Kalendarz half and Co robimy? show placeholders; the start screen is Kalendarz › Zadania until step 10.
- Partner chips only on Zadania and Dokumenty; Pieniądze always shows the whole household. The €/zł switch and the menu expense badge are dropped.
- Remove the old header HUD and dual-group navigation.
- **Done when:** the app runs in the new look on phone and desktop in PL/EN; e2e journeys updated; no old HUD code left.

### 4 · Money A: categories, expenses, monthly plan
- New tables: two-level categories with Polish names (ordered, hideable), expenses (amount in EUR, subcategory, date, note, paid by Konto wspólne/Patryk/Marlena, who entered it) with a change log and soft delete (Przywróć brings them back; deleted ones never count), and a monthly plan per subcategory, copied from the latest earlier month when a month is first opened.
- "+" › Wydatek adds an expense (quick chips, two-level picker); tapping an expense edits or deletes it. Pieniądze = **Budżet miesiąca** (plan vs spent, Zostało, "can still spend per day", tile month progress, "Edytuj plan", months back to the first with data and one ahead) | **Rozliczenie** (the old move screen, unchanged until step 6, with cards on phones).
- Monthly "Other" review: a folded "Inne w tym miesiącu" list of expenses in subcategories whose name starts with "Inne". Ustawienia › Kategorie adds, renames and hides subcategories.
- Starting category tree from DECISIONS.md.
- **Done when:** expenses can be added, edited and deleted from the phone by both partners; month totals are right (unit tests); the plan copies forward.

### 5 · Money B: income, tax setup, joint contributions
- All in Pieniądze › **Dochody i wpłaty**, the setup folded at the bottom ("Ustawienia dochodów"); the old Settings income tab is removed.
- Per-person tax setup with *valid from* (Patryk: ryczałt 12 %, paid in EUR, social ZUS 1,926.76 + health 830.58 PLN; Marlena: skala with year-to-date tax, optional costs, social ZUS paid typed monthly). New exact maths in `src/lib/money/income.ts`; the old `currency_converter.ts` engine is left for the old screens.
- Monthly gross income per person (in its own currency, EUR with a rate) → net; past months typed by hand; Warsaw net rent as joint income.
- Split setting (12-month average default / last month), from months before the month; "Zamknij miesiąc" freezes the split; suggested contributions = (plan − Warsaw net rent) × share, € ≈ PLN at the fixed rate until step 6.
- **Done when:** the net income for a sample month matches a hand calculation Patryk confirms; closing a month freezes its split.

### 6 · Money C: settle-up, NBP rate, opening balance
- Pieniądze › **Rozliczenie** rebuilt: every expense paid personally by Patryk or Marlena makes the other owe their share at the month's split (frozen when closed, live when open; a month without a split waits), netted into one balance; the old move screen and the code only it used are deleted.
- Daily NBP mid rate (public API, only dates sent, cached an hour) replaces the fixed rate in Dochody i wpłaty and Rozliczenie; "Stały kurs" removed; EUR income pre-filled with the rate of the working day before the month's last day.
- Amounts keep their own currency: the opening balance **Marlena owes Patryk 9,000 PLN** stays in PLN, paybacks ("Dodaj zwrot", "Wyrównaj", delete and Przywróć) are kept in the currency sent; the total converts at today's NBP rate.
- Paybacks and the opening balance are editable with a change history (who, when, old → new), added after Patryk's preview test (#134).
- **Done when:** the worked example (68 % / 32 %, IKEA €100 by Patryk, vet €50 by Marlena → Patryk owes Marlena €2) passes as a test; the opening balance shows 9,000 PLN; a 9,000 zł payback brings it to exactly 0.

### 7 · Money D: Excel import, export, bills, balance check
- The joint Excel budgets from 2024 up to the month before go-live are imported once by a script Patryk runs (`src/db/history_import.ts`, dry run by default) as monthly totals per subcategory in PLN, through the old→new mapping Patryk approved (#136); each month equals its Excel month sheet's SUMA to the grosz. The script also applies the agreed category changes (merges, Suplementy, hidden "– ogólnie" history subcategories). (The contributions history is no longer imported: step 5 lets Patryk type the last 12 months of income.)
- History months show read-only in zł on Budżet miesiąca and accept no Casita spending; a CSV of all spending (expenses and history) for Excel in Ustawienia.
- Regular bills in Ustawienia › Rachunki: fixed ones become expenses by themselves (once per month), variable ones show "Wpisz kwotę".
- Joint account balance typed by hand with the money paid in, showing the expected balance and the difference.
- Go-live target **2026-12-01** if Patryk's preview test passes in time, otherwise 2027-01-01.
- **Done when:** the imported totals per month equal the Excel sheet totals; a dry run of one month works on the preview; Money is ready to go live.

### 8 · Shopping
- Shared grocery list (free-text amount and shop, filter by the shops on the list, duplicate open names refused), "Kupione dziś" until midnight Valencia time, "Zwykłe produkty" (bought ≥ 3 times in 90 days, top 12), every grocery action works offline through a queue on the phone, refresh every 5 s while Zakupy is open; "+" › Do listy zakupów.
- "Zapisz te zakupy jako wydatek" → expense pre-filled with Jedzenie › Zakupy spożywcze and today's shops; Excel months show a clear refusal.
- Rzeczy do kupienia with price, link, priority and note; "Kupione" → one expense per thing (category picked by hand); the open total shows on Budżet miesiąca (not taken off Zostało).
- **Done when:** two phones see each other's changes within seconds; items added offline arrive after reconnecting.

### 9 · Calendar and shared to-dos
- Events (title, date, optional start time, for, note, repeat, reminder none / 1 h / 1 day / 7 days); shared to-dos (for, optional date, repeat, one-level checklist) replace the old Zadania screen. Repeats are weekly, monthly or yearly; ticking a repeating to-do moves it to its next date and unticks its checklist.
- Kalendarz shows events, dated open to-dos and bill due dates: a day-by-day agenda from today on the phone (overdue to-dos on top, "Następny miesiąc"), a month grid on the computer. "+" › Wydarzenie.
- One shared "Casita" webcal link for the whole household, each entry starting with who it is for: bills by name only (no amount) with an alarm at 09:00 the day before; dated to-dos at 09:00 that day; events with their chosen reminder. Papers and pet alarms moved to step 11.
- No move-task migration: Marlena's 2 open move tasks were not needed. The Todoist export is removed.
- **Done when:** the feed subscribed in Google Calendar shows events with reminders on both phones.

### 10 · Today screen
- The next 7 days (incl. planned ideas once step 13 exists), budget left, settle-up, shopping, next pet and Papers step, in the order chosen in step 2 (reorderable with arrows).
- Planned ideas come from `calendarEntries(sources, today, today + 6 days)` (kind `idea`); `page.tsx` already loads the ideas.
- Dziś is the start screen; the block order is kept per device; overdue to-dos and a count of undated ones join the week; each block reuses its section's code.
- **Done when:** every number on Today matches its section.

### 11 · Papers per person + Pets rework
- Papers tracked per person as procedures in tables `papers` and `paper_items` (seeded on an empty table: Patryk NIE ✓, bank ✓, padrón 2026-11-27 12:30 Junta Marítim, C/ Barraca 53, SIP; Marlena NIE, bank, padrón, SIP open); deadline, one appointment per row (date, time, address, link), note and an editable document checklist from templates (padrón, NIE Verde, SIP, bank, DGT; "Inna" empty); hint for Marlena to join Patryk's padrón. Stream cards, readiness chip, deadlines banner and expiry tracker removed; "Wydruk A4" on padrón, NIE, SIP, DGT; SEPA and the Spanish tax simulator under "Narzędzia".
- Pets: table `pets` (chip, rabies dates, booster) edited on Zwierzęta, Ustawienia › Pets removed; one editable flight date in `pet_travel`; 6 seeded steps counted from the flight (`days_from_flight`) on an empty table; rabies status with the reason when not valid; RIVIA moved to Zwierzęta (arrival starts at the flight); pet actions need sign-in. Cat care after the flight is left for later.
- Calendar and feed (moved from step 9): Papers appointments and deadlines (clay) and open pet steps (green) with alarms 7 days and 1 day before; the flight day (green) with an alarm the day before; a tap opens Dokumenty or Zwierzęta.
- **Done when:** Marlena's padrón can be planned with a pre-filled checklist; pet deadlines move when the flight date changes.

### 12 · Retire old tables and leftovers
- The app stops creating, seeding and reading 14 old tables: the relocation tables (`properties`, `viewings`, `neighborhoods`, `cargo_boxes`, `cargo_items`, `warsaw_apartment_items`, `transit_logs`, `transit_receipts`, `trip_plan`, `trip_overnight_stays`, `trip_checkins`), the old move tasks `milestones` (replaced in step 9), `relocation_expenses` and the whole `relocation_profile` (no screen read either). The Warsaw rent starting row uses fixed defaults.
- One-off script `src/db/retire_old_tables.ts` drops them: a dry run by default; `--write --backup <file>` only with a backup that restores and holds each table's live row count, all in one transaction. Order: preview database first, then a fresh Settings backup proven with `restore.ts` (empty Turso database and a local file database), then Patryk runs it on production.
- Leftovers: unused translation keys removed in both languages (1,651, incl. `nav.*`, unused `shared.*`, `runway`, `spanishTax.synced`); RIVIA step offices in Polish on the Polish screen and test-only RIVIA fields removed; padrón/NIE, SIP, DGT and SEPA printouts print blank lines instead of made-up personal data and say "Polonia"; `AGENTS.md` section detail moved to `docs/agents/sections.md` (Codex loads only 32 KB); Google Calendar reminders come from the Casita calendar's own notification setting (recorded in DECISIONS and the runbook).
- **Done when:** the backup is verified, production migrated, and the app runs without the old tables.

### 13 · Co robimy? (ideas, restaurants, films)
- Co robimy? has three shared lists under a mural hero: **Pomysły** (type jedzenie / targ / wycieczka / kultura / ruch with filter chips, "when or how often" as free text, place → Google Maps search or the pasted link, note, link, who added it), **Restauracje** (cuisine, area, optional price €–€€€, who wants to go; map search of name and area) and **Filmy** (cinema or VOD with an optional service, who wants to see it). Own tables `ideas`, `restaurants`, `films`; a backup with them restores.
- "Byliśmy" / "Obejrzane" store today's date and fold the entry into Zrobione / Odwiedzone / Obejrzane with a clay stamp; "Przywróć" brings it back. Both partners edit everything; a stale edit is refused; delete asks first and is permanent. Online only: the tab reloads when opened.
- "Zaplanuj" puts an idea on a day with an optional time ("Przesuń", "Odplanuj"); a done idea cannot be planned; a passed date stays until Byliśmy or Odplanuj. Planned ideas come first on Pomysły and join `calendarEntries()`: Kalendarz (a tap opens the idea) and the Casita feed as "[Razem]" with a reminder the day before. Today's next 7 days gets them in step 10; undated ideas never show there.
- "+" › "Pomysł, restauracja lub film" opens one sheet with a Pomysł / Restauracja / Film switch.
- **Done when:** both partners add, plan and tick off items from the phone; a planned idea appears in the calendar and on Today.

### 14 · Automatic backups
- Replaced the broken `.github/workflows/backup-cron.yml` (it crashed on every run, uploaded nothing and still showed green). Every day at 03:00 UTC `src/db/backup.ts` reads Turso with a read-only token (repo secrets `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`), copies every table with its exact table definitions, and saves one JSON file as a GitHub artifact kept 90 days. The run turns red when the copy fails, is empty, or cannot be uploaded.
- New `src/db/restore.ts` loads that file into a database with no tables, for a person to run (never an agent against production). The manual Settings download could not be restored with it until step 4 made it the same file.
- `docs/deployment-runbook.md` backup and restore steps rewritten. CI failure screenshots kept 7 days; the 6 old ones (918 MB) deleted.
- Still open at merge: GitHub kept refusing uploads ("artifact storage quota has been hit") although no private repo held artifacts any more, so no file had been uploaded yet; each daily run turns red until that clears.
- **Done when:** a scheduled run produces a backup file whose table counts match production, and a broken export turns the run red.

### 16 · Money F: real tax and own costs on income
- A ryczałt income entry in Dochody i wpłaty gets two optional fields in PLN: **"Podatek faktycznie zapłacony"** (the tax from the accountant's monthly email; it replaces the computed tax; empty = computed, 0 = a real 0; never pre-filled) and **"Koszty własne firmy"** (accountant, phone, internet; they lower the net, not the ryczałt tax; pre-filled from the previous entry).
- The net summary marks a typed tax "· wpisany" and shows "Koszty własne" when above 0. Skala is unchanged.
- New nullable column `money_income_entries.tax_paid_cents`, added at startup; ryczałt costs use the existing `costs_cents`. Undo: revert the PR (the old code never reads the column and ignores ryczałt costs).
- After merge, Patryk's income Dec 2025 – Nov 2026 is typed again with the real gross (4,800 €/month base), own costs and tax.
- **Done when:** with a typed tax and own costs, the net and the split match Patryk's real net; entries without them give the same net as before (unit tests).

## Workflow for each step

Each step runs in its own conversation (thread). The coordinating conversation starts it; Patryk answers the questions. Steps merge once CI passes, except Money steps 4–7 and 16, which Patryk tests first.

1. **Kick-off message** for the new conversation:
   > `/wpatryk-delivery` Step N of `docs/casita/ROADMAP.md`. Read `docs/casita/ROADMAP.md`, `docs/casita/DECISIONS.md` and `docs/casita/DESIGN.md` first.
2. **Settle open questions with the grilling skill** (the delivery skill starts it): one round at a time, each question with a recommended answer, until nothing in the step is left to guess. Any question Patryk does not cite or answer explicitly is accepted with the recommended answer; it is never asked again. New or changed decisions go into DECISIONS.md with a one-line *why*.
3. **Tickets with `/to-tickets`.** Once Patryk agrees with the plan summary, the agent runs `/to-tickets` itself: the step becomes one or more GitHub issues (label `casita`), each a thin end-to-end slice with its blocking issues and the step's *Done when* list as acceptance criteria. Issue numbers go into the Status table.
4. **Isolated branch.** Start from an up-to-date `origin/master` (`git fetch` first; the local checkout was once 77 commits behind) in a git worktree, branch `casita/step-N-<name>`.
5. **Tests first** for every calculation (money, tax, split, settle-up, import totals) with `/tdd`. UI follows `docs/casita/DESIGN.md` once step 2 is done.
6. **Verify.** `pnpm verify`, `pnpm test:e2e`, then a browser check on phone (390 px) and desktop (1440 px), in Polish and English (light only: Casita has no dark mode).
7. **Review** with `/code-review` against the issue, plus the `cyclomatic-complexity` skill and two outside reviews (GPT-6.2 Sol, Gemini 4 Neon); fix the findings. Steps 5–7 follow Patryk's `wpatryk-delivery` skill: one helper agent per ticket, using `ponytail`.
8. **Update every document** (list below) in the same PR.
9. **PR** with `/pr`: plain-language summary, evidence, merge danger. CI and the Vercel preview must pass.
10. **Merge when every CI check passes** (GitHub does not block a red merge here, so read the checks). Money steps 4–7 and 16 wait for Patryk to try them with real numbers on the Vercel preview and say merge.
11. **Close-out:** Status table → `done`, Ledger entry, close the issues, republish the roadmap page, delete the worktree, update the coordinating conversation.

### Documents every step updates

| Document | What to update |
|---|---|
| `docs/casita/ROADMAP.md` | Status table, the step's description if scope changed, a Ledger entry |
| `docs/casita/roadmap.html` + the published page | Same changes as ROADMAP.md, then republish to the same link |
| `docs/casita/DECISIONS.md` | New or changed decisions, each with its *why* |
| `AGENTS.md` + `docs/agents/sections.md` | Commands, architecture notes and invariants for added, changed or removed code (per-section detail goes in `sections.md`; keep `AGENTS.md` under 30 KB, Codex loads only 32 KB) |
| `CONTEXT.md` | Domain terms that were added, renamed or retired |
| `README.md` | What the app does, how to run it |
| `docs/casita/DESIGN.md` (from step 2) | Tokens, components and screen rules that changed |
| Memory (`casita-redesign`) | Only facts not in the repo (e.g. deadlines, people's preferences) |

A step is not `done` until all of these match the merged code.

### Rules for every step
- Keep pure calculations in `src/lib/` with unit tests; new features get **their own tables**.
- Startup migrations stay **additive**; anything destructive is a reviewed one-off script run by a person after a fresh backup that restores (like `src/db/retire_old_tables.ts`, step 12).
- Never put real amounts or personal data into the design draft or external services.
- Plain language in every summary to Patryk; commands and paths go in a separate technical section (AGENTS.md rule).
- GitHub CLI runs as `WPatryk` for this repository (`gh auth switch --user WPatryk`).

## Ledger

Short entries, newest last: what was finished, numbers that matter, deviations from DECISIONS.

- **2026-11-21 · Decisions agreed** (grilling Q1–Q81) → DECISIONS.md.
- **2026-11-21 · Backup** of production taken (`valencia-db-backup-2026-11-21.json`, 15 tables, counts verified). The live `pet_transit_steps` table is empty. The live EUR→PLN rate is 4.40.
- **2026-11-21 · huashu-design** reviewed and installed at `e1d3a59` (core is local only; cloud scripts need own keys and are not used).
- **2026-11-21 · Step 0** first built on a stale local `master` (`0b53209`, 77 commits behind GitHub); rebuilt on `origin/master` `96f5b40` (branch `feat/casita-cleanup`, PR #98). Git tag `relocation-final` moved to `96f5b40`. Phones lost their only route to Settings with the command palette, so the menu got a Settings button.
- **2026-11-21 · Roadmap page** published (private): https://claude.ai/artifact/FjR8q3HgcHxAiynPSgtNga — source `docs/casita/roadmap.html`; republish to the same link with the `url` parameter from other conversations.
- **2026-11-21 · Opening settle-up balance** fixed at Marlena owes Patryk 9,000 PLN (10,610 PLN − 1,610 PLN payback on 2026-11-14), from the household's notes.
- **2026-11-21 · Step 0 merged** (PR #98, a088ea7) after CI passed; steps 1 and 2 started in their own conversations.
- **2026-11-22 · Step 1** built as #99–#104 (PR #105, after GPT-6.2 Sol, Gemini 4 Neon, code and complexity reviews): trip code and the Leaflet map removed (~14,000 lines), cat checks from the 2026-12-30 flight, backup in Settings; default delivery workflow now lives in Patryk's `wpatryk-delivery` skill.
- **2026-11-22 · Step 2 design draft:** nine versions built in parallel by three model families from one brief and one sample-data file, compared on a private page with a per-person choice panel: https://claude.ai/artifact/25ozB3kQPYVHy5ohhxfVih. Azulejo (GPT-6.2 Sol) won; three designer passes followed; Po 1 (Claude Opus 5.5) chosen, light only. New "Co robimy?" section (ideas, restaurants, films) from Marlena's review → step 13. Phone and computer now equally important (replaces "phone first"). No app code changed, so local e2e/verify were skipped; PR CI still ran. Opus helpers hit the 5-hour usage limit once and were rerun.
- **2026-11-22 · Step 1 merged** (PR #105, ce405c0) after CI passed.
- **2026-11-22 · Step 2 merged** (PR #106, 4f62cb4).
- **2026-11-22 · Step 3** questions settled (Q1–Q17) and split into #107–#111. Pieniądze keeps the existing money screen until step 4 so settlement data is not lost; the CSP map hosts are removed here, not in step 12.
- **2026-11-22 · Step 3** built as #107–#111 (branch `casita/step-3-design-system-shell`), checked by four reviews (`/code-review`, cyclomatic complexity, GPT-6.2 Sol, Gemini 4 Neon) and their fixes: Azulejo tokens and fonts, the name Casita with new app icons, Ustawienia as its own section, a new app frame (phone tabs + menu, computer side menu, "+"), the old header, menus and €/zł switch removed (59 files, about 1,700 lines removed and 1,400 added). Unit tests 502, e2e 37 pass. Change to Q10: partner chips only on Zadania and Dokumenty (Pets never used the filter), and Pieniądze always shows the whole household. Offline caches renamed to `v2`, so pages must be opened online once more to work offline. Helpers hit the usage limit once and were rerun.
- **2026-11-22 · Step 3 merged** (PR #112) after CI passed; pre-merge production backup checked (23 expenses, split 72 %, same as 2026-11-21). Found: the GitHub backup job has never saved a file (see deployment runbook); backups are manual until it is fixed.
- **2026-11-22 · Plan change** (Patryk): Money has no fixed 2027-01-01 date any more; it goes live as soon as steps 4–7 are tested, from the 1st of that month. New step 14 fixes the automatic backups and comes next, before Money goes live and before step 12.
- **2026-11-23 · Step 14** built as #114–#115 (PR #116, after `/code-review`, GPT-6.2 Sol and Gemini 4 Neon reviews, twice): daily backup of every Turso table with a read-only token, a restore script that rebuilds the tables from the file, CI screenshots kept 7 days. Branch runs read production correctly (15 tables, 23 expenses); a wrong token turned the run red. Uploads still blocked by GitHub's storage quota, so the first uploaded file is checked after it clears. Merged after CI passed (Patryk agreed to merge before the first upload).
- **2026-11-23 · Step 4** questions settled (Q1–Q18) and built as #118, #120, #121, #122 and #119 (branch `casita/step-4-money-a`), checked by `/code-review`, cyclomatic complexity, GPT-6.2 Sol and Gemini 4 Neon, with their fixes (stale edits refused, no duplicate expense on a retry, plan copied for the opened month, shared formatting). Change to DECISIONS: "Dla drugiej osoby" dropped; every personal payment is shared. Unit tests 578, e2e 49 pass. Vercel previews now use their own Turso copy `vlc-housing-preview`, so test data never reaches the live database. The Settings backup download copies every table with its definitions (database column names), can be restored with `restore.ts`, and needs a signed-in partner (the calendar key no longer opens it).
- **2026-11-23 · Step 4 merged** (PR #123, bf17c09) after Patryk tested it with real numbers on the preview. Fixes from his test: "Zapisz plan" and "Anuluj" sit next to the Categories heading while editing, and the amount and plan fields accept only digits, spaces and one comma or dot with at most two decimals. Patryk confirmed that expenses paid personally count against the budget; step 6 settles them.
- **2026-11-23 · Step 5** questions settled (Q1–Q16) and built as #125, #126 and #127 (branch `casita/step-5-money-b`), checked by `/code-review`, cyclomatic complexity, GPT-6.2 Sol and Gemini 4 Neon, with their fixes (pet settings no longer overwrite the exchange rate, a saved income keeps its currency, tax form changes only from January, exact cents). Changes to DECISIONS: Patryk is paid in EUR; his 2,757.34 PLN ZUS is stored as social 1,926.76 + health 830.58; contributions = (plan − Warsaw net rent) × share at the fixed rate until step 6; step 7 no longer imports contributions (past income typed by hand). Unit tests 647, e2e 53 pass.
- **2026-11-23 · Step 5 merged** (PR #128) after Patryk tried it on the preview. Fix from his test: the "Ważne od" fields of tax setups and the Warsaw rent use a month picker instead of typed text. Marlena's skala tax of 0 in the first months is correct: the 3,600 zł reduction makes the first 30,000 zł of yearly income tax-free, counted from January, so every month from January must be typed. A report of the month arrows jumping one month the wrong way could not be reproduced locally; it will be fixed as a bug if it shows up in production.
- **2026-11-23 · Step 6** questions settled (Q1–Q11, Q12–Q15 after Patryk's preview test) and built as #129, #130, #131 and #134 (branch `casita/step-6-money-c`), checked by `/code-review`, cyclomatic complexity, GPT-6.2 Sol and Gemini 4 Neon, with their fixes. Changes to DECISIONS: settle-up keeps each amount in its own currency (the 9,000 zł opening balance stays in złoty; paybacks have no rate of their own); the worked example is now 68 % / 32 % → Patryk owes €2; the old move Rozliczenie and the landlord solvency printout are deleted (move costs stay in the database until step 12); paybacks and the opening balance are editable with a change history. The step 6 branch also contains the page-speed fix from PR #132.
- **2026-11-23 · Step 6 merged** (PR #133, 77f28af) after Patryk tested it with real numbers on the preview. From his test: paybacks and the opening balance became editable with a change history (#134), and the opening balance will be set again on Rozliczenie when Money goes live. The branch carried the page-speed fix from PR #132.
- **2026-11-24 · Step 7** questions settled and built as #136–#140 (branch `casita/step-7-money-d`), checked by `/code-review`, cyclomatic complexity, GPT-6.2 Sol and Gemini 4 Neon, with their fixes (Excel months refuse Casita spending, an import that read no months never wipes history, CSV text starting with `=` stays text, Pieniądze reloads on entry, balance-check deletes move their paid-in on). Excel history 2024-01..2026-10 matched every month sheet to 0,00 zł on a dry run (2024 80 332,04 zł, 2025 94 516,75 zł, 2026 to October 78 519,03 zł; 395 rows) and was loaded into the preview. Category changes: 4 renamed, 4 hidden, 3 added (incl. Suplementy). Unit tests 639, e2e 57 pass.
- **2026-11-24 · Step 7 merged** (PR #141, ca7eaab) after Patryk tested it on the preview. From his test: an automatic bill expense is marked "dodane automatycznie" only in its change history, and Patryk kept it that way; a new bill counts from its "Od" date, so a due day before it waits for the next month. Money is ready to go live from the 1st of a month: backup, import on production, then the opening balance, plan and bills (runbook "Excel History Import").
- **2026-11-25 · Step 9** questions settled (Q1–Q13) and built as #148–#150 (branch `casita/step-9-calendar`), checked by `/code-review`, cyclomatic complexity, GPT-6.2 Sol and Gemini 4 Neon, with their fixes (editing a repeating to-do keeps its repeat date, stale to-do and event edits are refused, the feed works before the app is first opened, calendar-file lines are folded as the standard requires). Changes to DECISIONS: weekly repeat added; bills in the feed by name only; Todoist export removed; no move-task migration; Papers and pet alarms moved to step 11. Unit tests 653, e2e 59 pass. Vercel previews sit behind the Vercel login, so Google cannot subscribe to a preview feed; the Google reminder test runs on production after merge. E2E on this PC used `E2E_PORT=3119` (step 8 holds 3117). One helper hit the usage limit and was rerun; work paused once at Patryk's request.
- **2026-11-25 · Step 9 merged** (PR #151, 98235dc) after CI passed. Last fix before merge: the calendar link in Ustawienia now carries the calendar key (it never did), so Google Calendar can subscribe straight from it. Still open: Patryk's Google reminder test on production; if Google ignores the feed's alarms, each phone sets the Casita calendar's default notifications once (runbook).
- **2026-11-25 · Step 8** questions settled (Q1–Q15, all as recommended) and built as #143–#147 (branch `casita/step-8-shopping`), run alongside step 9; paused once on 2026-11-24 for usage limits. Checked by `/code-review`, cyclomatic complexity, GPT-6.2 Sol and Gemini 4 Neon, with their fixes (one expense per thing to buy even after a failed link or from both phones, queued offline changes kept on a server error and sent from any screen, category picked by hand for a thing, Polish count labels, yesterday's items never shown or unticked). New tables `shopping_items` and `shopping_things`; a backup with them restores with `restore.ts`. `addExpenseAction` returns the saved id; the expense sheet takes a pre-filled draft. Unit tests 705, e2e 64 pass (after rebasing on step 9).
- **2026-11-25 · Step 8 merged** (PR #153, f866bf1) after CI passed. Rebased on step 9 first: the shopping actions now use the shared `signedInPartner()`. Today's shopping block comes with step 10.
- **2026-11-25 · Step 13** questions settled (Q1–Q19, all as recommended) and built as #155–#157 (branch `casita/step-13-co-robimy`), checked by `/code-review`, thermo-nuclear, cyclomatic complexity, Codex (GPT) and Gemini 4 Neon, with their fixes (the edit, done and delete steps shared by the three lists; no type casts in the idea sheet; a done idea can no longer be planned; the idea sheet keeps the version it opened with, so a refresh while it is open cannot overwrite the other partner's change; a link is shown only when it is a real http(s) link; ideas planned at the same time keep a fixed order; Zaplanuj checks sign-in before it looks at the idea). New tables `ideas`, `restaurants` and `films`; a backup with them restores with `restore.ts`. Planned ideas join `calendarEntries()`, so step 10 gets them for Today. Unit tests 738, e2e 72 pass. E2E on this PC used `E2E_PORT=3119`. The session paused once on the usage limit.
- **2026-11-25 · Step 13 merged** (PR #161, 8843024) after CI passed. Patryk merged it by hand: the global Claude settings deny `gh pr merge` for every repo, and T3's GitHub login cannot see this private repo. Today's planned-ideas block comes with step 10.
- **2026-11-25 · Step 11** questions settled (Q1–Q16, all as recommended) and built as #158–#160 (branch `casita/step-11-papers-pets`, PR #163), checked in review round 1 by `/code-review`, thermo-nuclear, cyclomatic complexity, Codex (GPT) and Gemini 4 Neon, with their fixes (Papers and pet sheets keep the version they opened with; a pet step saved from a screen loaded before the flight moved is refused; a vaccine after the flight is never valid; the RIVIA printout takes the arrival date and the real pet; no city dog register step for a cat; a pet step with an unknown owner shows as Both in the feed; dead Papers code deleted), and in round 2 by Codex and Gemini (the RIVIA owner lines print blank instead of sample data; the Turso startup test starts from a pre-step-11 database; a row deleted while its sheet is open is never re-added; "Booster Activo" only when the dates prove it; appointment links checked on read). Rounds 3–4: Gemini, and Claude Opus in place of Codex (out of usage); fixes: the SIP printout keeps typed input when closed, the RIVIA headline checks only the microchip and the padrón line is a reminder, a padrón-before-NIE test. New tables `papers`, `paper_items`, `pets`, `pet_travel` and column `pet_transit_steps.days_from_flight`; a backup with them restores with `restore.ts`. Merged master (with step 13) instead of rebasing. Unit tests 773, e2e 73 pass. Still open: the browser check and the Preview seed check (runbook); the SIP and padrón/NIE printouts still carry sample personal data (older code, step 12); the roadmap page could not be republished from this account.
- **2026-11-25 · Step 11 merged** (PR #163, 33323f9) after CI passed; Patryk merged it by hand. Browser check fixes before merge: the Ustawienia subtitle names only what is there, and the tax card no longer claims to use a saved ryczałt rate. Step 12 follow-ups: RIVIA office names in English on the Polish screen, sample personal data on the SIP and padrón/NIE printouts, the unused `spanishTax.synced` key. The Preview seed check was not reported back.
- **2026-11-25 · Step 10** questions settled (Q1–Q10, all as recommended) and built as #164, #166 and #165 (branch `casita/step-10-today`, PR #167): Dziś is the start screen with the next 7 days (overdue to-dos on top, undated ones counted), budget, settle-up, shopping and the next cat and Papers step, reorderable per device. Every block reuses its section's code (budget summary, settle-up balance, shopping list hook, Kalendarz agenda, Dokumenty order), so the numbers match. Checked by Gemini 4 Neon and Claude Opus (in place of Codex, out of usage) over three rounds, with their fixes: an Excel month shows "Wydano" in zł on Dziś too; the URL keeps `month` only on Pieniądze, so Dziś always shows the current month; the Papers row shows both its dates; the e2e journey waits for the page to load. Folded in: the to-do sheet keeps the version it opened with, and Rachunki shows the translated Excel-month refusal. Unit tests 787, e2e 74 pass. Codex reads only 32 KB of AGENTS.md (now 35 KB).
- **2026-11-25 · Step 10 merged** (PR #167, 96f2696) after CI passed; Patryk merged it by hand. The Google reminder test is still not reported.
- **2026-11-25 · Step 12** questions settled (Q1–Q12, all as recommended) and built as #168–#170 (branch `casita/step-12-retire-old`, PR #171): app stops creating, seeding and reading the 14 old move tables (`schema_drift` pins cleared to `[]`, Warsaw rent seeded from fixed defaults); one-off `src/db/retire_old_tables.ts` drops them in one transaction only with a backup that restores in memory and matches every existing table's live row count; 1,651 unused translation keys removed; RIVIA office names translated to Polish and test-only RIVIA fields removed; padrón, NIE, SIP, DGT and SEPA printouts leave personal and unknown bank fields as blank fill-in lines and say "Polonia"; `AGENTS.md` trimmed to 12.8 KB (`docs/agents/sections.md` holds per-section detail); Google Calendar reminder finding recorded in DECISIONS and the runbook (Google uses the Casita calendar's own notification setting). Checked by `/code-review`, thermo-nuclear, cyclomatic complexity, and cross-model dual reviews (Codex + Gemini rounds 1–3, Codex + Claude rounds 4–5, both CLEAR). Unit tests 766, e2e 74 pass. Preview drop, backup restore proof and production drop run after merge.
- **2026-11-25 · Step 12 merged and old tables dropped** (PR #171, 25449d5; #168–#170 closed): Patryk merged PR #171 after green CI and Vercel deployed. All 14 old tables dropped on `vlc-housing-preview` first (28 current tables kept; second run reported nothing left; post-drop backup restored cleanly). Patryk downloaded a fresh Settings backup (`valencia-db-backup-2026-11-25.json`, 42 tables, restored into a local SQLite file with exact counts), then ran `retire_old_tables.ts --write` on production (`vlc-housing-db`, `Dropped 14 tables.`). All 15 Casita roadmap steps (0–14) are now done.
- **2026-12-02 · Post-go-live fixes** (#172–#176, branch `casita/post-golive-fixes`, PR #177, merged 2026-12-02). Rozliczenie gets private purchases with the joint card and repayments to the joint account (new tables `money_joint_debts` and `money_joint_debt_changes`; one line per person, also on Dziś, never netted with the partner balance; counted in the balance check). Every edit panel closes on a click beside it or Esc and asks first only when something changed. Visible name La Casita (title, login, manifest, side menu, calendar feed name, export file names; feed UIDs unchanged), cache `v4`, and runbook steps for the new address `la-casita.vercel.app` (Patryk adds it after the merge; the old address keeps working). #172 (a saved plan not showing) was not reproduced, also not by Patryk on production; its e2e check stays. Review round 1 (code-review, thermo-nuclear, cyclomatic) moved the joint-account screens to `JointAccount.tsx` and shared the amount field and sheet-save code. Marlena's 19,77 € was already paid back, so nothing was entered on production. Unit tests 789, e2e 80 pass.
- **2026-12-05 · Step 16** added at Patryk's request and its questions settled (Q1–Q10, all as recommended): a ryczałt income entry gets "tax actually paid" and "own costs" in PLN, so the typed gross can be the real base and the net is the real net. Ryczałt only (the app has no liniowy; skala already has costs). Built as #182 (branch `casita/step-16-income-real-tax`), checked by `/code-review`, thermo-nuclear, cyclomatic complexity and the dual review (Codex + Gemini), with their fixes (the "wpisany" mark only on ryczałt, one costs field and row for both forms, a test that a ryczałt save keeps both values). The ryczałt base still rounds to whole złoty before 12 %. After merge, the Income history conversation retypes Patryk's 12 months with real numbers.
- **2026-12-05 · Step 16 merged** (PR #183, af931fc; #182 closed) after green CI and Patryk's preview test. Polish labels keep "(zł)". From the browser check: the tax amount stays on one line on a phone and the placeholder is "puste = wyliczony". Round 2 of the dual review used Claude Opus in place of Gemini (out of quota). Unit tests 793, e2e 80 pass. Next: the Income history conversation retypes Patryk's Dec 2025 – Nov 2026 income with the real gross, own costs and tax.
