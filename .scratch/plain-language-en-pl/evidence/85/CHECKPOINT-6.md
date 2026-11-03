# Ticket 85 checkpoint 6: binder documents and completeness ids (2026-11-02)

Repair round after the coordinator's decisions (Anthropic Claude Opus 5.5, uncommitted).

Done:
- Finding 1: the binder rows for Padrón, EX-18 and SIP now open their own document. `MasterDossierModal.tsx` uses one table (document id → printed body + completeness data) instead of two switches; Padrón uses `getDefaultPadronData()`, EX-18 `getDefaultEx18Data("Patryk")` (same partner the binder already uses for SIP). Unknown ids keep the old fallback: solvency summary body with empty completeness data. Red `red-binder-documents.txt` (3 failed: body was the solvency summary, "Brakujące dane: 1/1/4") → green `green-binder-preflight.txt`.
- Finding 2: completeness checks use a `Map` from document id to its check. Added the dialog ids `sip_health` (SIP dialog) and `rivia_pet_registry` (RIVIA dialog); every earlier id kept; unknown ids still get the generic check. Warsaw check reads the real binder data (`details.propertyAddress`, `details.tenantName`, `details.meters`, `details.keys`) with the same rules. The existing Warsaw unit test fixture changed from invented fields to the real shape; its assertions are unchanged. Red `red-preflight-ids.txt` (3 failed) → green `green-binder-preflight.txt` (29 passed).
- Complexity: `MasterDossierModal` 9 → 10; the old 11 and 9 switch arrows are gone; `findPreflightSpec` is one line.

Not changed: DGT completeness reads `vin`, `licensePlate`, `ownerFullName`, `ownerDocNumber`, `itvStationId`, which the DGT package does not have (VIN and plate sit under `vehicle`, owner and chosen ITV station exist nowhere). Recorded in OTHER-TICKET-FINDINGS.

Next: RIVIA wording (finding 4), year-aware date formatter (finding 8), Spanish formats (finding 7), docs and final gates.
