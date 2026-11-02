# #84 checkpoint 3: SIP health card helper

Date: 2026-11-02. Nothing committed.

## Done

- Plain English and Polish title, subtitle, tabs, insurance options, "chosen / choose this option", missing-items box, next-step buttons, health centre details, doctor cards and footer.
- The calculator gives steps and missing-item messages in the chosen language: `getSipEntitlementChecklist(pathway, language)` and `validateSipPrerequisites(data, date, language)`, both English by default. Official names (NAF, RETA, INSS, TGSS, CAISS, S1, Modelo 036/037, Documento de Acreditación…, médico de cabecera) stay in brackets.
- Known centre opening hours are translated at display time (`localizeSipSchedule`); unknown text is shown as written.
- Removed all `t.sipHealthcare?.x || "English"` fallbacks.
- Softened claims: "All Healthcare Prerequisites Verified" → "All required details are filled in"; "24h Urgencias" chip → "Urgent care" (the hours line shows the real times).
- The SIP form note now says the form is in Spanish and asks to check the details first.
- Partner buttons, "choose this option" buttons and step website links are 44 px; the option line is now a real button with `aria-pressed`; the health centre select has a label.
- Unchanged: authorities, links, centre names, addresses, phones, room labels (Spanish door signs), `requiredDocuments` (not shown on screen), the Spanish form preview and the print/preview buttons (#85).

## Tests

- Red: `red-sip.txt`. Green: `green-sip.txt` (4 files, 137 tests). `tsc --noEmit` exit 0.
- `sip_healthcare.test.ts`: the expired-padrón check now looks for "3 months" instead of the Spanish "3 meses / caducado". All other existing pins still pass unchanged.

## Decision

Missing-item messages use a language option on the calculator instead of codes: they have no numbers and are computed while drawing, so a code layer would add code without benefit.

## Next

RIVIA pet register helper.
