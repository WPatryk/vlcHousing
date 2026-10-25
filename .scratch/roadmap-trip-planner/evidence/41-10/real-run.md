# Real run: #41.10 roof box cargo space

Setup: worktree `t3-42d23f2d`, `.env.local` with 4 keys only, `TURSO_DATABASE_URL` unset, pnpm 9.15.5, `pnpm dev -p 3004`, local `data/properties.db` (seeded with `pnpm db:seed`; `pnpm db:push` fails on a pre-existing "index already exists" drizzle-kit error because `initializeDatabase()` creates the schema, so the DB came from the seed).
Driver: `real-run.mjs` (Playwright, signed partner cookie). Un-fitting is done by an SQL update of `roof_box_fitted` (no UI toggle exists yet). Matrix: 1440x900 and 390x844, EN and PL.

Scenarios per cell: capacity bar shown (55 kg) → add trunk box and move it to the roof box via the edit form → add a 60 kg roof item (over capacity + heavy-item warnings) → Settings → vehicle: bars 10 kg / empty box 20 kg, capacity becomes 45 kg → un-fit with roof items present (bar replaced by warning, items kept) → replay the real add-box server action with `roof_box` (rejected, 0 rows inserted) → delete roof items: no roof UI, placement choices are trunk / cabin only.

Result: all cells passed, 0 console/page errors, all touched controls ≥ 44 px (0 "BELOW"). Screenshots `*-1..7-*.png` in this folder. Full output:

