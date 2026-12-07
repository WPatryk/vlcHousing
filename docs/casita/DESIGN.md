# La Casita design

> Source of truth for how Casita looks. Step 3 builds the design system and app shell from this file; every later step follows it. The chosen draft runs as-is from [`draft/index.html`](draft/index.html) (open it in a browser; it uses the sample content in `draft/data.js`, all amounts invented).

## The choice

Chosen by Patryk and Marlena on 2026-11-22 (step 2 grilling, Q1–Q36):

- **Style: Azulejo**, the version made after a designer pass. It is Valencian ceramics: whitewashed lime plaster, Manises cobalt, fired clay, glazed tiles. Nine versions (three styles × three builders) were compared first; *Azulejo 3* won and got three designer passes; *Po 1* won.
- **Light only.** No dark mode, whatever the phone setting (the dark version looked worse; one theme is half the building and testing).
- **Phone and computer are equally important.** Each screen has its own phone layout and its own computer layout.
- **Navigation:** Kalendarz layout with to-dos inside it; a new **Co robimy?** tab.
- **Today order:** Najbliższe 7 dni → Budżet → Rozliczenie → Lista zakupów → Następny krok (kot i dokumenty). Users can reorder blocks with arrow buttons; this is the default.

## Tokens

Light values from the chosen draft. They live as CSS custom properties in `src/app/globals.css` and are mapped into Tailwind in `tailwind.config.ts` (`bg-page`, `text-cobalt`, and so on); components use tokens only, never raw hex. Token colours are mapped through `color-mix()`, so opacity classes like `bg-cobalt/10` work (needs Safari 16.2+). The old palette names (`brand`, `valencia`, `terracotta`, `mediterranean`, `sage`, `atelier`) point at the new tokens until their screens are rebuilt; Tailwind's own `stone`, `slate`, `amber` and `emerald` were not changed, so old screens keep most of their greys until steps 4, 9 and 11.

### Colour

| Token | Value | Use |
|---|---|---|
| `--page` | `#f3efe4` | Page ground (whitewashed plaster) |
| `--paper` | `#fffdf7` | Cards, panels, bars, forms |
| `--raised` | `#ebe5d6` | Hover, disabled, blank calendar cells |
| `--text` | `#172a47` | Body text |
| `--muted` | `#4a576b` | Secondary text, labels |
| `--line` | `#ddd5c3` | Borders, dividers |
| `--control` | `#857f70` | Checkbox and input outlines |
| `--cobalt` | `#1d4a9c` | Links, headings on plaques, active text, big figures |
| `--cobalt-deep` | `#173d85` | Primary buttons, active tab tile, selected chips |
| `--on-cobalt` | `#fffdf7` | Text on cobalt |
| `--soft-cobalt` | `#e3ebf7` | Chips, icon tiles, today cell, events |
| `--clay` | `#a3402a` | Settle-up, things that need attention, focus ring, stamps |
| `--soft-clay` | `#f7e5da` | Bills and Papers events, clay icon tiles |
| `--ochre` | `#87560a` | Warnings as text |
| `--good` / `--soft-good` | `#22603f` / `#e1efe3` | Done, under budget, cat events |
| `--bad` | `#a3283f` | Over budget, errors |

Tile and scene colours (only inside drawn material, never under text): `--tile-ground #f8f3e6`, `--tile-wash #c9d8ee`, `--tile-ink #2454a6`, `--tile-dot #d99a2b`, `--sky #f9e7cf`, `--sun #e5a33a`, `--sea #2b5bb0`, `--sea-line #c9d8ee`, `--roof #efe2c5`. Glaze and shadow: `--glaze-hi #ffffffb8`, `--glaze-lo #0d234d1f`, `--glaze-on-cobalt` (`--on-cobalt` at 25 %, the highlight on cobalt buttons and the active tab tile), `--shadow #1d2f5512`, `--shadow-strong #1d2f5530`, `--shade #0e1a3380` (dialog backdrop).

Semantic colours (`good`, `bad`, `ochre`) carry meaning only and are never decoration. All text pairs pass WCAG AA (4.5:1; 3:1 for text ≥ 24 px).

### Type

