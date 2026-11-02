# #84 checkpoint 2: appointments and forms (Cita Previa)

Date: 2026-11-02. Nothing committed.

## Done

- The appointments helper has a plain title and subtitle in both languages. The subtitle says the forms themselves are in Spanish.
- Tab names, the "you need the padrón first" box, website buttons, "who is applying" and the office hint are plain English and Polish.
- The Tasa 790 fee line uses the shared money format: "Fee: €12.00 per person, €24.00 in total (people: 2)" / "Opłata: 12,00 € za osobę, razem 24,00 € (osoby: 2)". The Spanish "total para … solicitantes" fragment is gone.
- The four bank steps come from the calculator in the chosen language (`getTasa790Checklist(applicantsCount, language)`, default English). Official copy names (Ejemplar para la Administración, etc.), NRC and Comisaría stay as names in brackets.
- Close button label is translated (`t.common.close`). Partner buttons and the "go to padrón" button are now 44 px high.
- Fee amount, form code, website links and bank list are unchanged.
- Print buttons and the Spanish form previews are left for #85.

## Tests

- Red: `red-cita.txt` (dialog title not found before the change).
- Green: `green-cita.txt` (3 files, 26 tests).
- `cita_previa_dossier.test.ts`: step 1 title pin updated from Spanish to the new English text; the step 4 "Comisaría" pin still holds unchanged.

## Not fixed, recorded

- Padrón and EX-18 prerequisite checks are computed in the modal but never shown.

## Next

SIP health card helper.