```

## 1440x900 EN
roof gauge visible (fitted): true; capacity aria-valuemax=55
  touch-target placement select: 454x44 OK
  touch-target weight input: 143x44 OK
  touch-target form save: 114x44 OK
added trunk box; roof contents before move: Roof Box Contents: 0 kg / 55 kg (0%)
moved box to roof box -> Roof Box Contents: 8 kg / 55 kg (14.5%)
  touch-target placement select: 454x44 OK
  touch-target weight input: 143x44 OK
  touch-target form save: 114x44 OK
over-capacity warning present: true; heavy warning present: true
gauge text: Roof Box Load Budget | Roof Box Contents: 68 kg / 55 kg (123.6%) | +13 kg | Capacity = roof limit 75 kg - bars 5 kg - empty box 15 kg | Roof box is 13 kg over its 55 kg capacity. Move items to the trunk or cabin. | Keep heavy items low: RR Skis weigh more than 10 kg. Move them to the trunk.
  touch-target settings button: 94x44 OK
  touch-target roof bars input: 351x44 OK
  touch-target save profile: 144x44 OK
after editing bars 10 / box 20 -> Roof Box Contents: 68 kg / 45 kg (151.1%)
un-fitted with roof items: progressbar shown=0; not-fitted warning=true
direct addCargoBoxAction replay (roof_box, un-fitted) response: :N1792946511860.095 0:{"a":"$@1","f":"","b":"development"} 1:{"success":false,"error":"No roof box is fitted: roof box placement is unavailable"} 
rows inserted by replay: 0
un-fitted, no roof items: roof UI count=0
placement options (un-fitted): Trunk / Cabin
console/page errors: 0

## 1440x900 PL
roof gauge visible (fitted): true; capacity aria-valuemax=55
  touch-target placement select: 454x44 OK
  touch-target weight input: 143x44 OK
  touch-target form save: 112x44 OK
added trunk box; roof contents before move: Zawartość Boxa Dachowego: 0 kg / 55 kg (0%)
moved box to roof box -> Zawartość Boxa Dachowego: 8 kg / 55 kg (14.5%)
  touch-target placement select: 454x44 OK
  touch-target weight input: 143x44 OK
  touch-target form save: 112x44 OK
over-capacity warning present: true; heavy warning present: true
gauge text: Limit Ładowności Boxa Dachowego | Zawartość Boxa Dachowego: 68 kg / 55 kg (123.6%) | +13 kg | Pojemność = limit dachu 75 kg - belki 5 kg - pusty box 15 kg | Box dachowy przekracza pojemność 55 kg o 13 kg. Przenieś rzeczy do bagażnika lub kabiny. | Ciężkie rzeczy trzymaj nisko: RR Skis ważą ponad 10 kg. Przenieś je do bagażnika.
  touch-target settings button: 109x44 OK
  touch-target roof bars input: 351x44 OK
  touch-target save profile: 142x44 OK
after editing bars 10 / box 20 -> Zawartość Boxa Dachowego: 68 kg / 45 kg (151.1%)
un-fitted with roof items: progressbar shown=0; not-fitted warning=true
direct addCargoBoxAction replay (roof_box, un-fitted) response: :N1792946520731.83 0:{"a":"$@1","f":"","b":"development"} 1:{"success":false,"error":"No roof box is fitted: roof box placement is unavailable"} 
rows inserted by replay: 0
un-fitted, no roof items: roof UI count=0
placement options (un-fitted): Bagażnik / Kabina
console/page errors: 0

## 390x844 EN
roof gauge visible (fitted): true; capacity aria-valuemax=55
  touch-target placement select: 308x44 OK
  touch-target weight input: 95x44 OK
  touch-target form save: 114x44 OK
added trunk box; roof contents before move: Roof Box Contents: 0 kg / 55 kg (0%)
moved box to roof box -> Roof Box Contents: 8 kg / 55 kg (14.5%)
  touch-target placement select: 308x44 OK
  touch-target weight input: 95x44 OK
  touch-target form save: 114x44 OK
over-capacity warning present: true; heavy warning present: true
gauge text: Roof Box Load Budget | Roof Box Contents: 68 kg / 55 kg (123.6%) | +13 kg | Capacity = roof limit 75 kg - bars 5 kg - empty box 15 kg | Roof box is 13 kg over its 55 kg capacity. Move items to the trunk or cabin. | Keep heavy items low: RR Skis weigh more than 10 kg. Move them to the trunk.
  touch-target command palette trigger (mobile route to Settings): 79x44 OK
  touch-target roof bars input: 316x44 OK
  touch-target save profile: 114x52 OK
after editing bars 10 / box 20 -> Roof Box Contents: 68 kg / 45 kg (151.1%)
un-fitted with roof items: progressbar shown=0; not-fitted warning=true
direct addCargoBoxAction replay (roof_box, un-fitted) response: :N1792946528174.4473 0:{"a":"$@1","f":"","b":"development"} 1:{"success":false,"error":"No roof box is fitted: roof box placement is unavailable"} 
rows inserted by replay: 0
un-fitted, no roof items: roof UI count=0
placement options (un-fitted): Trunk / Cabin
console/page errors: 0

## 390x844 PL
roof gauge visible (fitted): true; capacity aria-valuemax=55
  touch-target placement select: 308x44 OK
  touch-target weight input: 95x44 OK
  touch-target form save: 112x44 OK
added trunk box; roof contents before move: Zawartość Boxa Dachowego: 0 kg / 55 kg (0%)
moved box to roof box -> Zawartość Boxa Dachowego: 8 kg / 55 kg (14.5%)
  touch-target placement select: 308x44 OK
  touch-target weight input: 95x44 OK
  touch-target form save: 112x44 OK
over-capacity warning present: true; heavy warning present: true
gauge text: Limit Ładowności Boxa Dachowego | Zawartość Boxa Dachowego: 68 kg / 55 kg (123.6%) | +13 kg | Pojemność = limit dachu 75 kg - belki 5 kg - pusty box 15 kg | Box dachowy przekracza pojemność 55 kg o 13 kg. Przenieś rzeczy do bagażnika lub kabiny. | Ciężkie rzeczy trzymaj nisko: RR Skis ważą ponad 10 kg. Przenieś je do bagażnika.
  touch-target command palette trigger (mobile route to Settings): 79x44 OK
  touch-target roof bars input: 316x44 OK
  touch-target save profile: 104x52 OK
after editing bars 10 / box 20 -> Zawartość Boxa Dachowego: 68 kg / 45 kg (151.1%)
un-fitted with roof items: progressbar shown=0; not-fitted warning=true
direct addCargoBoxAction replay (roof_box, un-fitted) response: :N1792946535725.9773 0:{"a":"$@1","f":"","b":"development"} 1:{"success":false,"error":"No roof box is fitted: roof box placement is unavailable"} 
rows inserted by replay: 0
un-fitted, no roof items: roof UI count=0
placement options (un-fitted): Bagażnik / Kabina
console/page errors: 0
```
