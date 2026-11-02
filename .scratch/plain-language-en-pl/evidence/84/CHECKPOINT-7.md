# #84 checkpoint 7: pets workspace and pet travel papers window

Date: 2026-11-02. Nothing committed.

## Done

- Pets workspace in plain English and Polish: title, subtitle, owner badge (the existing key was ignored before), step counts, statuses, target date (`formatTripDate`), "Both" partner label, microchip rule (now read from the existing dictionary text instead of a fixed English copy), flight, train and RIVIA cards, clinic list.
- The Polish title no longer says the pets are cats ("Wymogi Weterynaryjne i Podróż Kotów" → "Zwierzęta: dokumenty, podróż i weterynarz").
- Broken "$\le$" text on the train card now reads "up to 10 kg".
- "RIVIA Verified" badge (not supported by the clinic data) now says "Saved clinic list"; "24H ICU" uses the existing "Open 24 hours" key.
- Empty list now shows "No steps yet. Add the first one." (the key existed but was never shown).
- Delete asks in the chosen language using the existing `tasksUI.deleteConfirm` text; tick, edit and delete buttons have labels that name the step; the tick button reports `aria-pressed`.
- Add and edit windows are labelled dialogs; every field label is linked to its field; status and partner options are translated; inputs, selects and Cancel/Save buttons are 44 px; header buttons and phone links are 44 px.
- Clinic services are translated at display time (`localizeVetSpecialty`); clinic names, addresses and phones stay as they are.
- Pet travel papers window: labelled dialog, plain title and subtitle (says the printed pass is in English), translated close label. Print button and print view unchanged (#85).
- User text (step names, descriptions, notes, rules, pet type and names) is shown exactly as saved.

## Tests

- Red: `red-pets.txt` (2 failures). Green: `green-pets.txt` (6 files, 40 tests). `tsc --noEmit` exit 0 (`tsc-pets.txt`).

## Next

Browser check in English and Polish at 1440x900 and 390x844, then docs, evidence files and the full gates.
