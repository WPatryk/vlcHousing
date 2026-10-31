# Independent review brief — #68 (read-only)

You are an INDEPENDENT, STRICTLY READ-ONLY reviewer for GitHub issue WPatryk/vlcHousing#68 "Choose a different departure
time for an individual day". Implementation family: Anthropic Claude Opus 5.5 only (GPT was out of usage). You (Google
Gemini) are from a family that contributed no code.

Checkout: `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (folder name historical), branch
`feat/68-day-departure-exception`. Base: origin/master `b084da3fc5243a7b67768be8013b72ba4fcf8cb0` (#66, #67 merged).
Candidate SHA: in your task prompt (pushed). Review `git diff b084da3fc5243a7b67768be8013b72ba4fcf8cb0..<candidate>`
(the first commit on the branch only adds coordinator records).

READ-ONLY: no file edits, commits, pushes, checkout/reset/stash, PR/issue changes, servers, watching or polling, no
database writes outside a throwaway temp dir. You may read files, run read-only git, and run focused unit tests
(`corepack pnpm@9.15.5 exec vitest run <file>`) after `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in
PowerShell, if they leave tracked files untouched. Record `git rev-parse HEAD` and `git status --short` at start and
end. Never ask questions.

## Check

1. Ticket: `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` section 7 → #68, plus sections 2, 5, 8 and 8a;
   live criteria `.scratch/adjustable-road-trip-final/evidence/68/issue-live.md`. Builder brief
   `evidence/68/BUILDER-BRIEF.md`.
2. Contracts that must be used, no parallel path: #66 (`evidence/66/HANDOFF.md`, `WRITER-INVENTORY.md`: saves via
   `saveCompleteTripAction` + `expectedPlanVersion`, `TripVersionContext`, `TripWriteFeedback`, `assertTripOnline`) and
   #67 (`evidence/67/HANDOFF.md`: dated day rules, `previewDrivingAllowance`, `DrivingAllowancePanel`, rules kept when
   absent). Check that `day_departure_times` is also kept when absent from direct saves and preserved by every other
   writer, and that #67 behaviour is unchanged.
3. Planner purity; normal start unchanged elsewhere; local-day correctness across Warsaw/Madrid using existing time
   helpers; no rewriting of past driving or recorded progress; daylight waits; #62 early final-day rule unchanged except
   the documented final-day exception (decision 4) — judge whether that is acceptable.
4. Booking conflicts shown, arrival confirmation, infeasible saves rejected client AND server.
5. Additive nullable column, idempotent migration, fresh and existing SQLite; `computeSavedTrip` daylight-free;
   documents/stays/costs consumers updated.
6. **Time-dependence risk:** the builder reports the E2E journeys depend on the real server date being before
   4 Nov 2026 (server judges "today" by its own clock, `actions.ts` uses `new Date()`). Decide whether this makes CI fail
   after 4 Nov (a blocking regression for every later PR/master run) and, if so, what the smallest deterministic fix is.
7. Section-5 protections, plain language EN/PL, controls ≥ 44 px.
8. Tests: red baseline real, plausible failure modes, nothing weakened; complexity ≤ 10 (`evidence/68/complexity.md`).
9. Documentation (8a): `AGENTS.md`, `CONTEXT.md`, `evidence/68/HANDOFF.md`, batch records accurate against the diff.

Receipts: builder `evidence/68/VERIFICATION.md`; coordinator `evidence/68/coord-gates.txt`, `coord-typecheck.txt`,
`coord-verify.txt`, `coord-e2e.txt`; browser `evidence/68/browser/` (Playwright Chromium).

## Verdict

First line exactly `VERDICT: CLEAR <candidate SHA>` or `VERDICT: NOT CLEAR <candidate SHA>`; then numbered findings
(severity blocking/non-blocking, file:line, concrete failure scenario, suggested fix); then HEAD/status receipts.
