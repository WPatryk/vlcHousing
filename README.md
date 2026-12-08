# La Casita (vlcHousing)

A private household app for Patryk and Marlena in Valencia. It started as a Warsaw → Valencia moving planner; the move is done and the app is being rebuilt step by step into **La Casita**, a daily-life app. The plan, the reasons behind it and the progress live in [`docs/casita/`](docs/casita/): [ROADMAP.md](docs/casita/ROADMAP.md) and [DECISIONS.md](docs/casita/DECISIONS.md).

## What the app does today

The app is called **La Casita** and uses the Azulejo look (light only). Phones get bottom tabs (Dziś, Pieniądze, Zakupy, Kalendarz, Co robimy?) and a top-right menu (Dokumenty, Zwierzęta, Ustawienia); computers get a side menu. The app opens on Dziś.

- **Dziś (Today)** – the start screen: the next 7 days (overdue and undated to-dos too), what is left of this month's budget, the settle-up balance, the shopping list and the next cat and Papers step. Each block shows the same numbers as its own section; arrows reorder the blocks, and each phone or computer keeps its own order.

- **Kalendarz (Calendar)** – events added from "+" › Wydarzenie (date, optional time, for whom, note, weekly/monthly/yearly repeat, a reminder), dated to-dos, bill due dates, planned ideas, Papers appointments and deadlines, pet steps and the cat flight; a day-by-day list on the phone with overdue to-dos on top, a month grid on the computer; partner chips filter it.
- **Zadania (To-dos)** – shared to-dos for Patryk, Marlena or both, with an optional date, a repeat and a checklist; ticking a repeating one moves it to its next date.
- **Pieniądze (Money)** – three views, always for the whole household:
  - *Budżet miesiąca*: shared expenses added from "+" › Wydatek (amount in €, category, date, note, who paid), edited, deleted and restored, each change kept in a change log; "Zeskanuj paragon" reads a photo of a € receipt with Google's Gemini into a review screen (price, category and a "personal" tick per line), and Zapisz saves one expense per category plus, when the joint account paid, what each person owes it for their personal items (the photo is not kept); a monthly plan per category, copied forward to each new month; plan vs spent, what is left and how much can still be spent per day; a folded list of "Inne" expenses to review each month; regular bills (fixed ones added by themselves, variable ones as "Rachunki do wpisania"); the months before La Casita shown read-only in zł from the household's Excel budgets.
  - *Dochody i wpłaty*: each partner's monthly gross income (Patryk in €, Marlena in zł) turned into exact net income after ZUS, health contribution and Polish tax (ryczałt, or skala counted from January); a ryczałt month can take the tax actually paid and own company costs; each partner's share of income; the Warsaw rent; the suggested payment into the joint account for the month (€ ≈ zł); the real payments into the joint account (€, date, who, for which month), each person's "paid · still to pay" against the suggestion, editable with a change history; the Warsaw rent Patryk forwards (zł with its rate, "Najem Warszawa"), shown against the month's expected net rent and never counted as his share; "Zamknij miesiąc" freezes the month's split. Amounts in € ≈ zł use the daily NBP rate. Tax setups, rent and the split choice sit in a folded section at the bottom, followed by "Saldo konta wspólnego": the joint account balance typed by hand, with the difference from what the app expects ("paid in" is contributions and the forwarded Warsaw rent, pre-filled from the recorded payments, or with none recorded from the suggestions plus the expected rent; private joint-card purchases and their repayments count by themselves).
  - *Rozliczenie*: who owes whom. Every expense one partner paid personally makes the other owe their share at that month's split; the 9,000 zł opening balance and paybacks ("Dodaj zwrot", "Wyrównaj") are kept in their own currency and can be edited, with a history of who changed what and when; the total shows as € ≈ zł at today's NBP rate. Private purchases with the joint card and their repayments ("Oddane na konto wspólne", with "Wyrównaj") show as a separate line per person of what they owe the joint account, also on Dziś.
