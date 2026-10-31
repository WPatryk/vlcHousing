# #80 builder handoff

## Candidate state

Uncommitted builder candidate based on b47025c972c8bb5f73f04d56781f3839a994d4ee. Independent review and all delivery decisions belong to the coordinator. This is not a claim that the ticket is complete, approved, merged or deployed.

Contributing implementation/copy/documentation family: OpenAI (GPT-6.1-sol). User override restricts the run to GPT-family models; a fresh separate GPT reviewer replaces the planned cross-family review. No nested workers were launched. Coordinator owns commits, pushes, PRs, merges, issue changes, ledger and PC power.

## Delivered behavior

- Login offers Polski/English before authentication and uses selected-language instructions, partner descriptions, keypad labels, submitting text, PIN feedback and lockout recovery. Remaining attempts and retry seconds come from the existing server result. Authentication, rate limiting, cookie signing and error contracts are unchanged.
- Existing local-storage preference remains supported. The cookie supplies server-rendered language/title/description. Client switches update `html.lang`, title and description, and write the cookie even when local storage is unavailable. Reload and signing in retain the choice.
- Desktop/mobile menus, header, setup prompt, search chrome and built-in navigation/actions use everyday labels. Workspace IDs, routes, shortcuts, partner filtering and numeric meanings stay unchanged. Mobile menus and settings wrap long Polish text. Search workspace names reuse navigation labels; known app status/channel/category values are translated, while names, addresses and notes remain intact. Repeated English-only badges are omitted from rendering; search-index contracts remain available internally.
- Required setup and all four settings tabs use bilingual labels/help/statuses. Settings' countdown uses the selected language with the existing day count; the header uses the existing saved-place trip clock formatter. The misleading fixed Route A/town list is replaced by the selected-route label, saved cities and existing route-distance value.
- Client validation and structured server field issues keep field-specific selected-language explanations. All errors are visible above the form body, regardless of the active settings tab. Stale-plan and offline codes still reach `TripWriteFeedback`, including its reload button. The expected arrival-year rejection retains the supported 0100–9999 range in both languages. Unexpected failures explain how to reload/check an uncertain save without dumping raw diagnostics. No safe-save, previous-plan, route, booking or progress rule changed.
- Diagnostics shows an explicit loading/retry state rather than assuming an unavailable response means a local/problem database. Session descriptions are built from structured state in the selected language. Backup downloads retain the server filename and content; failed downloads get a translated retry explanation. No diagnostic API or backup format changed.
- Shared notification labels and dismissal controls, currency-input labels/decimals, header/nav numbers, the shared setup/settings route-distance helper and offline banner are localized. The banner describes possible cached pages without claiming all documents/maps are ready. The worker's bare text fallback is explicitly bilingual, since it may run without a loaded preference.

## Inventory and state ownership

Both-language source review covers each #80 row. The proof column distinguishes actual browser checks from source/unit checks. Later-ticket ownership is recorded in `docs/language-guide.md`; interiors are not claimed delivered by #80.

| Surface | States checked | Proof / owner |
| --- | --- | --- |
| Login | Initial/empty PIN, selected partner, keypad input/clear/delete, wrong PIN, remaining attempts, temporary lockout, submitting, language switch and reload | #80; browser matrix and login-error test; existing authentication suite covers lockout/session. Pending label source review. |
| Language and page metadata | Default EN, stored PL/EN, cookie server render, mounted switch, reload, browser storage unavailable | #80; provider tests and browser response/DOM checks. |
| Shared branding/header | Subtitle, filters, currency, route km, target countdown/date, search/tools tooltips, settings/document/calendar/Todoist entry buttons | #80; matrix screenshots and current date/formatter tests. Document/calendar interiors #85. |
| Desktop navigation | Two groups, all nine sections, counts, selected tab, URL and shortcuts | #80; matrix plus existing workspace journeys and search tests. Workspace content #81–#84. |
| Mobile navigation | Bottom controls, open/close all-sections menu, selected section, tool entries, Polish wrapping | #80; 390x844 matrix; existing real-service-worker mobile journey. |
| Search | Initial suggestions, workspace/action labels, saved-item summaries, partner filter labels, query, no results, clear, result count, keyboard selection/dismissal | #80; matrix normal/empty/action paths and existing search/filter unit suite. Document catalog descriptions #85. Saved user text preserved. |
| Setup prompt/form | Incomplete prompt, cities/date, required/invalid fields, saving, success, offline/server refusal and stale-screen reload | #80; source/provider tests, #66 setup browser cases and transaction regression suite. Legacy step 2–4 branches are unreachable in the current one-step form and are unchanged apart from required dictionary labels. |
| Settings: general | Cities/date, route display, date output, validation, saving/saved, reset draft, close, offline/uncertain/stale saves | #80; matrix, rendering tests, #66/#70 existing save and stale-version coverage. Reset loads a draft and explicitly says to save it. |
| Settings: pets | Type options, names, count, document/register help, save and field validation | #80; matrix and existing profile validation suite. Saved names/types are not rewritten. Pet workspace #84. |
| Settings: vehicle | Load/roof values, fitted switch, limit warnings, remaining capacity, field errors | #80; matrix and cargo/profile regression tests. Packing workspace #81. |
| Settings: income/rent | Tax/ZUS option labels, income, Warsaw building fees, available savings, expense split, derived amounts/percentages/monthly units | #80; matrix and currency input test; business calculations unchanged. Finance workspace #83. |
| Diagnostics | Loading, connected/degraded response, local/cloud labels, signed-in/guest/test session, failed request and retry, close | #80; matrix local/signed-in/failure; unit failed request. Cloud/guest/test/degraded labels source-reviewed; no cloud/production connection made. |
| Backup | Downloading, successful file download, HTTP/network failure recovery | #80; matrix actual isolated backup download; failure branch source-reviewed. Authenticated/anonymous endpoint contracts remain in existing E2E. JSON structure/keys unchanged. |
| Shared notifications | Empty container, labels, dismiss/action controls and wrapped messages | #80 controls; message producers and action labels belong to their area tickets. Existing toast-store tests remain. |
| Shared currency input | EUR/PLN choice, conversion preview, selected-language decimals, disabled/invalid states | #80; real rendering test and existing converter suite. Value, precision and exchange-rate semantics unchanged. |
| Offline | Banner/dismissal, document/pocket shortcuts, truthful availability wording, worker fallback | #80 shared wording; matrix offline save and existing mobile/offline suite. Document contents #85; queue/replay #81. |

