# Docs impact: #41.10 Roof Box as a Cargo Space

## Root docs (coordinator-owned; not edited here)

- **ROADMAP.md: change requested.** Row #41.10 (line ~184): status **PLANNED** → **IMPLEMENTED**, and replace the scope cell with:
  `• Car-borne boxes get placement trunk / cabin / roof box (default trunk). Roof capacity = roof load limit − bars − empty box (75 − 5 − 15 = 55 kg, bars and empty box editable in Settings → vehicle). Warnings for roof over capacity and single items over 10 kg; overall payload stays additive. Roof box placement is rejected server-side when no roof box is fitted; existing roof items stay counted with a warning if the box is later un-fitted.`
- **CONTEXT.md: change requested.** Replace the **Trunk Payload Budget** entry (line ~128) with:
  `**Trunk Payload Budget**: The live car cargo calculation (default trunk 180 kg, vehicle max 450 kg) with Green (<75%), Amber (75–100%) and Red (>100%) alerts. Car-borne boxes have a placement: trunk, cabin or roof box. The **Roof Box Budget** is roof load limit (75 kg, including bars and the box) − roof bars (5 kg) − empty roof box (15 kg) = 55 kg for contents; it warns when over capacity and for any single roof item over 10 kg ("keep heavy items low"). Overall vehicle payload = passengers + trunk + cabin + roof contents. Roof items are never deleted when the roof box is un-fitted: they stay counted and a warning shows. _Avoid_: Car limit, trunk size`
- **AGENTS.md: change requested.** Replace the `calculators/cargo_budget.ts` bullet (line ~49) with:
  `- calculators/cargo_budget.ts: Vehicle payload budgeting (trunk / cabin / roof-box placement, roof capacity = roof limit − bars − empty box, roof over-capacity and heavy-item warnings, overall payload), multi-carrier courier budgeting (InPost 25/30kg, DPD/DHL/GLS 31.5kg), 24-digit barcode auto-detection, dynamic weight caps, and 1-click tracking normalization.`
- **README.md: change requested.** Line ~33 add after the Trunk Payload bullet: `- **Roof Box Capacity Bar**: per-box placement (trunk / cabin / roof box) with a roof-load budget (75 kg limit minus bars and empty box), over-capacity and heavy-item warnings; hidden when no roof box is fitted.` Line ~123 apply the same text as the AGENTS.md bullet (without the leading `-` formatting differences).
- **QUICK_START.md: no change needed.** No setup, command or env change.

## `docs/`

- **docs/deployment-runbook.md: changed.** Added the #41.10 additive-columns bullet to "What changes" (`cargo_boxes.placement`, `relocation_profile.roof_bars_kg`, `roof_box_empty_kg`; no data rewriting).
- **docs/codebase-analysis-ux-dx-ax.md: no change needed.** Dated architecture snapshot; its cargo rows describe channels and the trunk gauge, which remain true.
- **docs/architecture-review-ponytail.md, docs/deploy-ready-implementation-plan.md, docs/shared-access-and-deployment-architecture.md: no change needed.** No roof or cargo-placement content.
- **docs/agents/domain.md, issue-tracker.md, triage-labels.md: no change needed.** Process docs.
- **docs/research/route-alternatives-2026.md, pet-transit-compliance.md, spanish-rental-regulations.md, warsaw-valencia-driving-route.md: no change needed.** Research; the 75 kg roof limit used here is the ticket's figure and agrees with them. Pet data and features untouched.

## Ticket and code comments

- **`.scratch/roadmap-trip-planner/issues/41-10-roof-box-cargo-space.md`: changed.** Own acceptance boxes ticked; "Implementation notes" section records the placement scope and the un-fit decision.
- **JSDoc: changed.** `calculateTrunkPayload` (now roof, cabin and overall payload), `validateCargoPlacement`, `resolveRoofBoxOptions`, `PlacementSelect`. `calculateCargoBudget` JSDoc is still accurate (it delegates). Module header of `cargo_budget.ts` still accurate.
