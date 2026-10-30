# Independent review brief — #66 (read-only)

You are an INDEPENDENT, STRICTLY READ-ONLY reviewer for GitHub issue WPatryk/vlcHousing#66 "Save a complete trip change
safely for both partners". The implementation was written only by OpenAI codex/gpt-6.1-sol; you are from a family that
contributed no code.

Checkout: `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves`, branch `feat/66-atomic-trip-saves`.
Base: origin/master `85797f776f83c6107a07bde1456751e2a959a97a`. Candidate SHA: given in your task prompt (pushed to
origin). Review `git diff 85797f776f83c6107a07bde1456751e2a959a97a..<candidate>`.

READ-ONLY means: no file edits, no commits, no pushes, no checkout/reset/stash, no PR/issue changes, no servers, no
watching or polling, no database writes outside a throwaway temp directory. You may read files, run `git` read
commands, and run unit tests only if they do not modify tracked files (`corepack pnpm@9.15.5 exec vitest run <file>`;
run `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in PowerShell first). Record `git rev-parse HEAD` and
`git status --short` at the start and end and report both. Never ask questions.

## What to check

1. Ticket brief: `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` section 7 → #66, plus sections 2
   (unattended rules), 5 (baseline protections) and 8a (documentation travels with the ticket). Live acceptance
   criteria: `.scratch/adjustable-road-trip-final/evidence/66/issue-live.md`.
2. Correctness of the complete save: settings + held-stop changes + arrival mirror in ONE transaction; no client-side
   sequence; no best-effort undo.
3. Plan-version precondition: the writer inventory (`evidence/66/WRITER-INVENTORY.md`) is complete against the actual
   code (search every insert/update/delete on `tripPlan`, `tripOvernightStays`, and `relocationProfile.moveDate`); every
   writer requires the version, with no optional bypass and no hidden last-write-wins; the version is checked and bumped
   in the same transaction; failures roll back.
4. Stale-screen UX: plain EN/PL message + reload path; both partners and direct calls; honest error on failure.
5. Offline: plan/stay edits do not claim success and are not queued; offline check-ins and their queue unchanged.
6. Preserved protections (#62, #63, #64, #65, D18, D22/D24, D23, held vs locked, daylight-free `computeSavedTrip`).
   In particular: are there any callers that now send a wrong/stale version (e.g. a component outside the
   `TripVersionContext` provider getting the default 0, the undo path, the settings modal, onboarding wizard,
   `useSyncedProfileDates`)? Could any existing journey be blocked for a legitimate single user?
7. Schema: additive only, idempotent, fresh and existing local SQLite tested.
8. Tests: real red baseline, assertions with plausible failure modes, no weakened expectations.
9. Complexity: new/touched functions ≤ 10 (`evidence/66/complexity.md`).
10. Documentation (section 8a): `AGENTS.md`, `CONTEXT.md`, `evidence/66/HANDOFF.md`, batch records — accurate against
    the diff. Missing or wrong documentation is a finding.

Verification receipts: builder `evidence/66/VERIFICATION.md`; coordinator rerun `evidence/66/coord-gates.txt`,
`coord-typecheck.txt`, `coord-verify.txt`, `coord-e2e.txt`; browser `evidence/66/browser/` (Playwright Chromium
fallback after the T3 preview snapshot timeout, see `browser-tools.md`).

## Verdict format

First line exactly `VERDICT: CLEAR <candidate SHA>` or `VERDICT: NOT CLEAR <candidate SHA>`. Then numbered findings,
each with severity (blocking / non-blocking), file:line, the concrete failure scenario and a suggested fix. Then the
HEAD/status receipts from start and end.
