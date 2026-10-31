# Independent review brief — #69 (read-only)

You are an INDEPENDENT, STRICTLY READ-ONLY reviewer for GitHub issue WPatryk/vlcHousing#69 "Choose tonight's stopping
town and search for a hotel". Implementation family: OpenAI codex/gpt-6.1-sol only. You (Anthropic Claude) are from a
family that contributed no code to this ticket.

Checkout: `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (folder name historical), branch
`feat/69-tonight-stop-hotel-search`. Base: origin/master `0fea49ba89fc6484ac6eb224823c7f4626384df2` (#66–#68 merged).
Candidate SHA: in your task prompt (pushed). Review `git diff 0fea49ba89fc6484ac6eb224823c7f4626384df2..<candidate>`
(the first commit on the branch only adds coordinator records).

READ-ONLY: no file edits, commits, pushes, checkout/reset/stash, PR/issue changes, servers, watching or polling, no
database writes outside a throwaway temp dir. You may read files, run read-only git, and run focused unit tests
(`corepack pnpm@9.15.5 exec vitest run <file>`) after `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in
PowerShell, if they leave tracked files untouched. Record `git rev-parse HEAD` and `git status --short` at start and
end. Never ask questions.

## Check

1. Ticket: `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` section 7 → #69, plus sections 2, 5, 8 and 8a;
   live criteria `.scratch/adjustable-road-trip-final/evidence/69/issue-live.md`. Builder brief
   `evidence/69/BUILDER-BRIEF.md`.
2. Contracts that must be used, no parallel path: #66 (`evidence/66/HANDOFF.md`, `WRITER-INVENTORY.md`: saves via
   `saveCompleteTripAction` + `expectedPlanVersion`, `TripVersionContext`, `TripWriteFeedback`, `assertTripOnline`),
   #67/#68 (`evidence/67/HANDOFF.md`, `evidence/68/HANDOFF.md`: day rules kept when absent, server "today" only via
   `serverNow()`). Check that the new `booking_url` is preserved by every other stay writer (lock, cancel/release,
   booking, apply/undo, A72 upgrade) and that the #67/#68 rules are untouched.
3. Candidates: only listed overnight towns on the active composed route, from recorded position, honouring day rules,
   breaks, daylight and booked stays; "within another N hours" semantics; "nothing fits" explained, nothing invented;
   choosing never creates a check-in or advances progress; client AND server agree (`assertTonightStopWrite`).
4. Google Maps hotel search links correctly encoded (Polish/Spanish diacritics); no claims about live prices,
   availability, parking security or height clearance.
5. Tentative/booked mapped to held (`suggested`)/booked (`locked`); booked stays fixed until explicit release; EN/PL
   explanation that app release does not cancel the real reservation. Booking URL accepted only as http(s) and rendered
   safely (no script URLs, `rel="noopener noreferrer"` on external links).
6. Saved details reopen consistently in day cards, the Overnight Stay Vault and current travel documents (decision 8:
   pocket card keeps compact contacts — judge it).
7. Additive nullable column, idempotent migration, fresh and existing SQLite; `computeSavedTrip` daylight-free.
8. Section-5 protections, plain language EN/PL, controls ≥ 44 px.
9. Tests: red baseline real, plausible failure modes, nothing weakened (several existing test files changed — check each
   change is an extension, not a weakened expectation); complexity ≤ 10 (`evidence/69/complexity.md`).
10. Documentation (8a): `AGENTS.md`, `CONTEXT.md`, `evidence/69/HANDOFF.md`, batch records accurate against the diff.

Receipts: builder `evidence/69/VERIFICATION.md`; coordinator `evidence/69/coord-gates.txt`, `coord-typecheck.txt`,
`coord-verify.txt`, `coord-e2e.txt`; browser `evidence/69/browser/` (Playwright Chromium).

## Verdict

First line exactly `VERDICT: CLEAR <candidate SHA>` or `VERDICT: NOT CLEAR <candidate SHA>`; then numbered findings
(severity blocking/non-blocking, file:line, concrete failure scenario, suggested fix); then HEAD/status receipts.
