# Ticket 82 implementation handoff

Uncommitted candidate for the coordinator. Base `9cf238fb668df0b67c777236aab2ac9c50277100`, branch `feat/82-plain-language-overview`. Implementation, copy, tests and documentation: OpenAI GPT-6.1-sol. No nested agents. Independent review and delivery are pending; this ticket is not complete.

## What changed

- The overview explains preparation progress and the next tasks in English and Polish. Four-part weights, score thresholds, calculations and task ranking stay unchanged. High scores no longer claim legal approval. Generated details distinguish completed task steps from bookings and replace unsupported claims of checked fees, packed essentials and tax exemption with instructions to check them.
- Personal/shared tasks, priority and full timeline tables use selected-language stage/topic/owner/status/date labels. Stored titles, notes and names remain intact. Forms cover add/edit, required title/date guidance, saving and uncertain saves. Task completion messages appear after a confirmed save, translate the exact title and Undo together, and change language while still open. Failed completion or undo gets recovery guidance without raw server details. Edit/delete failures keep their recovery text.
- Calendar controls explain subscription updates versus a one-time downloaded file. Partner labels, QR accessibility text, copy success and copy refusal use the screen language. A refused clipboard write tells the person how to copy manually. URLs, QR data, export tokens and server export responses stay unchanged.
- Warsaw inventory, room/category choices, condition labels, summaries, filters and item forms use both languages. Readings, quantities, estimated amounts and exchange-rate calculations retain their meanings. Invalid quantity/value guidance follows existing native number limits; the form retains minimum quantity 1, whole-number quantity steps, non-negative value and 10 PLN value steps. Blank quantity retains its previous default of 1. Known options translate for display; unknown text remains as entered.
- Meter readings have natural selected-language invalid/lower-final instructions, labels, units and differences. Key buttons identify the affected key type and use 44 px targets. Built-in meter/key descriptions translate; custom names and locations remain untouched. The screen says meter/key edits remain on the open page. The existing photo toggle is described as a reminder, not an upload.
- The handover preparation form explains the intended Polish document language and translates people, address, type and notes controls. Official print content, declarations and generated Polish document text are unchanged for ticket 85. A draft is labelled “Review before signing”, not automatically ready to sign.

## Contracts and deliberate choices

1. Reuse the existing dictionary, language provider, trip date/money formatting and notification store. Notification text can be a function of the current language; existing plain-string producers remain supported. This is used by the three task completion callers and inventory feedback, with no new dependency or translation framework.
2. Forms keep error flags/field identities in state and choose their explanation during rendering. Server actions, payloads, database schema, legal/calculation rules, ownership and trip/booking protections are unchanged. Raw unexpected errors are not shown. A missing response is described as uncertain, not proof that nothing was saved.
3. The readiness calculator accepts the display language for generated descriptions. Its default remains English for existing callers; the mounted overview passes its current language and recomputes descriptions when it changes. Saved task and pet text is preserved, even if it remains in another language.
4. Count labels use “Tasks: N” / “Zadania: N” and similar wording where needed. British date presentation reuses the existing calendar-date formatter without shifting the date. Rent/deposit summaries retain cents through the existing money formatter.
5. Short condition options fit narrow fields; the item form explains “good = minor wear” and “used = still working” below the field, where it can wrap. Existing condition codes and Polish print meanings are unchanged.
6. Removed the redundant invalid-item toast because the field explanation already shows the problem and the toast covered the form on a narrow screen. Confirmed saved-item notifications remain.
7. The guide previously gave calendar interiors to 85, but the live 82 acceptance criteria explicitly include subscription controls. The ownership table now assigns those controls to 82 and keeps ICS/export content/responses with 85.

8. User text is inserted with literal replacement callbacks, so characters such as `$&` stay unchanged in task messages, confirmations and accessible names. The four overview section cards are native buttons, with keyboard access. Both have focused regression tests.

## Known limits and earlier behavior kept

