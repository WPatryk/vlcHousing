# Casita

A private household app for Patryk and Marlena, living in Valencia. It grew out of the Warsaw → Valencia moving planner and is being rebuilt into a daily-life app; the plan is in [`docs/casita/ROADMAP.md`](docs/casita/ROADMAP.md) and the reasons in [`docs/casita/DECISIONS.md`](docs/casita/DECISIONS.md).

Visible labels use the everyday words in [the language guide](docs/language-guide.md); the terms below name the domain ideas behind them.

## Language

### Household

**Partner**:
One of the two people who use the app, Patryk or Marlena. Tasks, documents and expenses belong to a partner or to **Both**.
_Avoid_: User, assignee

**Casita**:
The app's name (Spanish for "little house"), shown in the title, on the login page and on the phone's home screen.
_Avoid_: vlcHousing (repository name only), Valencia Atelier, Relocation Command Center

**Section / Sekcja**:
One area of the app: Dziś (Today), Pieniądze (Money), Zakupy (Shopping), Kalendarz (Calendar, with Zadania inside), Co robimy? (What's on?), Dokumenty (Documents), Zwierzęta (Pets), Ustawienia (Settings). Called a workspace or screen in code; Dziś, Zakupy, the calendar half and Co robimy? are placeholders until their steps.
_Avoid_: Tab, page, Runway, Dates and tasks, Life in Valencia

**Settings / Ustawienia**:
The section for the household profile, the app language, the calendar/Todoist exports and the backup copy.
_Avoid_: Settings window, wizard

**Household profile**:
The one saved record of pets, incomes, Warsaw rent and savings that Ustawienia edits.
_Avoid_: Move settings, config

**Backup copy / Kopia zapasowa**:
A download of every saved table as one JSON file, from the card at the bottom of Ustawienia.
_Avoid_: Diagnostics, app status

**Offline / Brak połączenia z internetem**:
The phone has no connection. Previously opened pages may still show; saving needs a connection.
_Avoid_: Cached, synced

### Tasks

**Task**:
A dated household to-do with an owner and a stage, shown in Kalendarz › Zadania and in the calendar feed.
_Avoid_: Milestone (code name only), ticket

**Calendar feed**:
A `webcal://` subscription the partner's calendar app refreshes on its own schedule; one-way, the app never reads the calendar back.
_Avoid_: Calendar sync

### Money

**Take-home income / Dochód na rękę**:
A partner's monthly income after Polish tax, health contribution and ZUS, under one of: ryczałt, 19% flat tax, the tax scale (skala), or a flat net salary.
_Avoid_: Salary, net pay

**Warsaw rent income**:
What the Warsaw flat earns each month after Polish ryczałt tax; counts as household income.
_Avoid_: Passive income

**Expense split**:
How a shared expense is divided between the partners, by a chosen ratio or by income share, giving who owes whom.
_Avoid_: Settle-up (the new Money rule from step 6)

**Documents for the landlord / Dokumenty dla wynajmującego**:
A Spanish solvency printout of household income and savings for a landlord or *Seguro de Impago* insurer. Rent as a share of income is an estimate, not an insurer decision.
_Avoid_: Approval, verified income

### Pets

**Cat flight date**:
The booked day the cat flies to Valencia with Marlena, 2026-12-30. The rabies check counts to it and RIVIA registration is due 30 days after it.
_Avoid_: Move date, arrival date, countdown

**Pet step / Krok dla zwierząt**:
The household's own vet, document or travel step for a pet; names, notes and rules stay as saved.

**RIVIA registration**:
Entering a pet in the Valencian animal register through a vet, due within 30 days of the pet's arrival.

### Papers

**Papers**:
The Spanish paperwork helpers in Dokumenty: padrón, NIE (EX-18), SIP healthcare, bank and direct debits, RIVIA, DGT car registration, document expiry dates and the Spanish tax simulator. Each gives an A4 printout.
_Avoid_: Bureaucracy, landing

**Padrón**:
Registration at the Valencia town hall address; other papers (SIP, DGT) count from it.
_Avoid_: Empadronamiento in labels (use it only to explain once)

**Modelo 06 exemption**:
Removes the Spanish registration tax (IEDMT) only when filed within 60 days of the padrón, after at least 6 months of owning the car and 12 months living outside Spain.
