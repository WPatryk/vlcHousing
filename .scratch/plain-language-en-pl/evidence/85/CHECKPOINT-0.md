# Ticket 85 checkpoint 0: orientation (2026-11-02)

Builder: Anthropic Claude Opus 5.5 (work account), no nested agents. Worktree `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-80-plain-language-shared`, branch `feat/85-plain-language-documents-exports`, HEAD `96f5b4059df3cffccee1881fe0911f8312d0e05a`. No source edits yet.

Read: live issue #85 (no comments, assigned WPatryk, native blocker #80 closed, no open PRs), ACTIVE-GROUP-PROMPT, RESUME/CHECKLIST/LEDGER (read only, not edited), 80–84 handoffs, 81–84 inventories and other-ticket findings, `docs/language-guide.md`, planning 003 and LANGUAGE-TICKETS, skills ticket-group-executor, tdd, cyclomatic-complexity, ponytail.

Surfaces found (owner #85):
- Document binder `MasterDossierModal` + catalog `master_dossier.ts` (11 items; subtitle says 6; "Ready"/"Draft", "Bundle Ref", "Ref:"/"Jur:", English close label).
- Shared A4 preview `A4DocumentPreviewModal` + `document_preview_helpers.ts` (English check labels/hints, 8 U+FFFD characters shown as "M�dico" etc., "Fit", mobile "Print", 40 px zoom buttons, "Pre-flight" wording).
- Trip documents: `RoadTripEmergencyModal`/`PrintView`, `TransitPocketCardModal`/`PrintView`, `trip_documents.ts` (English/Polish slash pairs, raw ISO times, fixed English pocket card labels, English close label).
- Recipient print views: Seguro de Impago, LAU audit, Spanish tax, Padrón, EX-18, SIP, RIVIA, SEPA, DGT, Protokół, pet pass.
- Exports: `calendar.ts` + route (English calendar name, alarms, Track/Phase/Status codes), Todoist CSV + route, backup route (English JSON errors).
- Search uses the same catalog titles/subtitles (`CommandPaletteModal.tsx:411`).

Pre-existing behaviour seen (not wording; to record, not fix): binder ids `padron_dossier`, `ex18_dossier`, `sip_healthcare_dossier` fall to the solvency preview; SIP/RIVIA dialogs pass `sip_health`/`rivia_pet_registry` so the generic check runs; Warsaw check reads fields the binder data does not have.

Next: advisor check of the plan, then red tests.