## Terms and exceptions

The concise guide is `docs/language-guide.md`; current AGENTS and CONTEXT point to it. Main choices: Overview / Przegląd; Sections / Sekcje; Set up your move / Zaplanuj przeprowadzkę; Move settings / Ustawienia przeprowadzki; App status and backups / Stan aplikacji i kopie zapasowe. Internal module names are retained. Existing technical glossary definitions no longer prescribe technical UI wording.

Target arrival remains different from computed arrival; tentative remains different from booked; plan changes remain different from recorded progress. Official Spanish/Polish names and legal/tax percentages remain accurate. The existing settings pet requirements preserve their original substance; this ticket is not a legal review. ZUS/social/tax option amounts, saved defaults and formulas are unchanged.

Saved text with indistinguishable app/user origin is preserved (including legacy task titles, rooms and pet compliance notes). Known app choices can be translated at display boundaries; this is not a household-data rewrite. JSON/ICS/CSV keys, road identifiers, units and official form names are deliberate exceptions. Document search descriptions from the catalog remain #85's responsibility.

## Decisions and known limitations

1. Reuse the existing flat dictionary and native Intl formatting; no translation framework or dependency added. The number helper gained an optional selected-language argument only because header, navigation and currency controls have concrete callers; the existing default remains English for untouched consumers.
2. Keep structured action contracts unchanged. Unknown errors receive safe translated recovery text; field failures retain named explanations. Both profile callers use the same small field translator; no server/business logic changed.
3. Settings errors needed to be visible regardless of tab. A focused browser failure proved they were hidden on the income tab; the shared error summary fixes that within the agreed recovery scope.
4. Two diagnostics view helpers keep new functions below the complexity limit. Existing large render functions are not broadly refactored; their measured complexity does not increase. See complexity evidence for actual before/after numbers.
5. T3 preview opened/navigated, but two snapshots returned “Preview automation snapshot timed out after 15000ms.” Playwright was the permitted fallback. PNGs are inspected as actual rendered views. This does not claim T3 screenshots or physical iPhone/Safari/Android/Firefox acceptance; #71 stays open.
6. Focused shared-screen browser tests block the worker so deliberately intercepted status failures reach the page. The full existing mobile/offline journeys keep the real worker enabled; the focused intercept is not offline-cache proof.
7. Pre-existing search diagnostics/document actions have no callbacks in the mounted app's search invocation. Their existing no-op behavior is unchanged; header/mobile tool entries work. This unrelated navigation defect is recorded, not silently expanded into a feature fix. Search document descriptions and calendar/document interiors are explicitly owned by #85.
8. The existing settings metrics helper defaults its reference date to 2026-10-15 when no date is supplied. The settings countdown therefore is not a live-today calculation; #80 translates its existing day count without changing business logic. The header uses its separate current-clock trip anchor path. This pre-existing defect is outside the language change. Native date-input appearance follows browser/OS settings; explicit date readouts use the selected interface language.
9. The initial frozen install reported failure building optional better-sqlite3 (missing Windows C++ tooling for Node 24), while installation completed and required LibSQL checks ran. Nested `pnpm verify` initially selected globally installed pnpm 11; a checkout-local wrapper forces pnpm 9.15.5 for child commands. No global install/config change.
10. No environment files, main-checkout files or household/remote databases were read/copied. Only this isolated checkout's seeded `.e2e` databases were used. Coordinator records and prior dated evidence are preserved; 149 generated historical artifacts were restored byte for byte after full E2E; their trees have clean status. Four current setup captures are retained under #80.

## Verification and next step

See `VERIFICATION.md`, checkpoint and command logs for truthful final results and repair history. The coordinator must review the exact final source/test/doc candidate, add intended evidence (force-add if ignored), and perform delivery. Reuse the guide, ownership table, field translator, language provider and trip formatter in later tickets. Do not infer whole-app language acceptance from #80 or dictionary parity.

## Final local receipt

Ready for the coordinator's fresh GPT review. Typecheck exit 0; verify exit 0 (1,308 unit tests / 111 files, lint, production build); complete E2E exit 0 (103/103, 12.7 minutes, no retries). All 41 candidate file hashes match the manifest. Exact files: CHANGED-FILES.md. Final receipts and repair history: VERIFICATION.md.

46 current PNGs cover EN/PL desktop/mobile shared screens and setup/offline. The 320 measured buttons have a 44 px minimum; no unintended console/page error was accepted. T3's snapshot failure and the Playwright fallback remain explicit. Physical-phone acceptance, the inherited fixed-date settings countdown and pre-existing search tool callbacks remain as documented limitations.

HEAD and the index remain unchanged; no staged content, commit, push, PR, merge, issue change or power action. Owned app/test servers are stopped. Coordinator batch records are preserved. The coordinator still needs independent review and delivery; no claim of ticket completion is made.
