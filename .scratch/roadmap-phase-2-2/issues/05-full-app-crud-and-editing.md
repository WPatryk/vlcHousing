# 05: Full-App CRUD & In-Place Editing for Cargo, Runway, Handover & Pet Steps

**What to build:** Full-App CRUD & In-Place Editing for Cargo, Runway, Handover & Pet Steps

**Blocked by:** #8 (Flight Plan Stepper & Task Editing)

**Status:** ready-for-agent

## Parent
Part of #1

## What to build
Make all list items and entities across every workspace editable and manageable:
- Cargo Logistics: Edit box description, weight (kg), channel (Trunk / DPD / Sell / Buy), status, and tracking code.
- Runway & CapEx: Edit expense name, amount (€/PLN), payment status, and payer.
- Warsaw Handover: Edit inventory item name, room, condition, serial numbers, and notes.
- Pet Transit: Edit step target dates, notes, and completion statuses.

## Acceptance criteria
- [ ] Cargo boxes support in-place editing of weight, channel, status, and notes.
- [ ] Expenses table rows support editing amount, category, payer, and status.
- [ ] Warsaw Handover inventory items support editing condition, room, and notes.
- [ ] Pet transit compliance checklist steps support editing target dates and notes.
- [ ] Changes persist to the SQLite DB via Server Actions and update UI optimistically.
- [ ] Tests and build pass.

## Blocked by
Ticket #1.
