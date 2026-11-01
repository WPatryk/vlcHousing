# Screenshot findings left for other tickets

Found in the ticket 82 screenshot review on 2026-11-01. Neither is changed by ticket 82.

## DGT card shows more days left than the 60-day limit (existing calculation defect, #84)

- Seen: "Pozostałe dni: 79 z 60" / "79 of 60 days" on the overview document-date card.
- Cause: `calculateDgtModelo06Countdown` in `src/lib/calculators/dossier_deadlines.ts` works out `daysRemaining = 60 - daysElapsed`. When the padrón (registration) date is still in the future, `daysElapsed` is negative, so the result is above 60.
- The base commit already showed "79 of 60 days". Ticket 82 only translated the label. Fixing the formula is a business-rule change, outside language work. The DGT card belongs to #84 in the ownership table; it should be logged there or as its own bug.

## Saved road-trip day tasks stay in English (saved-record exception, #85)

- Seen: "Trip day 1: Dresden" and "Planned arrival 2026-11-03T14:40:00+01:00. Overnight town suggestion only…" in the Polish task list and overview.
- Source: `generateTripMilestones` in `src/db/trip_persistence.ts` saves English titles/descriptions and the raw arrival time into the `milestones` table. The calendar export (`src/lib/export/calendar.ts`) reads the same rows.
- Why not translated for display: these rows carry `icsUid` `trip-day-N`, but editing a task (`updateMilestoneAction`) changes the title/description and keeps that marker. The marker therefore cannot tell unchanged app text from the household's own edits. The only other option is matching the text pattern, which is the kind of guess the rules forbid. The rows are left as saved, with no migration or rewrite.
- Owner: #85 owns the calendar export content. A safe fix needs a decision there, for example generating the wording at display/export time from trip data instead of saving it, without touching existing rows.

## Menu expense badge still puts "€" first in Polish (#83 / #86)

- Seen in the final 82 screenshots: the "Finanse i budżet" menu badge shows "€7338", while the overview card now shows "7338,00 €".
- Source: `src/components/CommandCenterApp.tsx:137` and `:492` build the badge with their own `€`/`zł` formatting. The menu belongs to #80 (merged); the expense total is finance (#83). Other finance cards (for example `PartnerSettlementCard.tsx`) use the same `€`-first pattern. Not changed in 82 to keep to the overview/tasks/handover scope; #83 or the #86 final pass should switch them to `formatMoney`.
