# Candidate files

29 source, test and guidance files, hashed in `source-manifest.json` (`python -I .scratch/plain-language-en-pl/evidence/84/work/manifest.py check` prints "manifest match" when the bytes are unchanged).

## Guidance

- AGENTS.md
- CONTEXT.md
- docs/language-guide.md

## Source

- src/components/landing/BureaucracyStreamCard.tsx
- src/components/landing/CitaPreviaModal.tsx
- src/components/landing/RiviaRegistryModal.tsx
- src/components/landing/SepaMigrationModal.tsx
- src/components/landing/SipHealthcareModal.tsx
- src/components/pet/PetTransitDossierModal.tsx
- src/components/transit/DgtMatriculationManager.tsx
- src/components/transit/DgtMatriculationModal.tsx
- src/components/workspaces/PetTransitWorkspace.tsx
- src/components/workspaces/ValenciaLandingWorkspace.tsx
- src/lib/calculators/cita_previa_dossier.ts
- src/lib/calculators/dgt_matriculation.ts
- src/lib/calculators/pet_transit_compliance.ts
- src/lib/calculators/rivia_registry.ts
- src/lib/calculators/sepa_migration.ts
- src/lib/calculators/sip_healthcare.ts
- src/lib/calculators/valencia_landing.ts
- src/lib/i18n/translations.ts

## Tests

- e2e/valencia_pets_language.spec.ts (new: EN/PL × 1440/390 browser journey)
- src/components/landing/valencia_language.test.tsx (new)
- src/components/workspaces/pet_transit_language.test.tsx (new)
- e2e/bureaucracy_gating.spec.ts (pinned text updated to the new wording)
- src/lib/calculators/cita_previa_dossier.test.ts
- src/lib/calculators/sip_healthcare.test.ts
- src/lib/calculators/valencia_landing.test.ts
- src/lib/e2e_roadmap_delivery.test.ts (pinned text updated to the new wording)

## Evidence to include (`.scratch/plain-language-en-pl/evidence/84/`)

- HANDOFF.md, INVENTORY.md, VERIFICATION.md, COMPLEXITY.md, OTHER-TICKET-FINDINGS.md, CHANGED-FILES.md, CHECKPOINT-0.md to the last CHECKPOINT
- source-manifest.json, versions.txt, browser-preview.md
- red-*.txt and green-*.txt, tsc-*.txt, lint-restructured.txt, complexity.txt, complexity-raw.json
- browser-dev-1.txt to browser-dev-6.txt (development runs, disclosed in VERIFICATION)
- final logs: tsc-final.txt, verify-final.txt, e2e-diagnose-complete-trip-save.txt
- run 2 failure files: e2e-final-2-failure/ (error-context.md, test-failed-1.png, test-failed-2.png)
- historical-hashes.json, historical-restore-receipt.txt, historical-before-run2-receipt.txt, historical-restore-receipt-2.txt
- browser/ (run 3 captures and `*-measurements.json`)
- run 3: e2e-final-3-redacted.txt, trace-flag-receipt-3.txt, last-run-3.json, historical-before-run3-receipt.txt, historical-restore-receipt-3.txt, verification-diagnosis/receipts/redaction-receipt-3.txt and secret-scan-3.txt
- e2e-final-redacted.txt and e2e-final-2-redacted.txt: copies of the two full-run logs with the two test PINs replaced; every other line is byte-identical and the counts (118 passed, 1 failed) and failure text are kept (`verification-diagnosis/receipts/redaction-receipt.txt`)
- run 2 failure diagnosis: `verification-diagnosis/DIAGNOSIS.md`, `verification-diagnosis/receipts/`, and from `verification-diagnosis/runs/` only `*.log`, `*-analysis.txt` and `de-2-tiles.txt`

Checked on 2026-11-02 after run 2: none of these files contains a test PIN, the session secret or a `vlc_partner_session` value (the only PIN-like digit matches in `historical-hashes.json` are inside hex hashes). An earlier version of this note also listed `e2e-final.txt`; that was wrong, see below. The redacted logs and every diagnosis file were scanned the same way afterwards (counts only, values not printed): 0 matches (`verification-diagnosis/receipts/secret-scan-2.txt`).

## Keep on disk, leave out of the candidate

- e2e-final.txt, e2e-final-2.txt and e2e-final-3.txt (full browser run logs): each contains the test-only login PINs in two test titles from `e2e/auth_session.spec.ts`. Results are summarised in VERIFICATION.md. #83 committed logs with the same titles; the coordinator may add these back. Use the `-redacted` copies above instead; the raw files are unchanged (sha256 in `verification-diagnosis/receipts/state-2-final.txt`).
- verification-diagnosis/harness/ and tools/ (temporary diagnosis copy of the spec, probes and scripts) and the per-run folders `verification-diagnosis/runs/de-1/`, `de-2/`, `probe-1/`, `probe-2/` (screenshots and full event lists, about 41 MB)
- work/browser-run2/ (run 2 captures), work/run-e2e-final-3.ps1, work/records-run3.py, and private-traces/ if it ever exists (traces hold session cookies; run 3 kept none)
- historical-before.zip (backup of incoming #66–#83 captures)
- preserve-history.py and everything under work/ (edit, measurement and manifest scripts, key JSON)
- preview-server.log (raw development server log)
- any __pycache__ folder
- the local pnpm wrapper `.scratch/plain-language-en-pl/bin/`

## Not mine, preserve as found

- Coordinator files `.scratch/plain-language-en-pl/CHECKLIST.md`, `LEDGER.md`, `RESUME.md` (incoming changes, not edited).
- Incoming modified historical observation files under `.scratch/adjustable-road-trip-final/evidence/66`–`70` and earlier ticket folders: restored to their saved incoming bytes after the full browser run (see historical-restore-receipt.txt), never reset with `git restore`.

Coordinator packaging note: diagnosis *.log files remain ignored and local. Shared diagnosis summaries, analysis and redacted full-run receipts are committed; no force-add of raw logs.
