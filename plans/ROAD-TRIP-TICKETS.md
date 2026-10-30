# Adjustable road trip — GitHub tickets

Published on 29 October 2026 after Patryk approved the complete breakdown. All 11 issues are open, labelled ready-for-agent and wayfinder:task. Their 13 native GitHub blocking links were read back and verified. Bodies were published from the approved draft. No application implementation has started.

## Tickets

| Draft reference | GitHub issue | Work | Blocked by | State at publication |
| --- | --- | --- | --- | --- |
| T1 | [#61](https://github.com/WPatryk/vlcHousing/issues/61) | Bring the working copy up to date without losing local work | None | Open |
| T2 | [#62](https://github.com/WPatryk/vlcHousing/issues/62) | Keep recorded progress when departure and arrival are set | [#61](https://github.com/WPatryk/vlcHousing/issues/61) | Open |
| T3 | [#63](https://github.com/WPatryk/vlcHousing/issues/63) | Protect recorded progress when changing the Polish entry leg | [#61](https://github.com/WPatryk/vlcHousing/issues/61) | Open |
| T4 | [#64](https://github.com/WPatryk/vlcHousing/issues/64) | Use the researched shorter German motorway connection | [#61](https://github.com/WPatryk/vlcHousing/issues/61) | Open |
| T5 | [#65](https://github.com/WPatryk/vlcHousing/issues/65) | Record our location by selecting a town on the route | [#61](https://github.com/WPatryk/vlcHousing/issues/61) | Open |
| T6 | [#66](https://github.com/WPatryk/vlcHousing/issues/66) | Save a complete trip change safely for both partners | [#62](https://github.com/WPatryk/vlcHousing/issues/62), [#63](https://github.com/WPatryk/vlcHousing/issues/63) | Open |
| T7 | [#67](https://github.com/WPatryk/vlcHousing/issues/67) | Change today's driving allowance and recalculate the remaining trip | [#66](https://github.com/WPatryk/vlcHousing/issues/66) | Open |
| T8 | [#68](https://github.com/WPatryk/vlcHousing/issues/68) | Choose a different departure time for an individual day | [#67](https://github.com/WPatryk/vlcHousing/issues/67) | Open |
| T9 | [#69](https://github.com/WPatryk/vlcHousing/issues/69) | Choose tonight's stopping town and search for a hotel | [#68](https://github.com/WPatryk/vlcHousing/issues/68) | Open |
| T10 | [#70](https://github.com/WPatryk/vlcHousing/issues/70) | Restore the previous plan after reopening the app | [#69](https://github.com/WPatryk/vlcHousing/issues/69) | Open |
| T11 | [#71](https://github.com/WPatryk/vlcHousing/issues/71) | Check the complete trip flow on both travel phones | [#64](https://github.com/WPatryk/vlcHousing/issues/64), [#65](https://github.com/WPatryk/vlcHousing/issues/65), [#70](https://github.com/WPatryk/vlcHousing/issues/70) | Open |

Only #61 is initially unblocked. After it is completed, #62, #63, #64 and #65 can start independently. The first kickoff deliberately executes #61, then #62, then #63; #62 does not become an extra GitHub blocker for #63.

## First batch

Use [KICKOFF-FIRST-TICKETS.md](KICKOFF-FIRST-TICKETS.md) in a new GPT implementation conversation with its own T3 worktree based on current remote master.

- Implementation: codex / gpt-6.1-sol, reasoningEffort medium, serviceTier default.
- Separate read-only reviewer: Claude personal Opus 5.5; Google if unavailable, confirmed against the live catalog.
- Scope: #61–#63 only. The prompt includes application changes within those issues, tests, independent review and the established PR/exact-head merge gate. Master merges auto-deploy; production database statements and manual production deployment are excluded.
- The current planning conversation only created issues and wrote instructions. It did not launch a new conversation, dispatch implementation or start a timer.

Short starter to paste into that conversation:

> Read D:/workspace/vlcHousing/vlcHousing/plans/KICKOFF-FIRST-TICKETS.md and execute its first-ticket batch: GitHub issues #61, #62 and #63. Keep implementation in the GPT family and follow the prompt's isolation, test, independent-review and delivery rules.

The main checkout contains uncommitted planning files. A new worktree does not automatically receive them; the kickoff explains the narrow import and preservation steps.

## Sources

- [Agreed complete plan](001-adjustable-road-trip.md)
- [Approved breakdown and acceptance criteria](002-road-trip-ticket-breakdown.md)
- [Machine-readable issue register](road-trip-ticket-register.json)
- Published body snapshots: road-trip-ticket-bodies/01.md through 11.md.

Treat GitHub as the live issue-status source after publication; this table records the creation state. Unrelated existing issues were not changed.

