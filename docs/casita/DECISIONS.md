# Casita decisions record

> Source of truth for *what* Casita is and *why*. The step order, status and workflow live in [ROADMAP.md](ROADMAP.md).

## From relocation planner to daily-life app

Agreed with Patryk on 2026-11-21 (grilling session, decisions Q1–Q81). The move is done; the app now serves daily life for Patryk and Marlena in Valencia. The cat is still in Poland and moves at the end of December 2026.

## Why: the reasoning behind the key decisions

Short reasons, so later steps can tell a firm rule from a guess. Q-numbers refer to the grilling session of 2026-11-21.

| Decision | Why |
|---|---|
| **Rebuild this app, not a new one** (Q61) | Login, the database (local + Turso), deployment, CI, offline mode, two languages, the Polish tax engine, the calendar feed, Papers and Pets already work. Money, Shopping and Calendar are new code either way, so a fresh start would only throw away working infrastructure. New parts get their own tables to avoid inheriting move-specific shapes. |
| **Remove the move sections completely** (Q2) | Hidden code still has to be kept compiling and tested on every change; the old version stays in git (`relocation-final`) and the data in the database and the backup. |
| **Old tables stay until step 12** (Q3) | Deleting data cannot be undone; dropping tables gets its own reviewed step with a fresh backup once nothing reads them. |
| **Log shared spending only** (Q4) | Few enough entries that both partners keep doing it; personal spending is nobody else's business and is not needed for the joint budget. |
| **Joint account + settle-up rule** (Q5, Q14) | Mirrors how the household already works: contributions by income share; a shared purchase paid by card is settled at the share the other would have paid from the joint account. The joint account never reimburses, because that would mean paying yourself back with your own contribution. |
| **Split from the 12-month net-income average, frozen per month** (Q36, Q41, Q42) | Matches the current habit and smooths B2B income swings; freezing means old settlements never change when the setting or incomes change. |
| **Tax set up once, income typed monthly, "valid from" dates** (Q7, Q18, Q19) | Taxes are rules, income is the only monthly variable; residency in Spain will change the rules later without rewriting past months. Skala uses year-to-date income because its thresholds are yearly. |
| **Euros for daily life, PLN where money is PLN** (Q6, Q31, Q50) | Spending happens in euros now; contributions, Polish income and most paybacks are in złoty, so both are shown. The NBP rate is fetched because typing rates by hand is what went stale before (4.30 vs 4.40). |
| **Opening balance 9,000 PLN from the household's notes** | The app's move-cost list is incomplete; the notes are what both partners agreed. |
| **Money goes live as soon as it is ready, from the 1st of a month** (Q75, changed 2026-11-22) | Patryk wants the whole app live as early as possible; 2027-01-01 was only a clean Excel year boundary. Starting on the 1st of a month keeps each month whole in one place (Excel before, Casita after). |
| **Keep the Excel categories, improved** (Q32, Q39) | Three years of history only stay comparable if the new tree maps from the old one; unused categories go, missing ones are found through the monthly "Other" review. |
| **One shared list that refreshes, not live sync** (Q8, Q45) | Live sync is a lot of infrastructure for a two-person list; a refresh every few seconds plus an offline outbox is enough in a shop. |
| **Calendar sends to Google, one way** (Q9, Q52) | Reading Google into the app needs Google sign-in and token handling for little gain; both partners already live in their phone calendar. |
| **Shared to-dos in the app, personal ones in Todoist** (Q54, Q62) | Only Patryk uses Todoist; Marlena needs a shared place, and syncing two to-do systems breaks easily. Patryk's personal to-dos stay in Todoist; the app's Todoist export was removed in step 9. |
| **Papers per person** (Q65) | The partners are at different stages (Patryk has NIE and a bank account; Marlena has nothing yet), and that will last months. |
| **Design draft before building Money** (Q69) | Building Money in the old look and restyling it a month later would be double work. |
| **Phone and computer equally important** (step 2, replaces Q70 "phone first") | Both partners use the app as much on a computer (planning, calendar, lists) as on the phone, so every screen gets its own layout for each. |
| **Azulejo look, light only** (step 2) | Both partners chose it from nine versions and three designer passes; the dark version looked worse, and one theme is half the building and testing. |
| **"Co robimy?" section** (step 2, from Marlena's review) | A shared place for weekend ideas, restaurants and films in Valencia; it comes after Money so it does not delay Money. |
| **Design draft built by three model families with the same data** (step 2) | Patryk allowed GPT-6.2 Sol and Gemini 4 Neon the same access as Claude for the draft (names and the padrón appointment; amounts invented), to compare more varied designs. |
| **No bank connection** (Q16) | Spanish/Polish bank APIs are costly and risky for a two-person app; a monthly typed balance catches mistakes. |
| **Every step updates every document** (2026-11-21) | Steps run in separate conversations; the documents are the only memory they share, so stale docs would send the next step in the wrong direction. |
| **No stored arrival date; cat checks count from the cat flight 2026-12-30** (step 1, 2026-11-22) | The people have already arrived, so a move date and countdown only show stale numbers; the cat's flight is the one date still ahead and it is booked. |
| **Pocket card deleted, nothing moved to Pets** (step 1) | Its pet panel held made-up sample data; Pets already has the pet pass and the 24-hour vets. |
| **Diagnostics window removed, backup kept in Settings** (step 1) | Only the backup download was still useful; the status check was move-era tooling. |
| **Settings Car tab removed** (step 1) | Car model, payload and roof box only fed the road trip, which no longer exists. |
| **Merge on green CI; Money steps wait for Patryk** (step 1) | Most steps are checked by tests and CI; money mistakes hit real budgets, so steps 4–7 wait until Patryk has tried them with real numbers on the Vercel preview. |
| **Ustawienia is its own section** (step 3, Q11) | It now holds pets, income, language, the calendar export and the backup; that is too much for a pop-up window, and the menu needs a real place to send people. |
| **€/zł switch dropped** (step 3, Q10) | It used a hand-typed 4.30 rate that had gone stale; Money shows € and PLN side by side with the NBP rate from step 6. |
| **Pieniądze always shows the whole household** (step 3 review, changes Q10) | Money is shared by both partners, so a per-person filter would show only part of the shared numbers; the calendar feed also always covers the whole household. |
| **Partner chips only where they filter** (step 3 review, changes Q10) | Chips sit on Kalendarz (from step 9), Zadania and Dokumenty; Pets ignored the filter, so its chips were removed rather than showing a choice that does nothing. |
| **Dziś is the start screen** (step 10; replaces step 3 Q6 "Kalendarz › Zadania until step 10") | Dziś gathers the week, money, shopping and next steps in one place; an unknown `?tab=` opens it too. |
| **Daily backup reads Turso directly with a read-only token** (step 14, Q1–Q2) | It copies every table from the database's own list, so new Money tables are included without code changes; a read-only token cannot change production data. |
| **Backup keeps the exact table definitions; restore needs a database with no tables** (step 14 review) | Production tables come from the app's startup code and differ from `schema.ts`, so only the live definitions rebuild an exact copy; refusing a database with tables means a restore never mixes old and new data. |
| **Step 14 counted done before the first upload** (step 14, 2026-11-23) | GitHub's free Actions storage for November was used up; waiting for the reset would hold every step. Money go-live and step 12 still need one checked backup file (first green daily run or a Settings download). |
| **"+" shows only actions that work** (step 3, Q4) | A button that leads nowhere confuses; each later step adds its own action (expense, shopping item, idea). |
| **Old palettes point at the new colours; old screens not rewritten** (step 3, Q12) | Old screens get the Azulejo colours for free and are redrawn properly when their own step rebuilds them (4, 9, 11); grey Tailwind colours stay until then. |
| **"Dla drugiej osoby" dropped; every personal payment is shared** (step 4, Q6) | Patryk: buying something only for the other partner is rare; if it ever happens it is settled separately. |
| **Expense change log, soft delete with Przywróć** (step 4, Q17, Q18) | Both partners edit the same list, so each can see who changed what and undo a mistaken delete; deleted expenses never count in any total. |
| **Category names stored in Polish, not translated** (step 4, Q3) | They are household data the partners type and rename themselves, like notes, not app text. |
| **Category editing limited to add, rename and hide** (step 4, Q4) | Enough to fix the tree after the "Other" review; moving and reordering can come later. Hidden subcategories leave the picker, but past expenses still show and count. |
| **Plan copied when a month is first opened** (step 4, Q10) | The month gets its own copy of the latest earlier plan, so later edits to an earlier month never change it. |
| **Settings backup copies every table with its definitions, sign-in only** (step 4, Q13 and review) | One shared code path with the daily job, so the download can also be restored with `restore.ts`; the calendar key could leak expense notes, so it no longer opens the backup. |
| **Vercel previews use their own database copy `vlc-housing-preview`** (step 4, 2026-11-23) | Patryk tests Money with real numbers on the preview; test data never reaches the live database, so nothing needs cleaning before go-live. |
| **New income maths, old tax engine left alone** (step 5, Q1) | The old engine misses the half-health deduction for ryczałt, uses 2024 health amounts and works out skala per month; fixing it in place would change the old simulators and Rozliczenie. |
| **Patryk's ZUS stored as social 1,926.76 + health 830.58 PLN** (step 5, Q2) | The 2,757.34 PLN total is the 2026 full ZUS plus the middle ryczałt health tier; they are taxed differently (half the health is deducted from the ryczałt base), and new amounts come each January as a new setup row. |
| **Marlena's social ZUS typed as paid each month** (step 5, Q3) | She is probably on Mały ZUS Plus, whose amount depends on income; the paid number is always right, a guessed type is not. |
| **Income typed in the currency it is paid in** (step 5, Q5/Q15) | Patryk is paid in euros (0 % VAT, Canadian client), Marlena in złoty; Polish tax counts euros at the NBP rate the accountant used, so the rate is typed per entry. A saved entry keeps its own currency even if the setup changes, so nothing is silently converted. |
| **Split from the months before the month** (step 5, Q6) | Contributions are paid at the start of a month, before its income is known; only months where both have income count, so the shares compare like with like. |
| **Past income typed by hand, no contributions import** (step 5, Q7) | Twelve months × two people is quick to type, gives Marlena's year-to-date tax and the 12-month average at once, so step 7 no longer imports contributions for the split. |
| **Warsaw net rent lowers what both pay in** (step 5, Q8) | It is joint income; rent, fee and tax are fixed by contract, so they are rows with *valid from* dates, not monthly entries. An empty flat still costs the fee, which raises the contributions. |
| **Fixed exchange rate until step 6** (step 5, Q9) | The stored 4.40 rate ("stały kurs", shared with the old Rozliczenie) keeps step 5 small; step 6 brings the daily NBP rate for both. |
| **"Zamknij miesiąc" freezes only the split; "Otwórz ponownie" undoes it** (step 5, Q10) | The split is what settle-up relies on; plan, rent and rate stay live so a later correction still shows. Reopening fixes mistakes; closing twice keeps the first freeze. |
| **Everything about income in Pieniądze › Dochody i wpłaty** (step 5, Q11/Q16) | One place, not two: the monthly numbers on top, the setup folded at the bottom. The old Settings income tab is gone; Patryk approves the layout on the preview. |
| **Settle-up keeps each amount in its own currency** (step 6, Q2) | The move debt was agreed as 9,000 zł and will be paid back in złoty; keeping it in złoty means a 9,000 zł payback closes it exactly, while converting once to euros would leave a remainder as the rate moves. Expense shares stay in euros; the total converts the złoty part at today's NBP rate, so the "≈" figure can move a little with the rate. Replaces "kept in EUR" and "rate editable per payment". |
| **Worked example: 68 % / 32 %, IKEA €100 by Patryk, vet €50 by Marlena → Patryk owes Marlena €2** (step 6, Q1) | The original numbers were never written down; with every personal payment shared, Marlena owes €32 and Patryk €34. It is a unit test. |
| **NBP rate fetched when a page loads, no stored copy** (step 6, Q5) | The public API (only a date is sent) is cached for an hour; stored rates would be another table to keep in sync. Weekends and holidays use the last published rate. When NBP cannot be reached nothing is converted: amounts stay in their own currency with "kurs NBP niedostępny", because a guessed rate would show wrong numbers. |
| **EUR income pre-filled with the NBP rate of the working day before the month's last day** (step 6, Q6) | Patryk invoices on the last day of the month and Polish tax uses the rate of the last working day before the invoice; never a day after today, since NBP has no future rates. Still editable, and saved entries keep their rate. |
| **"Stały kurs" removed; the old column is left alone** (step 6, Q7) | Money uses only the NBP rate now; `relocation_profile.exchange_rate_eur_pln` is still read by the old tax simulators in Dokumenty, so step 12 decides whether to drop it. |
| **Old move Rozliczenie deleted** (step 6, Q8) | The 9,000 zł opening balance replaces the move-cost calculation; the old screen and the parts only it used (move costs, old income and reserves cards, the landlord solvency printout) are gone. The move costs stay in the database and backups until step 12. |
| **Paybacks editable with a change history, like expenses** (step 6, Q12–Q14, changes Q4 after Patryk's preview test) | Both partners must see what changed, when and by whom; the note says why, so there is no separate reason field. A stale edit is refused so nobody overwrites the other. Deleted paybacks are kept and never count; "Wyrównaj" fills the whole balance in złoty at today's rate; paybacks are added on Rozliczenie only, not from "+". |
| **Opening balance editable** (step 6, Q15 changed by Patryk) | It will be set again when Money goes live, so it is edited in the app (date, who owes, amount, currency) with the same history, not fixed in code. Its date may be after today. |
| **Tax form changes only from January** (step 5 review) | Polish rules allow a change of tax form only from the start of a year; refusing other months keeps skala's year-to-date tax from mixing in ryczałt months. |
| **Excel history imported once by a script, not an upload screen** (step 7, Q2/Q14) | It is a one-time job; a script with a dry run by default is less code than a screen, and Patryk runs it on production himself after a checked backup (agents never write to production). `read-excel-file` is a dev-only package, never in the app. |
| **History kept as monthly zł totals in its own table** (step 7, Q3/Q6/Q19) | Excel holds totals per category, not single payments, and in złoty; mixing them into EUR expenses would change plans, settle-up and contributions. Each month must equal its month sheet's SUMA to the grosz or nothing is written; Excel plans are not imported because the categories changed. |
| **Category changes from the Excel review** (step 7, Q16, Q20–Q26) | Patryk merged rarely used categories: home drinks go to groceries, alcohol to "Imprezy i alkohol", paper to Środki czystości, concerts to "Kino, teatr, koncerty, muzea", cat food and litter together; Suplementy added because supplements kept showing up in "Inne"; "Naprawy i usługi" covers keys, AC service and laundry. Old lumps (Koteły, travel money) go to hidden "– ogólnie" subcategories so the history keeps them. |
| **Rent months 2024-11..2025-05 count as Czynsz** (step 7, Q20) | In those months Excel's Zakwaterowanie held the Valencia rent and bills, not travel; mapping them to Noclegi would make the history wrong. |
| **Empty unmapped old rows do not stop the import** (step 7 review) | CarSharing and Gry were never used; money in any unmapped row still stops the write, so nothing is lost silently. |
| **Excel months accept no Casita spending** (step 7 review) | A backdated expense or bill in an imported month would be counted twice (Excel total plus the expense) and hide that month's history. |
| **Fixed bills added on page load, once per month** (step 7, Q9 and review) | Vercel has no always-on timer here; adding on load with a unique bill + date key cannot double, and counting per month (not per date) means changing a bill's day never adds a month twice and an older unpaid variable reminder stays. A deleted bill expense never comes back. A variable bill turned fixed starts on the day of the change, so the new amount is never added for old months. |
| **Balance check is typed by hand, with the money paid in** (step 7, Q11) | No bank connection (Q16); contributions actually paid can differ from the suggestion, so the paid-in amount is pre-filled but editable, and the difference shows forgotten joint-account expenses. Checks only move forward so a paid-in amount never covers the same months twice. |
| **Grocery item = name, free-text amount, free-text shop** (step 8, Q1/Q2) | "2 szt." or "1 kg" is how people write a list; numbers with units and a managed shop list in Ustawienia would be screens nobody needs. Shop suggestions come from shops used before. |
| **Bought items clear at midnight Valencia time, kept in the database** (step 8, Q3) | "Kupione dziś" is for the shop you are in; the kept rows feed "Zwykłe produkty" without a separate history table. |
| **Usual items worked out from history** (step 8, Q4) | Bought at least 3 times in 90 days, top 12: no list to maintain, and it follows what the household actually buys. |
| **Duplicate open names refused; grocery deletes are permanent** (step 8, Q5/Q6) | Two "Mleko" lines confuse two people shopping at once; a grocery line is cheap to type again and the backup still has it. |
| **Refresh every 5 s while Zakupy is visible, last change wins** (step 8, Q7) | Enough for two phones in one shop without live-sync infrastructure (DECISIONS Q8/Q45). |
| **Offline queue on the phone with ids made on the phone** (step 8, Q8) | Shops often have no signal; ids made on the phone mean a resend never adds a second item. Only grocery actions queue; things to buy and expenses need a connection, like Money. |
| **"Log this shop" pre-fills Jedzenie › Zakupy spożywcze and today's shops** (step 8, Q9) | The amount comes from the receipt; nothing marks a shop as logged, because a shop can be logged in parts. Excel months still refuse, with a clear message. |
| **Things to buy become bought only through a saved expense** (step 8, Q10/Q11 and review) | A purchase without an expense would leave Money incomplete; the category is chosen by hand because big purchases fit many categories. One thing gives at most one expense (a fixed request id per thing), so a failed link or both partners pressing "Kupione" never counts it twice. |
| **Queued grocery changes are dropped only when refused for good** (step 8 review) | A short server or database error must not lose what was typed offline; only "already on the list" and invalid input are dropped. |
| **Planned total on Budżet miesiąca is information only** (step 8, Q12) | It is not spending yet; subtracting it from Zostało would hide what the month really has left. |
| **CSV export for reading, JSON backup for restoring** (step 7, Q7/Q17) | Excel opens the CSV directly (Polish format) for a readable copy of everything; only the JSON backup rebuilds the database with `restore.ts`. |
| **Weekly repeat added to monthly and yearly** (step 9, Q6) | Many shared to-dos come back every week, not only every month; a repeat keeps the date first picked, so the 31st returns after a short month and 29 February in leap years. |
| **Bills in the feed by name only, no amount** (step 9, Q9) | Household amounts never go to Google; the feed only needs to remind, and the app shows the amount or "Wpisz kwotę". |
| **One feed for the whole household, `[who]` in front** (step 9, Q12) | Both partners need to see each other's entries to plan, and one link is one thing to set up; the prefix says who it is for. The old `partner=` filter is ignored. |
| **Todoist export removed** (step 9, Q5) | Shared to-dos now live in the app and personal ones are typed straight into Todoist, so nobody used the CSV. |
| **No move-task migration** (step 9, Q3) | Only Marlena's 2 open move tasks were left and neither was needed; finished ones stay in the backup and in `milestones` until step 12. |
| **Papers and pet alarms deferred to step 11** (step 9, Q8) | Step 11 rebuilds Papers per person and the pet checklist; alarms built on today's data would be thrown away with it. |
| **Stale to-do and event edits refused** (step 9 review) | Both partners edit the same list; saving an old copy would quietly undo the other's tick or change, so the edit is refused like a stale expense edit. |
| **All-day alarms follow the phone's time zone** (step 9 review, declined fixed Madrid time) | Both partners live in Madrid; a floating "09:00" alarm is the form every calendar app supports, and only the spring clock-change day can be one hour off. |
| **Three tables: `ideas`, `restaurants`, `films`** (step 13, Q1) | Each list has its own fields; one shared table would be mostly empty columns and harder to check. |
| **"When / how often" is free text, no real repeat** (step 13, Q2) | "Saturdays in spring" or "once a month" is how people remember an outing; a repeat engine would be work nobody asked for. |
| **Zaplanuj stores a date and optional time on the idea** (step 13, Q3, Q4) | One planned day per idea is enough; Przesuń moves it and Odplanuj clears it. Only ideas get Zaplanuj, so there is one way to put free time on the calendar. |
| **Planned ideas in the feed as "[Razem]"** (step 13, Q5, Q6) | A plan is for both of you, so it is always Both, with a reminder the day before (09:00 for all-day, 1 day before a set time). Who added it is filled in by itself and shown on the card. |
| **Byliśmy / Obejrzane store the date and fold the entry away** (step 13, Q7) | The open list stays short, the done list remembers when; doing an idea clears its planned date, and Przywróć undoes a wrong tap. |
| **Both edit everything; stale edits refused; delete is permanent** (step 13, Q8) | Same rules as to-dos: saving an old copy must not undo the other's change; the confirm and the backup are enough for a delete. |
| **Online only** (step 13, Q9) | Free-time plans are not made in a shop without signal; the list reloads when the tab opens and after each save, so no queue or polling is needed. |
| **Five fixed idea types with filter chips** (step 13, Q10) | Jedzenie, targ, wycieczka, kultura and ruch cover the ideas so far; a fixed list keeps the chips short and translatable. |
| **Place text opens a Google Maps search; a pasted link opens as it is** (step 13, Q11) | Typing "Mercado Central" is faster than finding a map link; a restaurant searches its name and area. |
| **Restaurant and film fields** (step 13, Q12, Q13) | Restaurant: name, cuisine, area, price € to €€€ (optional), who wants to go, note. Film: title, cinema or VOD, optional service, who wants to see it, note. Enough to choose one; no ratings, costs or photos. |
| **A Kalendarz tap opens the idea sheet** (step 13, Q14) | The plan lives on the idea, so you change it where it is stored. |
| **"+" › "Pomysł, restauracja lub film" opens one sheet with a switch** (step 13, Q15) | One "+" entry keeps the menu short; Pomysł is picked first because ideas are the main list. |
| **Planned ideas join `calendarEntries()`** (step 13, Q16) | One list feeds Kalendarz, the feed and Today (step 10), so all three always agree. |
| **Restore test for the new tables** (step 13, Q17) | A backup that cannot be restored is no backup; rows in the three tables go through a snapshot and `restore.ts` into an empty database and come back the same. |
| **Pomysły: planned first, then newest; mural hero** (step 13, Q18) | The next plan is what you look for first; restaurants and films are newest first. The hero and cenefa come from the chosen design. |
| **A passed planned date stays** (step 13, Q19) | Clearing it on its own could hide a plan you did not mark; Byliśmy or Odplanuj ends it. |
| **No Zaplanuj on a done idea** (step 13 review) | A screen that missed the other's Byliśmy must not put a done idea back on the calendar; the server refuses it like a stale edit. |
| **The idea sheet keeps the version it opened with** (step 13 review) | A refresh while the sheet is open would otherwise send the new version under old inputs and overwrite the partner's change without a refusal. |
| **Papers stored as procedures per person: `papers` + `paper_items`** (step 11, Q1) | The partners are at different stages and the old stream cards were hard-coded, so they could not show who has done what. One appointment per row keeps Kalendarz simple; a second visit is a new row. |
| **Eight starting rows, seeded only on an empty table** (step 11, Q2) | Patryk's NIE and bank are done and his padrón is booked for 27.11, 12:30; Marlena has NIE, bank, padrón and SIP open. FNMT, SIM/fibre and RIVIA were not carried over (RIVIA moved to Zwierzęta). Seeding only an empty table means a restart never adds rows twice. |
| **Templates copy their document list in; "Inna" starts empty** (step 11, Q3) | The lists already in the code are a good start, but each office asks for slightly different papers, so the copy is editable. Templates: padrón, NIE Verde (EX-18), SIP, bank, DGT. |
| **Hint on Marlena's open padrón** (step 11, Q4) | She may be able to register at Patryk's 27.11 appointment; the hint asks the question without assuming the answer. |
| **Stream cards, readiness chip, deadlines banner and expiry tracker removed; printouts kept** (step 11, Q5) | They showed hard-coded data that no longer matched; the A4 printouts are still useful, so "Wydruk A4" opens them from the padrón, NIE, SIP and DGT rows. SEPA and the Spanish tax simulator fold under "Narzędzia". |
| **Tax card's "Money and budget" button removed** (step 11, Q6) | The simulator is a side tool, separate from the household budget; the menu already opens Pieniądze. |
| **Papers in Kalendarz and the feed, alarms 7 days and 1 day before** (step 11, Q7) | An appointment shows on its day (at its time when set), a deadline all day; a week gives time to gather documents, the day before is the last reminder. Clay like bills; done rows drop off. |
| **Pets in their own table, edited on Zwierzęta** (step 11, Q8) | Pet data belongs where it is used. The Ustawienia › Pets tab and the made-up "Milo" profile are gone, and the pass prints the real cat. The old `relocation_profile` pet columns stay until step 12. |
| **One editable flight date in `pet_travel`** (step 11, Q9; replaces step 1's fixed date) | The booking can change; one stored date that the rabies check, RIVIA and the pet steps all read keeps them in line. 2026-12-30 is only the starting value. |
| **Six pet steps seeded, counted from the flight** (step 11, Q10) | The live checklist was empty. Microchip, rabies + 21 days, EU passport, carrier, vet check 24–48 h before and RIVIA within 30 days after follow the flight; a step added or re-dated by hand keeps its typed date. |
| **Rabies valid only when every EU rule holds, with the reason when not** (step 11, Q11) | EU 576/2013: chip on or before the vaccine, vaccine before the flight, 21 days after a first vaccine (a booster skips the wait), still valid on the flight day. The reason tells Marlena what to fix; missing dates show "Brak danych" instead of a guess. The pass stays English for border and vet staff. |
| **RIVIA moved to Zwierzęta; arrival starts at the flight** (step 11, Q12) | It is a pet registration. A cleared arrival date asks for one instead of crashing. Cats have no city register step or fee: the Valencia city register is for dogs. |
| **Pet steps and the flight in Kalendarz and the feed** (step 11, Q13) | Open dated steps all day with alarms 7 days and 1 day before; the flight day with an alarm the day before. Green, the cat colour. |
| **Cat care after the flight left out** (step 11, Q14) | The flight is the date that matters now; vet, vaccines and food after arrival come later (see *Can be added later*). |
| **JetBrains Mono as complete files; every pet action needs sign-in** (step 11, Q15) | The split font files dropped Polish letters in printouts. The pet actions were the last ones without a sign-in check; they now use the shared `signedInPartner()`. |
| **Additive only; seeds only on empty tables** (step 11, Q16) | Startup never changes saved data; a restore test covers the new tables, and `schema_drift` passes with no new differences. |
| **Both edit everything; stale edits refused; delete asks first and is permanent** (step 11, same habits as to-dos) | Saving an old copy must not undo the other's change. Checklist lines have no version check, like to-do checklist items. |
| **A pet step saved from a screen loaded before the flight moved is refused** (step 11 review) | Otherwise the step's counted date would be stored as a typed date and stop following the flight. |
| **A vaccine dated after the flight is never valid, booster or not** (step 11 review) | Every rabies vaccine must be given before travel; a valid-until date before the vaccine also fails. |
| **Polish rabies text has the vaccine as its subject** (step 11 review) | "Szczepienie na wściekliznę: nieważne: wygasa przed lotem" names what expires; the disease ("wścieklizna") does not expire. |
| **Today's block order is kept per device** (step 10, Q1) | Each partner can order Dziś for themselves without a new table; a broken or missing saved order falls back to the default. |
| **Today's blocks reuse their sections' code** (step 10, Q3–Q5) | The budget card, the settle-up text and the shopping counts come from the same code as Budżet miesiąca, Rozliczenie and Zakupy, so the numbers cannot drift apart. Today always shows the current month. |
| **Today shows overdue and undated to-dos** (step 10, Q2) | Kalendarz puts overdue to-dos on top and undated to-dos have no other place outside Zadania; Today shows the first like Kalendarz and counts the second ("Bez daty: N"). |
| **Next step = first open cat step and first open Papers row** (step 10, Q6) | The cat step is the open step with the earliest due date (undated last; Zwierzęta lists steps in their own order); the Papers row is the first open row in Dokumenty's order (earliest appointment or deadline), shown with both its dates as on Dokumenty. |

## Name and look

- New name: **Casita**. The repository name stays.
- Whole app redesigned in the **Azulejo** look, **phone and computer equally important**, **light only** (no dark mode), Polish and English. The look, tokens and screen rules live in [DESIGN.md](DESIGN.md).
- Design step first: clickable draft made with **huashu-design** (after a code review; pinned version) and checked with **ui-ux-pro-max**. Draft = 3 styles x light/dark x 2 tab layouts (Calendar tab vs To-dos tab), Polish text, made-up amounts. Screens: Today, add expense, monthly budget, settle-up, shopping list, calendar, to-dos, one Papers appointment (padrón). Published as a private claude.ai page for both phones.
- Chosen on 2026-11-22 by Patryk and Marlena: Azulejo after a designer pass; Kalendarz tab with to-dos inside it plus a **Co robimy?** tab; Dokumenty, Zwierzęta and Ustawienia behind a top-right menu on the phone; Today order unchanged (next 7 days, budget, settle-up, shopping, next pet/Papers step). Draft page: see the Ledger.
- Removed UI extras: top HUD, command palette + 1–9 shortcuts, diagnostics modal, master dossier binder, the €/zł switch and the menu expense badge (step 3). A4 printouts for Papers stay.

## Removed

- Workspaces: Housing, Warsaw Handover, Cargo, Road Trip (incl. route catalog, planner, daylight, check-ins, re-plan, hotels, emergency protocols, pocket card, transit expense log). Pending trip tickets (#41.8, #41.9, `forbid` follow-up) are cancelled.
- Before removal: full backup of live data (`/api/export/backup` while logged in) and git tag `relocation-final`.
- Old tables stay in the database unused; dropped later in a separate, backup-checked step. Startup migrations stay additive.
- Move tasks were not migrated (step 9): the old `milestones` table stays unused until step 12; finished ones also live in the backup.

## Sections

### Today (home)
Next 7 days (events, dated to-dos, bills, planned ideas, Papers appointments and deadlines, pet steps, the cat flight; overdue to-dos on top and a count of undated ones), budget left this month and month progress ("can still spend per day") with the bills still to enter, settle-up balance in EUR and PLN, shopping list (counts and the first 5 items), next pet and Papers step, in that order (reorderable with arrows, kept per device). The start screen since step 10. A "+" (expense / shopping item / to-do / idea, restaurant or film) is reachable from every screen.

### Money
- **Scope:** shared spending only. Personal spending is not logged.
- **Entry:** one entry per expense: amount in EUR, subcategory, date, note, paid by (Konto wspólne / Patryk / Marlena), and who entered it. A personal payment is always shared. Every add, edit, delete and restore is kept in a change log; deleted expenses can be restored and never count.
- **Categories:** two levels, names stored in Polish. Ustawienia › Kategorie adds a subcategory (at the end of its group), renames and hides/shows. Starting tree (ordered by spend; groups with one subcategory got a same-name subcategory):
  - Jedzenie: Zakupy spożywcze, Restauracje i dostawa, Piekarnia, Kawa i herbata
  - Dom: Czynsz, Prąd, Woda i gaz, Internet i telefony, Środki czystości, Meble i AGD, Naprawy i usługi, Ubezpieczenie mieszkania
  - Koty: Karma i żwirek, Weterynarz i leki, Akcesoria, Transport i opieka
  - Transport: Paliwo, Parkingi, Serwis i ubezpieczenie auta, Taxi/Uber/Cabify, Komunikacja miejska
  - Zdrowie i uroda: Kosmetyki, Dentysta, Apteka, Lekarze, Suplementy
  - Subskrypcje: Netflix, Spotify, YouTube, Inne subskrypcje
  - Rozrywka: Imprezy i alkohol, Kino, teatr, koncerty, muzea, Sport i atrakcje
  - Podróże: Noclegi, Bilety, Wynajem auta, Atrakcje, Jedzenie w podróży
  - Prezenty i okazje; Urzędy i opłaty (Tasas, gestoría, tłumaczenia); Inne
  - Hidden since step 7 (kept for past data): Napoje i alkohol, Artykuły papierowe, Koncerty i festiwale, Żwirek; history-only hidden subcategories Koty › Koty – ogólnie and Podróże › Podróże – ogólnie.
  - Monthly review of "Other" notes (subcategories whose name starts with "Inne") to discover missing categories.
- **Monthly plan:** per subcategory; the first time a month is opened it gets a copy of the latest earlier plan (0 when there is none).
- **Income:** per-person tax setup with a *valid from* month (tax form changes only from January). Patryk: B2B ryczałt 12 %, paid in **EUR**, social ZUS 1,926.76 + health 830.58 PLN/month (2026). Marlena: B2B skala podatkowa, paid in PLN (tax from year-to-date income; 9 % health, at least 324.41 PLN in 2026). Each month per person: gross income in their currency (EUR with the exchange rate used for tax), and for Marlena optional business costs and the social ZUS actually paid (pre-filled from her previous entry). Net = gross − costs − social ZUS − health − tax. Past months are typed by hand.
- **Joint account:** suggested contribution = (monthly plan − Warsaw net rent) × income share of net income, shown as € ≈ PLN at the latest NBP rate (the fixed rate until step 6). Split basis is a setting: *12-month average* (default) or *last month only*, always from months before the month where both have income. "Zamknij miesiąc" freezes the month's split; "Otwórz ponownie" undoes it; an open month follows the current setting and incomes. Warsaw net rent = rent − fee − 8.5 % ryczałt tax.
- **Settle-up:** joint-account spending creates no debt. A shared purchase paid personally makes the other owe their share at that month's split (there is no "for the other person" option). Each amount stays in its own currency (expense shares in EUR, the opening balance and złoty paybacks in PLN); the total is shown as "€X ≈ Y PLN" at today's NBP rate (step 6). Paybacks go person to person, recorded in the currency sent (usually PLN), with no rate of their own. A month without a split yet (no income typed for the months before it) waits ("czeka na podział") and does not count. The joint account never reimburses.
- **Starting balance:** fixed from the household's own notes (2026-11-21): Marlena owed Patryk **10,610 PLN** for move costs; after her 1,610 PLN payback on 2026-11-14 the opening balance is **Marlena owes Patryk 9,000 PLN**. The app's move-expense list is incomplete (an app recalculation gave 9,457.99 PLN before the payback at the stored 4.40 rate), so it is not used to derive the balance. The opening balance starts as one PLN amount dated 2026-11-14, stays in its own currency, and can be edited on Rozliczenie (it is set again at go-live); the total converts it at today's NBP rate.
- **Bills:** set up in Ustawienia › Rachunki (name, subcategory, who pays, monthly or yearly on a day, start and optional end). Fixed bills (an amount in €) become expenses by themselves on their due date, at most once per month (per year for yearly bills), even if deleted; variable bills (no amount) show "Wpisz kwotę" in "Rachunki do wpisania" on Budżet miesiąca until their expense is saved. Since step 9 every bill due date is in Kalendarz and in the calendar feed (name only, alarm at 09:00 the day before).
- **Joint balance:** no bank connection; a balance in € typed by hand on a date, with the money paid in since the previous check (pre-filled with the suggested contributions). Casita shows the expected balance and the difference. Checks only move forward; deleting one moves its paid-in to the next.
- **History:** Excel from 2024 up to the month before Money goes live (`D:\OneDrive\Finanse i praca\budżet domowy\Budżet domowy {year} - PLN - wspólny.xlsx`) imported once by a script Patryk runs (`src/db/history_import.ts`) as monthly totals per subcategory in PLN, via the old→new mapping Patryk approved in step 7 (issue #136). Each month must equal its Excel month sheet's SUMA to the grosz. Months in the imported range are read-only in zł and accept no Casita expenses. App logging starts on the 1st of the go-live month in EUR. A CSV of all spending (expenses and history) is in Ustawienia › Kopia zapasowa.
- The Spanish tax simulator is not in Money: since step 11 it is folded under Dokumenty › Narzędzia.

### Shopping
- One shared grocery list: name, optional free-text amount, optional shop (suggested from shops used before), filter by the shops on the list. A name already open is refused ("Już na liście"). Ticked items go to "Kupione dziś" until midnight Valencia time (untick the same day). Tapping a name edits or deletes it (no confirmation). "Zwykłe produkty": names bought at least 3 times in 90 days, top 12. Refreshes every 5 s while open; every grocery action works offline through a queue on the phone. "+" › Do listy zakupów adds an item from anywhere.
- "Zapisz te zakupy jako wydatek" opens an expense pre-filled with Jedzenie › Zakupy spożywcze, today and today's shops as the note; the amount is typed.
- Rzeczy do kupienia: bigger items with estimated price in €, optional http(s) link, priority (wysoki / średni / niski) and note, sorted by priority; delete asks first. "Kupione" opens an expense with the price and name (category chosen by hand); only a saved expense marks the thing bought. The open total shows on Budżet miesiąca for the current month, not taken off Zostało. Today's shopping block comes in step 10.

### Calendar and to-dos
- Events: title, date, optional start time, for (Patryk / Marlena / Both), note, repeat (weekly / monthly / yearly), reminder (none / 1 hour / 1 day / 7 days before, default 1 day). Bills, dated open to-dos, planned ideas (step 13), open Papers appointments and deadlines, open dated pet steps and the cat flight (step 11) appear automatically.
- Repeats keep the date first picked: a monthly one on the 31st falls on the month's last day and comes back to the 31st; a yearly one on 29 February comes back in leap years.
- One shared "Casita" webcal link for Google Calendar, one-way, for the whole household. Each entry starts with who it is for ("[Patryk]", "[Marlena]", "[Razem]", or "[Both]" in the English feed `lang=en`). Alarms: bills (name only, no amount) at 09:00 the day before; dated to-dos at 09:00 that day; events as chosen, where an all-day event's "1 hour" means 09:00 that day and "1 day" / "7 days" mean 09:00 that many days before. Times are Europe/Madrid; a timed event lasts 1 hour. Planned ideas (step 13) are "[Razem]" with the 1-day reminder of an event. Papers appointments get two alarms, 7 days and 1 day before (at the same time, or 09:00 when there is no time); Papers deadlines and pet steps are all-day with alarms at 09:00 7 days and 1 day before; the cat flight is "[Razem]" with an alarm at 09:00 the day before (step 11).
- Shared to-dos: for, optional date, optional repeat (needs a date), one-level checklist. Ticking a repeating to-do moves it to its next date and unticks its checklist. Dated to-dos show in the calendar; undated only in the list and on Today. No Todoist sync or export (Patryk's personal to-dos stay in Todoist).
- Delete asks first and removes the entry for good; the backup is the undo.

### Co robimy? (free time)
- Three lists, built in step 13: **Pomysły** (ideas: title, type — jedzenie, targ, wycieczka, kultura, ruch —, when or how often as free text, place opening Google Maps or a pasted link, note, optional link, who added it), **Restauracje** (name, cuisine, area, optional price €–€€€, Google Maps search of name and area, who wants to go, note) and **Filmy** (title, cinema or VOD with an optional service, who wants to see it, note). Pomysły: planned first by date, then newest; restaurants and films newest first.
- "Zaplanuj" puts an idea on a day with an optional time (Przesuń moves it, Odplanuj clears it); it then shows in Kalendarz, in the feed as "[Razem]" with a reminder the day before, and in Today's next 7 days (step 10). A passed date stays until Byliśmy or Odplanuj. "Byliśmy" / "Obejrzane" mark an item done with today's date, clear an idea's plan and fold it into Zrobione / Odwiedzone / Obejrzane with a stamp; Przywróć brings it back. No ratings, costs or photos for now. Ideas without a date never show on Today.
- Both partners edit everything; a stale edit is refused; delete asks first and is permanent. Online only.

### Papers
- Built in step 11. Tracked per person as procedures ("sprawy"): for Patryk, Marlena or Both, open or done, optional deadline, optional appointment (date, optional time, address opening Google Maps, link), note and an editable document checklist. Starting rows: Patryk NIE Verde and bank done, padrón 2026-11-27 12:30, Junta Marítim, C/ Barraca 53, SIP open; Marlena NIE Verde, bank, padrón and SIP open.
- Templates for padrón, NIE Verde (EX-18), SIP, bank and DGT copy their document list in; "Inna" starts empty. Marlena's open padrón suggests asking to join Patryk's appointment. "Wydruk A4" on padrón, NIE, SIP and DGT; SEPA and the Spanish tax simulator under "Narzędzia". Both edit everything; delete asks first and is permanent.

### Pets
- Built in step 11. One editable cat flight date (first 2026-12-30). Each pet: name, microchip number and date, rabies vaccine date, valid-until and booster; the rabies status says whether the vaccine is valid on the flight day and why not. Six seeded steps count from the flight (microchip, rabies, passport, carrier, vet check, RIVIA); steps with a typed date keep it. RIVIA (30 days from arrival) and the English pet pass live on Zwierzęta. Cats have no city register step.

## Order of work

1. Backup and `relocation-final` tag; remove the four old sections and UI extras.
2. Design draft; Patryk chooses style, tabs and Today order.
3. Fix the automatic backups (step 14), then Money (live as soon as it is tested).
4. Shopping.
5. Calendar, to-dos, Today.
6. Tidy Papers and Pets.
7. Co robimy? (ideas, restaurants, films).

## Can be added later

Moving and reordering categories; renaming groups in the app (the server already allows it). Cat care after the flight: vet visits, vaccines and food (step 11, Q14).

## Architecture notes

- Rebuild in place: keep auth, LibSQL/Turso setup, CI, PWA, i18n, tax engine (`currency_converter.ts`), calendar feed, Papers and Pets modules. New features get their own tables; do not bend `relocation_expenses` or the 80-column `relocation_profile`.
- Existing settlement maths (`relocation_runway.ts`) is correct for one fixed ratio but counts unpaid costs, uses an unsaved slider split and has no repayment record.