| Role | Font | Notes |
|---|---|---|
| Display: headings, the "La Casita" name (`--fs-lg` in the computer side menu, so it fits), big amounts | **Young Serif** 400 | Fallback `"Iowan Old Style", Georgia, serif`. Its digits are old-style, so day numbers, tile numbers and stamp dates use the text face. |
| Text: everything else | **Schibsted Grotesk** 400–700 | Fallback `"Segoe UI", system-ui, sans-serif`. `font-variant-numeric: lining-nums tabular-nums` only on amounts and number columns, never on running text (it also spaces punctuation). |

Both have `latin-ext` (ą ę ł ń ó ś ź ż). In the app both are self-hosted with `next/font/local` from `src/app/fonts/` as complete files (the old latin/latin-ext split files dropped Polish letters). JetBrains Mono, used only for printouts, is four complete files (400, 500, 600, 700) since step 11 and is not preloaded.

Scale (`--fs-*`, Tailwind classes `text-fs-xs` … `text-fs-3xl`): xs 13 · sm 14 · base 16 · md 19 · lg 24 · xl 32 · 2xl 44 · 3xl 60 px. Body line height 1.45, headings 1.12 with `text-wrap: balance`. Eyebrow labels: xs, 700, uppercase, letter-spacing .09em. Nothing below 12 px.

### Shape, space, elevation

- Radius: `--r-tile` 6 px (icon tiles, calendar events), `--r-control` 12 px (buttons, inputs), `--r-card` 18 px (cards, panels, heroes), `--r-plate` 26 px (plaques); chips and the "+" button are round.
- Spacing on a 2/4 px rhythm; common gaps 8, 10, 12, 14, 18 px; panels 16 px padding on phone, 20–22 px on computer; page gutter 16 px (phone), 26 px (600–899 px), `clamp(24px, 3vw, 48px)` (computer).
- Elevation by role, not everywhere: panels `0 1px 2px var(--shadow)`; heroes `0 6px 18px var(--shadow)` plus an inset glaze highlight; floating "+" `0 8px 20px var(--shadow-strong)`.
- Tap targets ≥ 44 px (nav items 48 px). Focus: 3 px `--clay` outline, 3 px offset. Motion: 180 ms colour/shadow transitions, 1 px press, expense panel slides in (220 ms); all collapse under `prefers-reduced-motion`. An edit panel closes on a click on the shade beside it or Esc, asking "Odrzucić zmiany?" first only when something changed; X and Anuluj close at once.

## Materials

Drawn in code only (SVG masks, CSS gradients, `feTurbulence`), no image files:

- **Azulejo tile:** one repeating Manises-style tile (eight-point star wash, four-petal cobalt flower, rings at the joins, ochre dots) in three masked layers plus a glaze sheen. 56 px tiles on the phone, 72 px on the computer, 48 px in the sidebar head. Used on the Today hero and the sidebar head.
- **Cenefa frieze:** a tile border band under the phone header, the sidebar head and the "Co robimy?" hero.
- **Plaster:** fine grain plus large lime-wash clouds over `--page`.
- **Plaque:** headings on heroes sit on a white ceramic street-name plaque.
- **Mural:** a small tile-mural scene on "Co robimy?" (Albufera barraca, boat, sun).
- **No texture under text:** money screens, forms and lists are plain paper.

In the app: `.plaster`, `.azulejo`, `.cenefa` and `.plaque` are CSS classes in `src/app/globals.css`; `src/components/casita/AzulejoTiles.tsx` draws the tile field.

Details only this app has: numbered tiles (01–05) on the Today blocks; month progress as 30 small tiles ("kafelki"); a framed date tile on appointments; a round clay stamp ("Byliśmy", "Obejrzane" + date) on finished items.

## Icons

One hand-drawn set on a 24-unit grid: 1.75 stroke, round caps and joins, 2.5 corner radius; some icons carry a small filled tile-diamond. 22 px by default, 18 px inside chips and links. The active tab icon sits in a glazed `--cobalt-deep` tile. The app icon ([`draft/icon.svg`](draft/icon.svg)) is a glazed cobalt tile with corner rings, a whitewashed house in the same stroke, a clay door and an ochre diamond; step 3 exports it for the PWA manifest and the favicon. Lucide stays allowed only where the set has no icon, matched to the same stroke.

