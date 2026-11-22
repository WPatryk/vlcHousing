# Casita (vlcHousing)

A private household app for Patryk and Marlena in Valencia. It started as a Warsaw → Valencia moving planner; the move is done and the app is being rebuilt step by step into **Casita**, a daily-life app. The plan, the reasons behind it and the progress live in [`docs/casita/`](docs/casita/): [ROADMAP.md](docs/casita/ROADMAP.md) and [DECISIONS.md](docs/casita/DECISIONS.md).

## What the app does today

- **Dates and tasks** – the household task list with owners (Patryk, Marlena, Both), add/edit/done with undo, and a calendar feed subscription.
- **Money and budget (Runway)** – each partner's income after Polish tax and ZUS (ryczałt, 19% flat, tax scale or a flat net salary), Warsaw rent income, savings pots, logged expenses with the partners' split, and the "Documents for the landlord" solvency printout. Amounts can be shown in EUR or PLN.
- **Pet travel (Pets)** – the cats' vet and document steps, the pet pass printout and 24-hour vets. The rabies check counts to the cat flight on **2026-12-30** and the RIVIA registration to 30 days after it.
- **Life in Valencia (Papers)** – padrón and NIE appointments, SIP healthcare, a Spanish bank account and direct debits, RIVIA pet registration, document expiry dates, the Spanish tax simulator and the DGT car registration (counted from the padrón). Each helper has an A4 printout.
- **Settings** – two tabs, *Pets* and *Income and rent*, and a *Backup copy* card that downloads all saved data.
- **Everywhere** – Polish and English, sign-in with a PIN per partner, an offline banner when the phone loses connection, and a calendar feed (`webcal://`) for Google or Apple Calendar.

## Run it locally

Needs Node.js 20.19+ / 22.13+ / 24+ and pnpm **9.15.5** (pinned in `package.json`; turn it on with `corepack enable && corepack prepare pnpm@9.15.5 --activate`). Newer pnpm ignores the `pnpm.overrides` security fixes, so do not use it here.

```bash
pnpm install
cp .env.local.example .env.local   # then set SESSION_SECRET, APP_PIN_PATRYK, APP_PIN_MARLENA
pnpm db:seed                       # sample data in data/properties.db
pnpm dev                           # http://localhost:3000
```

Without `TURSO_DATABASE_URL` the app uses the local SQLite file `data/properties.db`.

## Check your changes

```bash
pnpm lint
pnpm typecheck
pnpm test        # unit tests (Vitest)
pnpm test:e2e    # browser tests (Playwright) on their own seeded copy in .e2e/
pnpm verify      # lint + unit tests + production build (no browser tests)
```

Pull requests run the same checks in GitHub Actions, including the browser tests.

## More

- [AGENTS.md](AGENTS.md) – commands, code layout and rules for anyone changing the code.
- [CONTEXT.md](CONTEXT.md) – the words the app uses and what they mean.
- [docs/language-guide.md](docs/language-guide.md) – how to write English and Polish text in the app.
- [docs/deployment-runbook.md](docs/deployment-runbook.md) – deploying to Vercel and Turso, backups.