- The overview document-date card still uses its existing default dates when no dates are supplied. Warsaw document people, address, notes and meter/key defaults are also unchanged. This language work does not turn those existing examples into verified household facts or introduce persistence for meter/key drafts.
- The existing empty-inventory condition calculation defaults to 100, and readiness calculations include default scores when records are absent. These calculations were not changed; the score is now explained as preparation progress rather than legal readiness.
- Existing saved user/pet/task text can remain in its original language. Known room/category values and built-in defaults translate at display time; no saved record is rewritten.
- Official Polish print internals remain 85. No external calendar account or subscription-refresh behavior was tested. Actual iPhone/Safari and Android/Firefox checks remain open under 71.
- T3 opened the local app, but two snapshots returned `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` The documented Playwright fallback supplies the screenshots and measurements.
- Normal verification retains earlier warnings in the untouched map component. No new lint warning was introduced.

## Files and proof

Exact candidate source/test/guidance files: `CHANGED-FILES.md` and `source-manifest.json`. State coverage: `INVENTORY.md`. Commands, results, repair history, browser limitations and preservation checks: `VERIFICATION.md`. Current captures live only in `browser/`.

The coordinator owns checklist/ledger/resume updates, commit, independent review, PR, delivery and PC power. Preserve the incoming untracked PR body and local bin. Do not commit `historical-before.zip` or the implementation edit scripts. Historical files must be restored to the saved incoming bytes after the full browser run; current 82 evidence is kept separately.

Final check results and cleanup are appended below after the full isolated run finishes.

## Final receipts and contributors (2026-11-01)

Final checks on the unchanged 32-file candidate: typecheck exit 0, pinned `pnpm verify` exit 0 (1,334 unit tests), full isolated `pnpm test:e2e` 111 passed / exit 0. EN/PL 1440×900 and 390×844 screenshots were read: no errors, no overflow, touched controls at least 44 px. Historical files were restored (572 hashes match). Details and six screenshot findings that were not fixed: `VERIFICATION.md` "Final receipts".

Contributors: OpenAI GPT-6.1-sol wrote all source, tests, guidance and the two test repairs. Anthropic Claude Opus 5.5 ran the final checks, read the screenshots and wrote these records. Because the work is mixed OpenAI + Anthropic, an independent Google review is required. No review has run yet.

## Visible fixes after the screenshot review (2026-11-01, Anthropic Claude Opus 5.5)

The coordinator asked for four of the six screenshot findings to be fixed before review. Source, test and guide changes in this pass were made by Claude Opus 5.5.

- Polish Title Case: removed the CSS `capitalize` class from readiness part statuses and timeline topic buttons. The dictionary already has sentence case in both languages.
- Overview money: the overview's own `€`-first formatter is gone. Savings, saved expenses, rent and deposit all use the shared `formatMoney` with the selected language and currency ("15 000,00 €", "€15,000.00"). Amounts and the EUR→PLN rate are unchanged; the summary now shows cents like the readiness card.
- Warsaw value card: "≈ €12 476,74 EUR" is now "≈ 12 476,74 €" (one currency sign, `formatMoney`). The value was already rounded to cents.
- Clipped selects on phones: the task add/edit forms put Stage and Topic on separate rows below 640 px, and the Warsaw item form does the same for Room and Category. Labels are unchanged. The new browser check found the Category case as well as the reported Stage case.
- `docs/language-guide.md`: one sentence on not using `capitalize` on translated text and on giving long-option selects their own row on phones.
- Browser checks added to `e2e/overview_language.spec.ts`: savings amount format, readiness parts shown with the same letters as written (catches CSS case changes), the money topic button as written, the Warsaw value with one currency sign, and every select in the checked dialogs/screens wide enough for its longest option (measured with the browser's own `max-content` width). The select check failed first on the old layout (`visible-select-red-3.txt`: Stage and Topic) and passes now.

Left as they are, with reasons in `OTHER-TICKET-FINDINGS.md`: the DGT "79 of 60 days" calculation defect (#84) and English saved road-trip day tasks (#85; no safe way to tell app text from household edits).

Contributors are now OpenAI GPT-6.1-sol and Anthropic Claude Opus 5.5 for source/tests/docs. An independent Google review is required; no review has run yet.