In the app the set is `CasitaIcon` (`src/components/casita/CasitaIcon.tsx`): `today`, `money`, `shopping`, `calendar`, `tasks`, `ideas`, `papers`, `pets`, `settings`, `menu`, `plus`, `check`, `person`, `close`. App icons are in `public/icons/` (`icon.svg` for the favicon; 192 and 512 px PNG, a maskable 512 px PNG and the 180 px `apple-touch-icon.png`; the maskable and iPhone icons use the square variant).

## Navigation

- **Phone (< 900 px):** bottom tabs **Dziś · Pieniądze · Zakupy · Kalendarz · Co robimy?**. A menu button ("Więcej") at the top right of the header opens **Dokumenty, Zwierzęta, Ustawienia**. A round floating **"+"** at the bottom right (above the tabs) opens: Wydatek / Do listy zakupów / Zadanie / Wydarzenie / Pomysł, restauracja lub film. All five work since step 13; "Pomysł, restauracja lub film" opens one sheet with a Pomysł / Restauracja / Film switch.
- **Computer (≥ 900 px):** a left side menu (220–260 px) with "+ Dodaj" at the top, then Dziś, Pieniądze, Zakupy, Kalendarz, Co robimy?, then a second group Dokumenty, Zwierzęta, Ustawienia. No "Więcej", no keyboard shortcuts.
- **Inside sections:** Pieniądze = Budżet miesiąca | Dochody i wpłaty | Rozliczenie; Kalendarz = Kalendarz | Zadania; Co robimy? = Pomysły | Restauracje | Filmy. Each uses the same segmented switch.
- **In the app:** the frame is `src/components/casita/AppNav.tsx` (styles `.nav-item`, `.add-fab`, `.add-wide` in `globals.css`). The app stays one page; sections are chosen with `?tab=`: `today`, `money`, `shopping`, `calendar`, `tasks`, `ideas`, `papers`, `pets`, `settings`. Old ids (`timeline`, `runway`, `pet-transit`, `valencia-landing`) redirect to the new ones. The start screen is Dziś (since step 10), also for an unknown `?tab=`. English names: Today, Money, Shopping, Calendar, Tasks, What's on?, Documents, Pets, Settings.
- **Partner chips** (`PartnerChips.tsx`) sit only on Kalendarz, Zadania and Dokumenty, where they filter (entries for Both always show); Pieniądze always shows the whole household.
- Breakpoints: 370 px (form pairs side by side), 600–899 px (two-column Today and ideas), 900 px (computer layout), 1220 px (three-column Today with the first block spanning two).

## Screens

