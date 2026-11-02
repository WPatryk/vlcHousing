# #84 checkpoint 5: bank and direct debits helper (SEPA)

Date: 2026-11-02. Nothing committed.

## Done

- Plain English and Polish title, subtitle (says the mandate itself is in Spanish), tabs, IBAN label, bank card, account holder section, bill summary, bill cards and mandate controls.
- IBAN mistakes are explained in the chosen language with the number of characters entered: `validateSpanishIban(iban, language)`, English by default. English messages keep "24", "ES" and "checksum", so the existing calculator tests pass unchanged.
- Bill names and notes are looked up by bill id while drawing (`localizeUtilityItem`), so a chosen status and amount stay after switching language.
- Money uses `formatMoney`. "Valid Spanish IBAN (Mod-97 Verified)" now says what is checked: "check digits match".
- IBAN field and creditor select have linked labels; the monthly amount field has a label naming the bill and is 44 px high.
- Unchanged: IBAN rules, bank lookup, amounts, statuses, creditor data, the Spanish mandate preview and print/preview buttons (#85).

## Tests

- Red: `red-sepa.txt`. Green: `green-sepa.txt` (5 files, 153 tests). `tsc --noEmit` exit 0.

## Next

Car registration (DGT) modal, manager and the Road Trip DGT card.
