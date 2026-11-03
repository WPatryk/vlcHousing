# Ticket 85 checkpoint 7: RIVIA wording and dates with a year (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- Finding 4: the RIVIA request no longer states that the vaccination is after the microchip ("Posterior a Microchip (Conforme)") or that the booster is valid ("Vacuna de refuerzo en vigor") for every pet. Both lines now ask the reader to check: "Comprobar que es posterior a la implantación del microchip", "Comprobar la fecha de validez en el pasaporte europeo". No new rule, no data change. Red `red-rivia-check.txt` → green `green-rivia-check.txt` (7 passed).
- Finding 8: `formatTripDate` (en-GB / pl-PL, read as UTC) gained `{ isWithYear: true }` (day, short month, year; no weekday). The four #85 callers now use it instead of `formatRelocationDate` (en-US, local time): "Printed on" in the contract check and tax summary, the pocket-card rabies date, the Swiss vignette dates. English now reads "20 May 2027"; Polish output is unchanged ("20 maj 2027"). Older callers of `formatRelocationDate` (header, settings, search) are untouched. Red `red-year-dates.txt` (3 failed, US order) → green `green-year-dates.txt` (24 passed). Edit script: `edit-year-dates.py` (byte-level, keeps CRLF).

Next: Spanish number and date formats in the fixed Spanish documents (finding 7), docs and final gates.