| Screen | Phone | Computer |
|---|---|---|
| Dziś | Tile hero with "Dziś" and the long date ("środa, 25 listopada"), then the five blocks in the chosen order, each a card with its number tile (01–05) and up/down arrows (order kept per device). Najbliższe 7 dni: overdue to-dos on top, then each day with entries in Kalendarz colours (a tap opens what Kalendarz opens), "Bez daty: N" for undated to-dos. Budżet: the Budżet miesiąca summary (Zostało, per day, month tiles) on soft cobalt, "Rachunki do wpisania" under it; an Excel month shows "Wydano" in zł as on Budżet miesiąca. Rozliczenie: the Rozliczenie balance text with the NBP line. Lista zakupów: the Zakupy count sentence and the first 5 open items ("+N więcej"). Następny krok: the next cat step and the next Papers row, each opening its section. Budżet, Rozliczenie and Lista zakupów end with a link to their section. Built in step 10 | Same blocks in a 2-column grid from 600 px, 3 columns from 1220 px with the first block spanning two |
| Dodaj wydatek | Full-screen sheet: big amount, quick category chips + two-level picker (each select on its own row), date, note, who paid (Konto wspólne / Patryk / Marlena); editing adds "Usuń" and the change log at the bottom. Built in step 4. Step 15: a plain new expense (not an edit, a bill or a shopping draft) gets a quiet "Zeskanuj paragon" button under the title when the server has a Gemini key; the transparent file field over it is the 44 px tap target (camera or gallery); while reading it says "Czytam paragon…" and is disabled (`--muted` on `--raised`); a non-€ or unreadable receipt shows its message in `--bad` under the button and the empty form stays. A lost answer keeps the typed values and shows "Brak odpowiedzi. Mogło się zapisać: sprawdź listę…" | Panel sliding in from the right (≤ 520 px) |
| Sprawdź paragon | Replaces the Dodaj wydatek form in the same sheet after a scan. Top: date (today or earlier) and shop side by side, then who paid (Konto wspólne by default). "Pozycje z paragonu": one block per line, divided by a `--line` rule: the receipt text as its heading, the translation in muted text, price, the two-level subcategory picker, a "Prywatne" tick (then Patryk / Marlena, the scanning partner chosen) and "Usuń". Below: "Suma pozycji" and "Suma na paragonie" in one bold row of tabular figures; when they differ, an `--ochre` warning. When every line is personal and a partner paid, "Nie ma czego zapisać. Prywatnych pozycji zapłaconych prywatnie nie zapisujemy." and Zapisz is disabled. "Zapisz" saves and closes with "Zapisano paragon."; while it saves, every field and button above it, X included, is locked and Esc or a click beside the panel does nothing. Built in step 15 | Same, in the side panel |
| Budżet miesiąca | "Zostało" as the hero figure, per-day amount, month progress tiles, categories that expand, recent expenses, folded "Inne w tym miesiącu" and "Usunięte w tym miesiącu"; table rows stack below 600 px. Built in step 4. Step 7: a "Rachunki do wpisania" card on top of the current month (each due variable bill with "Wpisz kwotę", opening the expense sheet filled in); months from Excel show only "Wydano" in zł with the note "Dane z Excela, w złotych" and a read-only table of groups and subcategories (no plan, Zostało, per day, tiles or editing). Step 8: the current month shows "Rzeczy do kupienia: X €" linking to Zakupy when things to buy are open (information only). Step 15: "Zapisz plan" stays busy until the budget shows the saved plan (at most 5 s), then the form closes with "Plan saved." | Category table (plan / wydano / zostało) with a sticky summary column |
| Dochody i wpłaty | Month arrows; one card per person: gross (with the exchange rate for €; costs and "Zapłacony ZUS razem" for skala, step 17; own costs and "Podatek faktycznie zapłacony" with the placeholder "puste = wyliczony" for ryczałt, step 16), then gross zł, deductions (ryczałt "Koszty własne" only above 0; one "ZUS" row with "społeczny X · zdrowotna Y" in small muted text under the amount, `.income-zus`, step 17; a typed tax is marked "· wpisany") and net "zł ≈ €"; a saved entry in another currency than the setup says "Zapisano w EUR". Then "Wpłaty na wspólne konto": split basis and average nets, plan, Warsaw rent ("−", or "+" when the empty flat's fee adds to it), the total and each person's "€X ≈ Y zł", and "Zamknij miesiąc" / "Otwórz ponownie" with who closed it. Rates are NBP with their date ("kurs NBP 4,2512 z 23.11"); EUR income is pre-filled with the NBP rate; without NBP the amounts stay unconverted with "kurs NBP niedostępny". Folded "Ustawienia dochodów" at the bottom: tax setups (ryczałt typed as "ZUS razem" + "w tym zdrowotna" and listed as "ZUS total (społeczny · zdrowotna)", skala as "zdrowotna min.", step 17), Warsaw rent rows and the split basis ("Podział wpłat"). Built in step 5; Patryk approves the layout on the preview. Step 7 adds a folded "Saldo konta wspólnego" after the setup: checks newest first (date, balance, paid in, expected, difference in `--bad` when not zero, `--good` when zero; the first is "punkt startowy"), a form (date, balance €, "Wpłaty składek od ostatniego sprawdzenia (€; zwroty liczą się same)" pre-filled, hidden for the first check) and delete with a confirm | The two person cards side by side from 900 px, the rest full width below |
| Ustawienia › Kategorie | Groups with their subcategories: add at the end of a group, rename, hide/show. Built in step 4 | Same |
| Ustawienia › Rachunki | Bills by name: subcategory, € amount or "zmienna kwota", how often, who pays, next due date; ended ones folded; add/edit form (all fields) and "Zakończ", no delete. Built in step 7 | Same |
| Ustawienia › Kopia zapasowa | "Pobierz kopię" (JSON, restorable) and "Eksport wydatków (CSV)" side by side, wrapping on phones. CSV added in step 7 | Same |
| Rozliczenie | Balance as the hero ("Marlena oddaje Patrykowi 2 104,55 € ≈ 9 000,00 zł", or "Jesteście rozliczeni.") with the NBP rate and its date; month arrows; the month's split ("Patryk 68 % · Marlena 32 %", zamknięty / na żywo); each personal expense with its effect ("Marlena +32,00 €") or "czeka na podział"; the opening balance as the first line of November 2026; paybacks ("Marlena zwróciła") with Usuń and folded deleted ones with Przywróć; tapping a payback or the opening balance opens an edit sheet (phone) or side panel (computer) with the change history at the bottom, like an expense; "Dodaj zwrot" form (date, who paid, amount, zł or €, note) with "Wyrównaj". Built in step 6. Since the post-go-live fixes: under the balance, one bold clay line (`.settle-joint`) per person who owes the joint account ("Marlena oddaje na konto wspólne: 19,77 €", also on Dziś), and a "Konto wspólne" block with the month's private joint-card purchases and repayments, folded deleted ones with Przywróć and its own add form (€ only, "Wyrównaj: <name>") | Balance left (sticky), entries and paybacks right |
| Lista zakupów | Shop filter chips (Wszystkie + shops on the list), the add form (name, amount, shop with suggestions), "Do kupienia" and "Kupione dziś" (tick moves an item; tapping a name opens its edit form with Usuń under the row), "Zapisz te zakupy jako wydatek" (disabled when nothing was bought today), then "Zwykłe produkty" chips (a chip already on the list shows a tick and is disabled) and "Rzeczy do kupienia" (price, "Priorytet: …" tag, note, "Zobacz ofertę" in a new tab, "Kupione", "Razem w planie", "Dodaj rzecz", folded "Kupione"); counts use count labels ("Kupione dziś: 4"). Built in step 8 | List centre; shop filters, usual items and things to buy in a sticky side column |
| Kalendarz | Day-by-day agenda from today, only days with entries; overdue to-dos on top in `--bad`; "Następny miesiąc" adds the next month. Events, to-dos and planned ideas cobalt; bills clay with their amount or "Wpisz kwotę"; Papers appointments (with their time) and deadlines clay; pet steps and "Lot z kotem" green (`--soft-good` / `--good`). Tapping a bill opens Ustawienia › Rachunki, an event or to-do opens its sheet, a planned idea its idea sheet, a Papers entry opens Dokumenty, a pet entry opens Zwierzęta. Built in step 9; Papers and pets added in step 11 | Month grid starting on Monday with month arrows, today outlined in cobalt; small entries inside each day (smaller than 44 px, allowed because the grid is computer-only, used with a pointer), in the same colours |
| Zadania | Cards with for/date/repeat/checklist progress, tick to finish (a repeating one moves to its next date), overdue marked, done items folded; the sheet edits title, for, date, repeat, note and, after the first save, a one-level checklist. Built in step 9 | Same list full width; the selected to-do opens in the right side panel (≤ 520 px), not a split view |
| Dokumenty and Wizyta | Partner chips, "Dodaj sprawę", then open procedures as cards sorted by their earliest date: tick to finish, title, one line "for · Wizyta pt 27.11 12:30 · Termin … · Gotowe dokumenty 2/4" ("Po terminie" in `--bad` once the deadline passed); under it the padrón hint in a soft-clay pill ("Zapytaj, czy możesz dołączyć do wizyty Patryka …") and "Wydruk A4" on padrón, NIE, SIP and DGT. Folded "Załatwione (n)" and "Narzędzia" (SEPA, Spanish tax simulator) at the bottom. The sheet: "Sprawa" template picker when adding (with a note that the list comes from the template), name, for, deadline, a "Wizyta" block (date, optional time, address, link, then "Otwórz w Mapach Google" / "Otwórz link"), note; after the first save the "Dokumenty do zabrania" checklist (tick, rename in place, remove, add). Built in step 11 | The sheet is up to 980 px wide: fields left, checklist right |
| Zwierzęta | Header with steps done, the RIVIA button and "Dodaj krok"; the flight card (date, "Terminy liczone od lotu…" hint, save) and "Twoje zwierzęta": one card per pet with "Szczepienie na wściekliznę: <status>" (`--bad` when not valid) and its "Pet travel papers (A4)" button; the pet sheet edits name, chip number and date, vaccine date, valid-until and the booster tick. Then the step checklist and 24-hour vets in their older layout. Built in step 11 | Flight card and pets side by side from 768 px |
| Co robimy? | Mural hero (sky, sun, sea, barraca and boat drawn in SVG) with the plaque heading and a cenefa along the bottom; the Pomysły / Restauracje / Filmy switch. Pomysły: type chips (Wszystkie + five types) above the cards; each card has a tile-ink top edge, the type as eyebrow, the title (tap to edit), "Zaplanowane na <date>" in cobalt when planned, when, place link, "Otwórz link", note, "Od: <name>", then "Byliśmy" and "Zaplanuj". Restauracje: cards with "cuisine · €€" as eyebrow, the area as a map link, note and who wants to go. Filmy: one-column list of cards with "VOD · service" as eyebrow. Each list ends in a folded Zrobione / Odwiedzone / Obejrzane with a count; each done row has Przywróć and a round clay stamp ("Byliśmy" / "Obejrzane" + date). Cards two per row from 600 px. "Zaplanuj" or the title opens the idea sheet with the Zaplanuj form on top (day, optional time; Zaplanuj, or Przesuń and Odplanuj when planned), then the idea fields and "Usuń pomysł". The "+" sheet starts with the three-way switch, Pomysł first. Built in step 13 | Ideas and restaurants as a card grid (`auto-fill`, 270 px), films as a list; type chips and the done fold in a sticky side column on the right |

Planned ideas (after "Zaplanuj") show in Kalendarz like an event (cobalt), and in Dziś "Najbliższe 7 dni" from step 10; ideas without a date never show on Dziś. A passed date stays on Pomysły and in the month grid, but not in the phone agenda, which starts today.

## Writing rules

- Polish first, English second (i18n as today); money always with two decimals and grouping, as `1 724,00 €` and `38,11 € ≈ 162,73 zł` (`formatMoney` with `isAlwaysGrouped`, since `pl-PL` leaves four-digit amounts ungrouped), dates as "pt 27.11, 12:30".
- Grammatical gender: **Patryk takes masculine forms, Marlena feminine** ("Patryk zwrócił", "Marlena zwróciła"). "Oboje" for both.
- Buttons say what happens ("Zapisz wydatek", "Zaplanuj", "Byliśmy"); confirmations are short toasts ("Dodano zadanie.").
- A4 printouts (padrón, NIE, SIP, DGT, SEPA, RIVIA) never print sample personal data: a field with nothing stored prints as a thin grey underline to fill in by hand (`FillIn`), or in a table as an empty bordered cell (the padrón applicants table), never "—" or a made-up value. Spanish text names the country "Polonia".

## Quality check (ui-ux-pro-max, 2026-11-22)

Run on the chosen draft, light, at 390 × 844 and 1440 × 900, every screen and dialog: text contrast ≥ 4.5:1 (≥ 3:1 for large text), tap targets ≥ 44 px, no horizontal scroll, no text below 12 px, every button and link named, every input labelled, no script errors, both fonts loaded with tabular figures. One finding fixed: stamp text was 10 px (now 12 px, stamp 96 px). Step 3 browser check in the real app (2026-11-22, 390 × 844 and 1440 × 900, PL and EN): screen-reader order is sensible (skip link, menu, "+", then the section), English text fits, tap targets ≥ 44 px, focus ring visible, no CSP or script errors. Still open: safe areas on a real iPhone (the app uses `viewportFit: cover`; Patryk checks it on the preview). Pieniądze has no wide tables since step 6 replaced the old move screen; step 9 replaced the wide old Zadania tables with cards, so Zadania no longer scrolls sideways on the phone.
