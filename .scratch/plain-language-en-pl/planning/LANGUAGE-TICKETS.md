# Plain language and English/Polish — tickets and unattended pickup

Published 31 October 2026 after Patryk approved the final scope, seven-ticket breakdown and unattended rules.

## Tickets

| Order | Issue | Work | Must finish first |
| --- | --- | --- | --- |
| 1 | [#80](https://github.com/WPatryk/vlcHousing/issues/80) | Use plain English and Polish on shared screens and navigation | [#70](https://github.com/WPatryk/vlcHousing/issues/70) |
| 2 | [#81](https://github.com/WPatryk/vlcHousing/issues/81) | Use plain English and Polish for road trips and packing | [#80](https://github.com/WPatryk/vlcHousing/issues/80) |
| 3 | [#82](https://github.com/WPatryk/vlcHousing/issues/82) | Use plain English and Polish for overview, tasks and Warsaw handover | [#80](https://github.com/WPatryk/vlcHousing/issues/80) |
| 4 | [#83](https://github.com/WPatryk/vlcHousing/issues/83) | Use plain English and Polish for housing and household finances | [#80](https://github.com/WPatryk/vlcHousing/issues/80) |
| 5 | [#84](https://github.com/WPatryk/vlcHousing/issues/84) | Use plain English and Polish for pets and settling into Valencia | [#80](https://github.com/WPatryk/vlcHousing/issues/80) |
| 6 | [#85](https://github.com/WPatryk/vlcHousing/issues/85) | Use clear English and Polish around documents, printing and exports | [#80](https://github.com/WPatryk/vlcHousing/issues/80) |
| 7 | [#86](https://github.com/WPatryk/vlcHousing/issues/86) | Check plain language and English/Polish coverage across the whole app | [#81](https://github.com/WPatryk/vlcHousing/issues/81), [#82](https://github.com/WPatryk/vlcHousing/issues/82), [#83](https://github.com/WPatryk/vlcHousing/issues/83), [#84](https://github.com/WPatryk/vlcHousing/issues/84), [#85](https://github.com/WPatryk/vlcHousing/issues/85) |

All seven issues are open and labelled ready-for-agent and wayfinder:task. All seven published bodies, eleven batch blocking edges and the additional #71-to-#81 acceptance link were read back and verified. Ready labels mean specified for agent work, not that a blocker can be ignored.

Progress checked 31 October 2026: #69 and #70 are merged and closed, and final batch documentation is merged in PR #89. Latest master checks passed (1,302 unit tests; 96 browser cases passed first time, two on retry). **#80 is now unblocked and is the next ticket to pick up.** The seven language tickets remain open; no language implementation thread was found in the current project thread list. Pick numeric order, one reviewed/merged ticket at a time. Area tickets #81–#85 depend on #80, not on each other: if one cannot complete safely, the run can continue with independent areas. #86 waits for all area tickets.

The actual-phone ticket #71 also depends on #81 (travel wording), in addition to its original dependencies. No unrelated issue was changed or new parent issue invented.

## Scope confirmed

The whole application is included: all nine workspaces, login/setup/settings/navigation/search, controls, errors/notifications, accessible labels, offline states and document/export interfaces. Every area changes plain wording and English/Polish together. Missing runtime text outside the dictionary is part of the work.

Official document names and necessary recipient-language content stay accurate, with simple explanations. User-authored data and substantive calculations/legal meaning stay unchanged. Inspect actual screens/states rather than calling matching dictionary keys complete.

## Unattended decisions approved

- Friendly direct English and natural Polish; individual phrases chosen by the builder with independent bilingual review.
- Whole-app run in the seven-ticket order; working, tested tickets delivered one at a time.
- Claude coordinator, GPT-first builder; Claude continues building on genuine GPT quota/provider failure; independent uninvolved-family review, normally Google for mixed contributions.
- Scope-limited source/test/docs changes, reviewed PRs and gated merges go live without routine approval pauses when the kickoff is launched.
- Documentation and next-ticket handoff travel with every ticket.
- Unrelated bugs are logged; affected work stays unfinished if trustworthy verification cannot pass. Never weaken checks or expand scope quietly.
- Three unsuccessful repair attempts at the same unexpected failing check, or four review rounds without approval, stops that ticket. Preserve it and continue only independent work.
- **No fixed time/date cutoff.** Today's completion is an aim, not a guarantee.
- Keep awake while working; owned-helper cleanup and ten-minute idle-only sleep at the end, skipping suspension if another active batch needs the PC.
- Physical iPhone/Safari and Android/Firefox checks remain explicitly open unless actually performed.

## Kickoff

Use [KICKOFF-PLAIN-LANGUAGE-EN-PL.md](KICKOFF-PLAIN-LANGUAGE-EN-PL.md) in a new Claude personal Opus 5.5 conversation with full access and a separate T3 working copy from freshly fetched master, initial branch feat/80-plain-language-shared.

Short starter:

> Read D:/workspace/vlcHousing/vlcHousing/plans/KICKOFF-PLAIN-LANGUAGE-EN-PL.md and execute the seven-ticket language batch unattended. Follow its GPT-first building, independent review, tests, per-ticket documentation, gated merges and keep-awake/idle-only sleep rules. There is no fixed time cutoff.

If #70 is still open, do not launch a duplicate earlier batch; this kickoff's preflight reports the blocker and ends without implementation or interfering with another run's power state.

No implementation conversation, builder, keep-awake process or sleep helper has been started by publication of these files.

## References and verification

- [Full language plan and checked findings](003-plain-language-and-complete-translations.md)
- [Main project work list](ROAD-TRIP-TICKETS.md)
- [Issue register](language-ticket-register.json)
- Published body snapshots: language-ticket-bodies/01.md through 07.md.
- [Sleep helper](language-run-sleep-helper.ps1) was syntax-checked and executed only with -IsDryRun; it never suspended the PC during preparation.
- The main dictionaries matched in the source audit; actual screens still have fixed English/Spanish and awkward Polish. Final acceptance must review those outputs, not repeat the dictionary test.

GitHub is the live issue-status source. This index records publication and agreed execution rules.

