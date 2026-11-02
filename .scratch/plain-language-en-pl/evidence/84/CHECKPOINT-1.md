# #84 checkpoint 1: paperwork cards

Date: 2026-11-02. Base `91b11e0`. Nothing committed.

## Done

- The seven paperwork cards on the Valencia landing workspace now show plain English and Polish: titles, office, timing window, what to prepare, why it matters, status choices, fee, "who" badge and the button that opens each helper.
- A chosen status stays the same after switching language (text is looked up by stream id while drawing).
- Fees use the shared money format (`12,00 €` in Polish, `€12.00` in English); free steps say "none" / "brak".
- Status select, expand button and helper buttons are at least 44 px high; the select has a label naming the step.
- Ids, order, deadlines, website links, form codes, fees and partners are unchanged.

## Tests

- Red first: `red-landing.txt` (both new tests failed before the change).
- Green: `green-landing.txt` (3 files, 11 tests).
- `valencia_landing.test.ts` now pins the new English title of the rental contract document.
- `e2e/bureaucracy_gating.spec.ts`: header button and padrón warning patterns updated to the new English and Polish wording. Modal-level patterns are updated with each modal.

## Files

- `src/lib/calculators/valencia_landing.ts`
- `src/lib/i18n/translations.ts` (`valenciaLanding` group)
- `src/components/landing/BureaucracyStreamCard.tsx`
- `src/components/workspaces/ValenciaLandingWorkspace.tsx`
- `src/components/landing/valencia_language.test.tsx` (new)
- `src/lib/calculators/valencia_landing.test.ts`
- `e2e/bureaucracy_gating.spec.ts`

## Note

Git Bash `sed -i` turned three files from CRLF to LF; converted back with `work/crlf.py`.

## Next

Cita Previa helper: fee sentence, Tasa 790 steps, tab labels, partner buttons at 44 px, document-language label.