- **Zakupy (Shopping)** – one shared grocery list (name, amount, shop; filter by shop) that refreshes every few seconds and works offline; ticked items stay under "Kupione dziś" until midnight; "Zwykłe produkty" put often-bought items back with one tap; "Zapisz te zakupy jako wydatek" saves the shop as a groceries expense. "Rzeczy do kupienia" lists bigger planned purchases (price, link, priority); "Kupione" saves one as an expense, and their total shows on Budżet miesiąca.
- **Co robimy? (What's on?)** – three shared lists, added from "+" › Pomysł, restauracja lub film: *Pomysły* (things to do together, by type, with a place that opens Google Maps), *Restauracje* to try and *Filmy* to watch. "Zaplanuj" puts an idea on a day, so it shows in Kalendarz and the calendar feed; "Byliśmy" / "Obejrzane" move an entry to a folded done list, and "Przywróć" brings it back. Needs a connection.
- **Zwierzęta (Pets)** – the cat flight date (first set to **2026-12-30**, editable); each pet's microchip and rabies vaccine dates with a check whether the vaccine is valid on the flight day (and why not); the vet, document and travel steps, whose dates move with the flight unless typed by hand; the RIVIA registration window (30 days from arrival); the pet travel papers printout per pet (English) and 24-hour vets.
- **Dokumenty (Papers)** – Spanish paperwork per person ("sprawy"): each has who it is for, an optional deadline, an optional appointment (date, time, address that opens Google Maps, link), a note and a document checklist. Templates for padrón, NIE Verde, SIP, a bank account and DGT car registration fill the checklist; "Wydruk A4" opens the printout for padrón, NIE, SIP and DGT. Partner chips filter it; "Narzędzia" holds SEPA direct debits and the Spanish tax simulator.
- **Ustawienia (Settings)** – *Kategorie* (add, rename and hide spending categories) and *Rachunki* (regular bills) tabs, the app language, the calendar feed link, and a *Backup copy* card that downloads all saved data in a file that can be restored, plus a CSV of all spending for Excel.
- **Everywhere** – Polish and English, sign-in with a PIN per partner, an offline banner when the phone loses connection, and one shared "La Casita" calendar feed (`webcal://`) for Google or Apple Calendar with events, dated to-dos, bills, planned ideas, Papers appointments and deadlines, pet steps and the cat flight, each with one or two alarms.

## Run it locally

Needs Node.js 20.19+ / 22.13+ / 24+ and pnpm **9.15.5** (pinned in `package.json`; turn it on with `corepack enable && corepack prepare pnpm@9.15.5 --activate`). Newer pnpm ignores the `pnpm.overrides` security fixes, so do not use it here.

```bash
pnpm install
cp .env.local.example .env.local   # then set SESSION_SECRET, APP_PIN_PATRYK, APP_PIN_MARLENA
pnpm dev                           # http://localhost:3000; creates the tables and starting rows in data/properties.db
```

Without `TURSO_DATABASE_URL` the app uses the local SQLite file `data/properties.db`.
Without `GEMINI_API_KEY` the receipt button is hidden; everything else works. The key must come from a paid Google AI Studio project ([runbook](docs/deployment-runbook.md#-receipt-scanning-gemini-key)).

## Check your changes

```bash
pnpm lint
pnpm typecheck
pnpm test        # unit tests (Vitest)
pnpm test:e2e    # browser tests (Playwright) on their own seeded copy in .e2e/
                 # if Docker holds port 3000: E2E_PORT=3100 pnpm test:e2e
pnpm verify      # lint + unit tests + production build (no browser tests)
```

Pull requests run the same checks in GitHub Actions, including the browser tests.

## More

- [AGENTS.md](AGENTS.md) – commands, code layout and rules for anyone changing the code.
- [CONTEXT.md](CONTEXT.md) – the words the app uses and what they mean.
- [docs/language-guide.md](docs/language-guide.md) – how to write English and Polish text in the app.
- [docs/deployment-runbook.md](docs/deployment-runbook.md) – deploying to Vercel and Turso, backups.
