# La Casita

A private household app for Patryk and Marlena, living in Valencia. It grew out of the Warsaw → Valencia moving planner and is being rebuilt into a daily-life app; the plan is in [`docs/casita/ROADMAP.md`](docs/casita/ROADMAP.md) and the reasons in [`docs/casita/DECISIONS.md`](docs/casita/DECISIONS.md).

Visible labels use the everyday words in [the language guide](docs/language-guide.md); the terms below name the domain ideas behind them.

## Language

### Household

**Partner**:
One of the two people who use the app, Patryk or Marlena. To-dos, events, documents and expenses belong to a partner or to **Both**.
_Avoid_: User, assignee

**La Casita**:
The app's name (Spanish for "the little house"), shown in the title, on the login page, on the phone's home screen, in the calendar feed and in export file names. "Casita" stays as the short name in code and docs.
_Avoid_: vlcHousing (repository name only), Valencia Atelier, Relocation Command Center

**Section / Sekcja**:
One area of the app: Dziś (Today), Pieniądze (Money), Zakupy (Shopping), Kalendarz (Calendar, with Zadania inside), Co robimy? (What's on?), Dokumenty (Documents), Zwierzęta (Pets), Ustawienia (Settings). Called a workspace or screen in code; Dziś is the start screen.
_Avoid_: Tab, page, Runway, Dates and tasks, Life in Valencia

**Settings / Ustawienia**:
The section for categories, bills, the app language, the calendar feed and the backup copy. Pets are edited on Zwierzęta.
_Avoid_: Settings window, wizard

**Backup copy / Kopia zapasowa**:
A download of every saved table with its table definitions as one JSON file, from the card at the bottom of Ustawienia, for signed-in partners only. It can be restored like the daily backup file.
_Avoid_: Diagnostics, app status

**Offline / Brak połączenia z internetem**:
The phone has no connection. Previously opened pages may still show; saving needs a connection.
_Avoid_: Cached, synced

### Calendar and to-dos

**To-do / Zadanie**:
A shared household job in Kalendarz › Zadania: for Patryk, Marlena or Both, an optional date, an optional repeat (needs a date) and a one-level checklist. Dated open to-dos show in Kalendarz and the calendar feed. Ticking a repeating one moves it to its next date and unticks its checklist.
_Avoid_: Task (old screen), milestone (the old move tasks, no longer shown), ticket

**Event / Wydarzenie**:
Something on a calendar day: title, date, optional start time (1 hour long), for whom, note, repeat and a reminder (none, 1 hour, 1 day or 7 days before). Added from "+" › Wydarzenie.
_Avoid_: Appointment (Papers appointments are their own thing), meeting

**Repeat / Powtarzanie**:
Weekly, monthly or yearly, always counted from the date first picked, so the 31st comes back after a short month and 29 February in leap years.
_Avoid_: Recurrence, cycle

**Calendar feed**:
One `webcal://` subscription called "La Casita" for the whole household, which the partner's calendar app refreshes on its own schedule: events, dated open to-dos, bill due dates (name only), planned ideas, open Papers appointments and deadlines, open dated pet steps and the cat flight day, each starting with who it is for, with one or two alarms. One-way: the app never reads the calendar back. The Todoist export was retired in step 9.
_Avoid_: Calendar sync, per-partner feed

### Money

**Category / Kategoria**:
A two-level spending category: a group (Jedzenie, Dom, …) holding subcategories (Zakupy spożywcze, Czynsz, …). Expenses and the plan use subcategories. Names are stored in Polish as the partners typed them, never translated.
_Avoid_: Tag, type

**Hidden category / Ukryta kategoria**:
A subcategory taken out of the picker and the quick chips; its past expenses still show and count.
_Avoid_: Deleted category, archived

**Expense / Wydatek**:
One shared payment: amount in EUR, subcategory, date, note, who paid (Konto wspólne, Patryk or Marlena) and who entered it. A payment by Patryk or Marlena is always shared; there is no "for the other person".
_Avoid_: Transaction, cost (the old move costs, dropped by step 12's script)

**Change log / Historia zmian**:
One row per add, edit, delete or restore of an expense: who, when, and the old and new values. An edit keeps only the fields that changed; an edit that changes nothing writes no row. Shown at the bottom of the expense sheet.
_Avoid_: Audit trail, history (alone)

**Deleted expense / Usunięty wydatek**:
An expense that was deleted but kept; "Przywróć" brings it back. It never counts in any total.
_Avoid_: Removed, archived

**Monthly plan / Plan**:
The amount planned per subcategory for one month; group and month totals are sums.
_Avoid_: Budget (the whole month view), limit

**Plan copy-forward**:
The first time a month is opened it gets its own copy of the latest earlier month's plan (0 when there is none); later edits to an earlier month do not change it.
_Avoid_: Rollover (money left over is not carried)

**Left / Zostało**:
Plan minus spent, for the month, a group or a subcategory. Below zero the month shows "Przekroczono o X €".
_Avoid_: Balance, remaining budget

**Per-day amount / Możesz jeszcze wydać dziennie**:
What is left divided by the days left in the month, today included; only for the current month (a future month uses all its days).
_Avoid_: Daily limit

**"Other" review / Inne w tym miesiącu**:
A folded list of the month's expenses in subcategories whose name starts with "Inne" (any case), read to find missing categories. Renaming such a subcategory takes it out of the review.
_Avoid_: Uncategorised

**Tax setup / Ustawienia podatkowe**:
How one partner is taxed from a *valid from* month on: ryczałt or skala, the currency they are paid in, and the ZUS and health amounts. The month uses the latest setup that started on or before it; the tax form can change only from January.
_Avoid_: Tax profile, regime

**Income entry / Dochód miesiąca**:
One partner's gross income for one month, in the currency it was typed in (EUR with its exchange rate, or PLN), plus business costs and the ZUS total paid under skala (the social part is worked out from it), or own costs and the tax actually paid under ryczałt.
_Avoid_: Salary, invoice

**Net income / Dochód netto**:
An income entry after ZUS (social + health, shown as one line), tax and costs, in PLN (≈ € at the latest NBP rate). Skala tax counts from January of the same year. A ryczałt month uses the *tax actually paid* when it was typed (marked "wpisany"), otherwise the computed tax.
_Avoid_: Take-home pay, salary

**Warsaw net rent / Najem w Warszawie netto**:
Rent minus the building fee and 8.5 % ryczałt tax, from the latest rent row valid that month. It is joint income: it lowers what both partners pay in. Below zero (empty flat) it raises it.
_Avoid_: Passive income, Warsaw rent income

**Split / Podział**:
Each partner's share of net income for a month, from the months before it where both have income: the 12-month average (default) or only the last month (the *split basis*).
_Avoid_: Ratio, Expense split

**Suggested contribution / Sugerowana wpłata**:
What each partner should pay into the joint account for a month: (plan − Warsaw net rent) × their share, shown as "€X ≈ Y PLN".
_Avoid_: Transfer, deposit

**Contribution payment / Wpłata**:
One real payment into the joint account: the € that arrived, the date, who paid, the month it is for and a note. The month's payments per person are compared with their suggested contribution: "wpłacono X · zostało Y", "nadpłata Y", or "✓ wpłacone" when less than €1 off. No carry-over between months.
_Avoid_: Payback (that one goes to the other partner), repayment (that one pays back a joint-card purchase), deposit

**Forwarded Warsaw rent / Najem Warszawa**:
The Warsaw net rent Patryk forwards from his Polish account to the joint account, typed in zł with its rate; the € that arrived is zł ÷ rate. It is a contribution payment marked as rent, so it never counts toward Patryk's or Marlena's share. Each month shows it against the expected net rent: "przekazano X zł z Y zł · brakuje Z zł", "nadwyżka Z zł", or "✓ przekazano" when less than 1 zł off.
_Avoid_: Patryk's payment, rent income (that is the rent row itself)

**Closed month / Zamknięty miesiąc**:
A month whose split was frozen with "Zamknij miesiąc"; later income or setting changes do not move it. "Otwórz ponownie" unfreezes it. Plan, rent and rate still follow their current values.
_Avoid_: Locked, archived

**Settle-up / Rozliczenie**:
Who owes whom: every expense one partner paid personally makes the other owe their share at that month's split, plus the opening balance, minus paybacks. Each amount stays in its own currency; the total is shown as "€X ≈ Y zł" at today's NBP rate.
_Avoid_: Expense split, debt list

**Opening balance / Saldo początkowe**:
The move debt agreed before Casita: Marlena owes Patryk 9,000 zł (2026-11-14). Kept in its own currency; editable on Rozliczenie (set again at go-live), with its changes in the history.
_Avoid_: Move costs, starting debt

**Payback / Zwrot**:
Money one partner sends the other to lower the balance, recorded in the currency sent with no rate of its own. Editable, deletable and restorable, with a change history. "Wyrównaj" fills the whole balance in złoty at today's rate.
_Avoid_: Transfer, repayment

**Joint-account debt / Prywatne z konta wspólnego**:
A personal purchase one partner paid with the joint card, in €. That partner now owes the joint account, shown as one line per person ("Marlena oddaje na konto wspólne: 19,77 €") on Rozliczenie and Dziś. Not an expense: no budget, category, contribution or settle-up effect, and never netted with the balance between the partners. Editable, deletable and restorable, with a change history.
_Avoid_: Personal expense (that one is split between the partners), loan

**Joint-account repayment / Oddane na konto wspólne**:
Money a partner puts back into the joint account to pay off joint-account debts, in € only. "Wyrównaj" fills the whole amount that person owes. Paying more than owed hides the line; the extra stays in the total and offsets that person's later purchases.
_Avoid_: Payback (that one goes to the other partner), contribution

**Receipt scan / Zeskanuj paragon**:
A photo of a shop receipt read by Gemini into a list of lines (receipt text, short translation, price after discounts, suggested subcategory), with the shop, date and total. Only € receipts. The photo is shrunk on the phone and never stored. Nothing is saved by the scan itself.
_Avoid_: OCR, import, upload

**Receipt review / Sprawdź paragon**:
The screen after a scan where a partner checks each line (price, subcategory, a "Prywatne" tick for Patryk or Marlena, Usuń), the date, the shop and who paid (Konto wspólne by default), with the sum of the lines against the receipt total.
_Avoid_: Draft expense, preview

**Receipt save / Zapisz paragon**:
Saving a reviewed receipt: one expense per subcategory from the shared lines (note = shop) and, when Konto wspólne paid, one joint-account debt per person from their personal lines. Personal lines paid by a partner are not logged. All or nothing, and a second press never saves twice. Line items are not kept.
_Avoid_: Receipt (as a stored record), split receipt

**Lost answer / Brak odpowiedzi**:
A save whose call failed or got no answer, so it may have gone through. The form keeps what was typed and asks to check the list before pressing Zapisz again; that retry never adds twice. Different from a refusal, which says why nothing was saved.
_Avoid_: Error, failed save

**Excel history / Historia z Excela**:
Monthly spending totals per subcategory, in złoty, from the household's joint Excel budgets (2024 up to the month before Money went live), mapped from the old categories to the new tree. Read-only; never counts in the plan, Zostało, settle-up or contributions. A month in that range is a **history month** and accepts no Casita expenses.
_Avoid_: Imported expenses, archive

**Bill / Rachunek**:
A regular payment set up in Ustawienia › Rachunki, monthly or yearly on a day. A **fixed bill** has an amount in € and becomes an expense by itself on its due date; a **variable bill** has no amount and shows "Wpisz kwotę" in "Rachunki do wpisania" until its expense is saved. One expense per bill per month (per year for yearly bills).
_Avoid_: Subscription (a subcategory), standing order, recurring expense

**Balance check / Sprawdzenie salda**:
The joint account balance typed by hand on a date, with the money paid in since the previous check. Casita shows the expected balance (previous balance + paid in − logged joint-account spending − joint-account debts + joint-account repayments, all in between) and the difference, so a forgotten expense stands out. "Paid in" means contributions and forwarded Warsaw rent: repayments are already counted from Rozliczenie, so they are not typed in twice. "Paid in" is pre-filled with the contribution payments dated after the previous check, or, when none were recorded, with the suggested contributions plus the expected Warsaw net rent in €. The first check is only a starting point.
_Avoid_: Bank sync, reconciliation

**NBP rate / Kurs NBP**:
The National Bank of Poland's daily EUR mid rate (table A), the last one published on or before a day. Replaced the fixed rate ("stały kurs") in step 6.
_Avoid_: Fixed rate, stały kurs, exchange rate setting

### Shopping

**Grocery item / Produkt**:
One line on the shared grocery list: a name, an optional amount as free text ("2 szt.", "1 kg") and an optional shop. A name already open on the list cannot be added twice.
_Avoid_: Product, entry

**Shop / Sklep**:
Free text on a grocery item (Mercadona, Lidl, …), suggested from shops used before; the list can be filtered by the shops on it. Not a managed list.
_Avoid_: Store, vendor

**Bought today / Kupione dziś**:
Ticked grocery items, shown until midnight Valencia time, then gone from the list. They stay in the database and feed the usual items.
_Avoid_: Done, archive

**Usual items / Zwykłe produkty**:
Names bought at least 3 times in the last 90 days (top 12), worked out from history; one tap puts one back on the list.
_Avoid_: Favourites, templates

**Outbox / Kolejka**:
The grocery-list changes waiting on the phone while it is offline; they are sent in order when the connection comes back.
_Avoid_: Sync, cache

**Thing to buy / Rzecz do kupienia**:
A bigger planned purchase with an estimated price in €, optional link, priority (wysoki / średni / niski) and note. "Kupione" saves it as an expense; the open ones add up to the planned total shown on Budżet miesiąca (information only, not taken off Zostało).
_Avoid_: Wishlist, grocery item

### Co robimy?

**Idea / Pomysł**:
Something to do together: a title, a type (jedzenie, targ, wycieczka, kultura, ruch), "when or how often" as free text, a place (opens Google Maps, or the pasted link), a note and an optional link. The card shows who added it. Only ideas can be planned.
_Avoid_: Activity, event (an event is a calendar entry)

**Restaurant / Restauracja**:
A place to try: name, cuisine, area, price € to €€€ (optional), who wants to go (Patryk, Marlena or Both) and a note. The map link searches the name and area.
_Avoid_: Venue, booking

**Film**:
A film to watch: title, cinema or VOD, an optional VOD service, who wants to see it and a note.
_Avoid_: Movie, show

**Plan an idea / Zaplanuj**:
Puts an idea on a day, with an optional start time. A planned idea shows in Kalendarz and the calendar feed as "[Razem]" with a reminder the day before, and comes first on Pomysły. A date that has passed stays until Byliśmy or Odplanuj.
_Avoid_: Schedule, event, Monthly plan (Money)

**Move / Przesuń**:
Changes the day or time of a planned idea.

**Unplan / Odplanuj**:
Takes an idea off the calendar; it stays on Pomysły.

**Been / Byliśmy, Watched / Obejrzane**:
Marks an idea or restaurant (Byliśmy) or a film (Obejrzane) as done with today's date. A planned idea loses its date.
_Avoid_: Done, archive

**Done list / Zrobione, Odwiedzone, Obejrzane**:
The folded list of done ideas (Zrobione), restaurants (Odwiedzone) or films (Obejrzane), newest done first, each with a round clay stamp and the date. The type chips do not filter it.
_Avoid_: History, archive

**Restore / Przywróć** (Co robimy?):
Moves a done entry back to its open list; it can then be edited, planned or deleted. Deleting an entry is permanent.
_Avoid_: Undo

### Pets

**Cat flight / Lot z kotem**:
The day the cat flies to Valencia with Marlena, first booked for 2026-12-30 and edited on Zwierzęta. Seeded pet steps, the rabies validity and the RIVIA arrival date count from it; it shows in Kalendarz and the calendar feed for both partners.
_Avoid_: Move date, arrival date, countdown

**Pet / Zwierzę**:
A household animal with its name, microchip number and date, rabies vaccine date, the date the vaccine is valid until, and whether that vaccine was a booster.
_Avoid_: Pet profile, Milo (old sample data)

**Pet step / Krok dla zwierząt**:
The household's own vet, document or travel step for a pet; names, notes and rules stay as saved. Open dated steps show in Kalendarz and the calendar feed.

**Step counted from the flight / Termin liczony od lotu**:
A pet step whose date is a fixed number of days before or after the cat flight (microchip, rabies vaccine, passport, carrier, vet check, RIVIA), so it moves when the flight moves. Typing a different date makes it a step with its own date, which stays put.
_Avoid_: Deadline (Papers), due date

**Rabies validity / Ważność szczepienia**:
Whether the rabies vaccine is valid on the flight day: the chip went in on or before the vaccine, the vaccine is on or before the flight, 21 days have passed since a first vaccine (a booster needs no wait) and the vaccine is still valid on the flight day. Otherwise the screen says why; missing dates show "Brak danych".
_Avoid_: Compliance, ready to travel

**RIVIA registration**:
Entering a pet in the Valencian animal register through a vet, due within 30 days of the pet's arrival. For a cat it is the only registration; the city register is for dogs.

### Papers

**Papers / Dokumenty**:
The section that tracks Spanish paperwork as procedures per person, with A4 printouts for padrón, NIE, SIP and DGT, and a folded Narzędzia (tools: SEPA direct debits and the Spanish tax simulator).
_Avoid_: Bureaucracy, landing, stream

**Procedure / Sprawa**:
One piece of paperwork for Patryk, Marlena or Both: a name, open or done (with the done date), an optional deadline, an optional appointment, a note and a document list. Starts from a template (padrón, NIE Verde, SIP, bank, DGT) or "Inna" (empty list).
_Avoid_: Stream, task, ticket

**Deadline / Termin**:
The last day a procedure must be done by; shown all day in Kalendarz with alarms a week and a day before, and marked "Po terminie" once passed.
_Avoid_: Appointment, due date (pets)

**Appointment / Wizyta**:
The one visit booked for a procedure: date, optional time, address (opens Google Maps) and link. A second visit is a new procedure. Shown in Kalendarz with alarms a week and a day before.
_Avoid_: Cita (Spanish only when quoting), event (calendar entries added by hand)

**Document list / Dokumenty do zabrania**:
The procedure's one-level checklist of what to bring, copied from its template and then edited freely.
_Avoid_: Requirements, checklist template

**Padrón**:
Registration at the Valencia town hall address; other papers (SIP, DGT) count from it. A partner without their own padrón appointment can ask to join the other's.
_Avoid_: Empadronamiento in labels (use it only to explain once)

**Modelo 06 exemption**:
Removes the Spanish registration tax (IEDMT) only when filed within 60 days of the padrón, after at least 6 months of owning the car and 12 months living outside Spain.
