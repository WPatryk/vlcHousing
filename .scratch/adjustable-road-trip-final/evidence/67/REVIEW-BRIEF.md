# Independent review brief — #67 (read-only)

You are an INDEPENDENT, STRICTLY READ-ONLY reviewer for GitHub issue WPatryk/vlcHousing#67 "Change today's driving
allowance and recalculate the remaining trip". Implementation families: OpenAI codex/gpt-6.1-sol (initial build) and Anthropic Claude Opus 5.5 (repair round 2,
after GPT hit its usage limit). You (Google Gemini) are from a family that contributed no code.

Checkout: `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (folder name historical), branch
`feat/67-day-driving-allowance`. Base: origin/master `3430f8fc20601ec269a422849b9868e26c1d69d2` (#66 merged).
Candidate SHA: in your task prompt (pushed). Review `git diff 3430f8fc20601ec269a422849b9868e26c1d69d2..<candidate>`
(the first two commits on the branch only add coordinator records).

READ-ONLY: no file edits, commits, pushes, checkout/reset/stash, PR/issue changes, servers, watching or polling, no
database writes outside a throwaway temp dir. You may read files, run read-only git, and run focused unit tests
(`corepack pnpm@9.15.5 exec vitest run <file>`) after `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in
PowerShell, if they leave tracked files untouched. Record `git rev-parse HEAD` and `git status --short` at start and
end. Never ask questions.

## Prior rounds

Round 1 (Claude reviewer, before Claude contributed code) — NOT CLEAR on 19d0f26: findings in
`.scratch/adjustable-road-trip-final/evidence/67/review-round-1.md`. Builder responses (repair commit, Claude):
see `evidence/67/HANDOFF.md` decisions 8–10 and `VERIFICATION.md` R2 section. Verify that blocking findings 1 and 2 are
resolved (re-run the reviewer's probes mentally or via the tests in `trip_workspace.test.ts` / `trip_allowance.test.ts`),
that finding 4 (rules kept when absent) is fixed, and that findings 3, 5, 6 are either fixed or honestly recorded as
decisions/limits. No other unresolved objections.

## Check

1. Ticket: `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` section 7 → #67, plus sections 2, 5, 8 and 8a;
   live criteria `.scratch/adjustable-road-trip-final/evidence/67/issue-live.md`. Builder brief
   `evidence/67/BUILDER-BRIEF.md`.
2. #66 contract (must be used, no parallel path): `evidence/66/HANDOFF.md`, `WRITER-INVENTORY.md`. Saves go through
   `saveCompleteTripAction` with `expectedPlanVersion`; UI uses `TripVersionContext`, `TripWriteFeedback`,
   `assertTripOnline`; drafts remount on version change.
3. Planner purity (no clock/I/O/randomness), 10 h default and block rules unchanged without an exception, today-only
   expiry by local date, "every remaining day" leaves completed days untouched, progress after midnight, already-
   driven estimate, farther stop never advances recorded progress, #62 early final-day rule unchanged.
4. Preview content (endpoint, driving vs breaks, daylight, nights, arrival, cost change, unknown tolls labelled never
   zero), explicit arrival acceptance, infeasible proposals inspectable but never savable (client AND server).
5. Persistence: additive nullable column, idempotent migration, fresh and existing SQLite; `computeSavedTrip`
   daylight-free; header/documents/map/stays/budget agree; partner sees same rules; every other writer preserves the
   rules (no writer silently drops `dayDrivingAllowances`).
6. Preserved protections from section 5 (#62–#65, held vs locked, D18, D22/D24, D23).
7. UX/plain language: the panel edits departure/arrival as free-text "ISO timestamp with offset" (e.g.
   `2026-11-03T12:00+01:00`). Judge whether this meets the batch's plain-language / usable-on-phone expectations and
   the ticket's "keep departure and desired arrival editable", compared with how `TripSettingsPanel` edits the same
   anchors. Controls ≥ 44 px; EN/PL.
8. Tests: red baseline real, assertions with plausible failure modes, nothing weakened. Complexity ≤ 10
   (`evidence/67/complexity.md`).
9. Documentation (8a): `AGENTS.md`, `CONTEXT.md`, `evidence/67/HANDOFF.md`, batch records accurate against the diff.
   Note the coordinator added "Decisions for Patryk to review" entries for #67 in `LEDGER.md`.

Receipts: builder `evidence/67/VERIFICATION.md`; coordinator `evidence/67/coord-gates.txt`, `coord-typecheck.txt`,
`coord-verify.txt` (1236 tests), `coord-e2e.txt` (86/86); browser `evidence/67/browser/` (Playwright Chromium fallback
after T3 preview snapshot timeouts).

## Verdict

First line exactly `VERDICT: CLEAR <candidate SHA>` or `VERDICT: NOT CLEAR <candidate SHA>`; then numbered findings
(severity blocking/non-blocking, file:line, concrete failure scenario, suggested fix); then HEAD/status receipts.
