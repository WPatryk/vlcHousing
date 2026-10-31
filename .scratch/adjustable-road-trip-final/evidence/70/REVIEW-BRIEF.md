# Independent review brief — #70 (read-only)

You are an INDEPENDENT, STRICTLY READ-ONLY reviewer for GitHub issue WPatryk/vlcHousing#70 "Restore the previous plan
after reopening the app". Implementation families: OpenAI codex/gpt-6.1-sol (round-1 build) and Anthropic Claude Opus 5.5
(round-2 repair, after GPT hit its usage limit). You (Google Gemini) are from a family that contributed no code.

Checkout: `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (folder name historical), branch
`feat/70-restore-previous-plan`. Base: origin/master `c9dc81a47368289087fa7f7dc530c1abde7b141a` (#66–#69 merged).
Candidate SHA: in your task prompt (pushed). Review `git diff c9dc81a47368289087fa7f7dc530c1abde7b141a..<candidate>`
(the first commit on the branch only adds coordinator records).

READ-ONLY: no file edits, commits, pushes, checkout/reset/stash, PR/issue changes, servers, watching or polling, no
database writes outside a throwaway temp dir. You may read files, run read-only git, and run focused unit tests
(`corepack pnpm@9.15.5 exec vitest run <file>`) after `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in
PowerShell, if they leave tracked files untouched. Record `git rev-parse HEAD` and `git status --short` at start and
end. Never ask questions.

## Prior rounds

Round 1 (Claude, before Claude contributed code) — NOT CLEAR on 8716e11:
`.scratch/adjustable-road-trip-final/evidence/70/review-round-1.md`.
(1) BLOCKING — household Settings saves with an unchanged `moveDate` overwrote `previous_plan` (`claimPlanVersion` always
captured; `updateRelocationProfileAction` claims whenever `moveDate` is present; `SettingsModal` always sends it).
(2) dead `replanUndone`/`replanUndoFailed` copy and stale comment; (3) preview showed raw node ids and empty separators;
(4) Undo opened the panel without scrolling/focus.
Builder responses (Claude repair): `claimPlanVersion(tx, version, { shouldCapturePreviousPlan = true })`;
`updateRelocationProfileAction` passes `false` unless the arrival date changes (version still bumps, stale screens still
rejected); dead keys removed EN/PL, comment fixed; `PreviousPlanStays` resolves town names and drops empty fields; Undo
scrolls to and focuses `#previous-plan-title`. Evidence: `red-r2-profile-save.txt`, `green-r2-profile-save.txt`, HANDOFF
decisions 1 and 9, VERIFICATION R2 section. Verify all four are resolved and that every OTHER version-claiming writer
still captures correctly. No other unresolved objections.

## Check

1. Ticket: `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` section 7 → #70, plus sections 2, 5, 8 and 8a;
   live criteria `.scratch/adjustable-road-trip-final/evidence/70/issue-live.md`. Builder brief
   `evidence/70/BUILDER-BRIEF.md`.
2. Contracts: #66 (`evidence/66/HANDOFF.md`, `WRITER-INVENTORY.md`), #67/#68 day rules and `serverNow()`, #69
   (`evidence/69/HANDOFF.md`: `booking_url`, suggested/locked, `writeSuggestedStay` partial-update rule).
3. Capture: the single previous plan is written inside `claimPlanVersion` (`src/db/trip_version.ts`). Verify it holds
   the PRE-edit state for every writer that claims the version, that a failed/rejected edit cannot replace it (rollback),
   which writers do NOT claim the version and whether that matters (e.g. profile-only edits, check-ins), and that a
   restore itself sets a sensible previous plan. Only one previous plan; no history.
4. Restore: preview from current time (server `serverNow()`) and latest recorded progress; never deletes check-ins or
   moves progress back; booked stays never silently released/overwritten (decision 4); arrival change confirmed;
   infeasible restore explained and refused client AND server; hotel details and town ids restored exactly, including
   cancelled rows (decision 2) — check that restoring cancelled/held rows cannot revive a stale booking link or details
   the #69 fix was meant to clear; copy does not claim to cancel/restore outside bookings (EN/PL).
5. Undo replacement (decision 6): the old in-session `ReplanBanner` undo now opens the persisted preview. Confirm the
   existing undo journeys still work as tests claim, nothing regressed, and that no second path remains.
6. Additive nullable column, idempotent migration, fresh and existing SQLite; `computeSavedTrip` daylight-free. Size of
   the JSON snapshot is acceptable.
7. Section-5 protections, plain language EN/PL, controls ≥ 44 px.
8. Tests: red baseline real, plausible failure modes, nothing weakened (several existing test files changed — check
   each change); newer progress, competing edits, reload, save failure covered. Complexity ≤ 10.
9. Documentation (8a): `AGENTS.md`, `CONTEXT.md`, `evidence/70/HANDOFF.md`, `VERIFICATION.md` accurate against the diff.

Receipts: builder `evidence/70/VERIFICATION.md`, `e2e.txt`; coordinator `evidence/70/coord-r2-gates.txt`,
`coord-r2-typecheck.txt`, `coord-r2-verify.txt`, `coord-r2-e2e.txt`; browser `evidence/70/browser/` (Playwright Chromium).

## Verdict

First line exactly `VERDICT: CLEAR <candidate SHA>` or `VERDICT: NOT CLEAR <candidate SHA>`; then numbered findings
(severity blocking/non-blocking, file:line, concrete failure scenario, suggested fix); then HEAD/status receipts.
