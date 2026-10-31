# Execute the whole-app plain-language and English/Polish batch unattended

Prepared on 31 October 2026 after Patryk approved the scope, seven-ticket order and operating rules.

## 1. Scope and authority

Execute only these WPatryk/vlcHousing issues, preferably in this order:
1. https://github.com/WPatryk/vlcHousing/issues/80 — Use plain English and Polish on shared screens and navigation
2. https://github.com/WPatryk/vlcHousing/issues/81 — Use plain English and Polish for road trips and packing
3. https://github.com/WPatryk/vlcHousing/issues/82 — Use plain English and Polish for overview, tasks and Warsaw handover
4. https://github.com/WPatryk/vlcHousing/issues/83 — Use plain English and Polish for housing and household finances
5. https://github.com/WPatryk/vlcHousing/issues/84 — Use plain English and Polish for pets and settling into Valencia
6. https://github.com/WPatryk/vlcHousing/issues/85 — Use clear English and Polish around documents, printing and exports
7. https://github.com/WPatryk/vlcHousing/issues/86 — Check plain language and English/Polish coverage across the whole app

Read the complete live issue body, comments and native blockers before each ticket. The first ticket depends on #70. Check #69–#70 and their active work; do not duplicate or expand the earlier batch. #71 is separate actual-phone acceptance and must remain open without real-device evidence.

When Patryk submits this prompt to the implementation conversation, it authorizes the scoped application/source edits, tests, docs, feature-branch commits/pushes, PR creation, exact-head gated merges and completion updates for these seven issues. This overrides the usual test-only restriction only for this agreed language work. Each approved merge automatically deploys to production; those gated deployments are approved. No manual deployment or production data/database access is authorized.

There is **no fixed date or time cutoff**. Aim to complete the batch promptly, but do not trade checks for speed or promise completion today. Stop only when work is complete or cannot proceed safely under the failure rules.

This planning conversation created tickets and instructions only. It did not start this run, create a new conversation, start keep-awake, suspend the PC or implement anything.

## 2. Models and responsibilities

Main coordinator: claudeAgent_claude_personal / claude-opus-5-5, effort medium, fastMode false.
Implementation builder: codex / gpt-6.1-sol, reasoningEffort medium, serviceTier default.

Confirm IDs and option descriptors using orchestrator_capabilities at launch and before any switch. Use target.options in delegate_task; verify returned provider, model and options. Do not silently increase effort or substitute unsupported values.

Work one ticket at a time in the coordinator's isolated worktree:
- Delegate one builder with isolation shared; include the exact bound working-copy path. Shared here means that isolated working copy, never the main checkout.
- The builder edits code, copy, tests and documentation, and runs checks. It does not commit, push, open/merge PRs, close issues, watch PRs or change the PC's power state.
- The coordinator owns commits, delivery, issue status, the ledger and keep-awake/sleep. Avoid authoring implementation/copy changes yourself; if you do, record that family as a contributor.
- On a real GPT quota/provider failure, preserve and checkpoint WIP, inspect task status, then continue the same remaining work with a Claude personal Opus 5.5 builder (medium, fastMode false). Do not duplicate a still-active builder or discard its work.
- If the coordinator itself encounters a provider failure, preserve resumable records and use an available coordinator/provider continuation where supported; never claim an automatic fallback succeeded unless it actually did.

Independent reviewer:
- OpenAI-only implementation -> fresh Claude personal Opus 5.5 read-only review.
- Any mixed OpenAI/Anthropic implementation -> independent Google review, normally antigravity / gemini-3.8-flash-high after live capability confirmation.
- Claude-only implementation -> available independent GPT or Google review; Google is the default if GPT is unavailable.
- Record every contributing implementation/copy/documentation family, including repairs, and select an uninvolved family. Committing someone else's unchanged work alone is not authorship.

Every review round is a fresh delegate_task with a distinct stable clientRequestId and retained taskId. Include the original issue, agreed language rules, all earlier findings/responses, unresolved objections, exact base/head, handoffs and evidence. Do not continue a review by sending to its backing child thread.

Reviewers are strictly read-only: no edits, commits, pushes, PR/issue changes, watching or polling. Check the worktree/head after review. An unexpected reviewer mutation is not CLEAR; preserve it separately and report it in the ledger without silently adopting or deleting work.

## 3. Decisions already made; do not repeat the interview

- The entire application is in scope, including all nine workspaces and shared/login/setup/settings screens.
- Use short, friendly, direct English and natural Polish. Describe information and actions; remove management, military and aviation metaphors. Avoid literal Polish translations of awkward English. Prefer simple neutral Polish actions/statuses when grammatical gender is unnecessary.
- The agent chooses individual phrases with independent bilingual review. No phrase-by-phrase approval is needed.
- Preserve official names and required Spanish/Valencian/Polish recipient-language wording. Explain unfamiliar terms in the selected interface language and label intended document language.
- Preserve user-authored names, addresses, notes, listing content and messages. Do not rewrite the household's data or saved documents.
- Preserve financial/legal meaning, amounts, thresholds, dates, calculations and all trip/save/booking protections. If simplification could change meaning, retain the precise meaning, add a short explanation and record the choice.
- Existing internal symbol names need not change. Reconcile the user-facing glossary without mass renaming code or data.
- Related wording, translation lookup, language metadata, expected-error presentation and locale formatting changes are allowed. New features, business-rule changes, schema redesign, data migrations, new translation frameworks and unrelated bug fixes are excluded.
- Official/machine-required ICS/CSV tokens and legitimate names/units are not missing translations merely because they match across languages.
- Each finished ticket gets its own documentation/handoff before merge. A final docs-only pass is reconciliation, not the first documentation step.
- Actual iPhone/Safari and Android/Firefox checks can remain outstanding. Never claim an automated mobile Chromium pass tested the physical phones.

All reports use everyday words; commands, paths, IDs and model settings go in a separate technical-reference part.

## 4. Workspace, prerequisites and baseline

Use a NEW T3 conversation bound to a NEW isolated worktree from freshly fetched origin/master, initial branch feat/80-plain-language-shared. Configure the coordinator's chosen model and full-access mode in the launcher. Select the worktree with workspaceStrategy; changing shell directories does not bind a T3 workspace.

This prompt does not launch another top-level conversation. If the caller did not bind an isolated worktree, establish the supported T3 handoff before editing or serving. Never implement, test, seed, clean, reset or overwrite the main checkout D:/workspace/vlcHousing/vlcHousing or another worktree.

First do a brief read-only preflight:
1. Verify bound path, branch, status, gh identity WPatryk, live models and active PR/task state.
2. Check the first issue's blockers. If #70 is open or another run owns overlapping work, do not start a duplicate batch, run that earlier ticket or change its instructions. Write/report that this run cannot start yet and end. Do not sleep a PC being used by that other run.
3. Inspect existing work and preserve it. The main checkout contains uncommitted planning files; do not apply/drop shared stashes or import stale source/root docs.
4. Read current AGENTS, CONTEXT, issue-tracker/domain/triage configuration and every applicable skill. Use ticket-group-executor with ponytail, TDD where meaningful, cyclomatic-complexity and the Matt host CODEX guidance. Use writing-for-agents/domain-modeling for their relevant docs.
5. Read only these approved files from the main checkout, then copy with provenance into the isolated batch records: plans/003-plain-language-and-complete-translations.md; plans/LANGUAGE-TICKETS.md; plans/language-ticket-register.json; this kickoff; plans/language-run-sleep-helper.ps1. Do not copy the whole plans tree, stale AGENTS/ROADMAP, environment files or databases.
6. Create .scratch/plain-language-en-pl/ with this prompt as ACTIVE-GROUP-PROMPT.md, CHECKLIST.md, LEDGER.md, RESUME.md and evidence/<issue>/ plus evidence/FINAL/. Record all decisions, limitations and exact artifacts there.

Now start keep-awake as described below, then install/run checks only inside the isolated worktree.

Baseline source was 0fea49ba89fc6484ac6eb224823c7f4626384df2. Its master CI run 41173541309 failed a Polish complete-trip-save browser case, with 87 passed and two cases passing on retry. PR-head checks had passed earlier. This is historical evidence, not a current diagnosis: fetch the latest master, inspect #69–#70 handoffs and establish the actual new baseline. Do not hide existing failures or assume they disappeared.

## 5. Keep awake during work; sleep only after safe completion

Read C:/Users/wiecz/.claude/skills/keep-pc-awake/SKILL.md. Its engine was confirmed present when this prompt was prepared. Start only the batch's own hidden helper, record its PID/start time in RESUME, and check it at each ticket boundary/resume:

~~~powershell
$languageAwakeProcess = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-File','C:/Users/wiecz/.claude/skills/keep-pc-awake/keep-awake.ps1','-DurationMinutes','2880','-IntervalSeconds','60','-Label','vlc-language-en-pl'
$languageAwakeProcess.Id
~~~

The 48-hour engine expiry is a crash safeguard, not a work/merge deadline. Relaunch and record the new PID if it expires during an active run. Do not start recurring timers or a separate PR polling watcher.

At finish, including a safe stop:
1. Publish the final report, save checkpoints, record live versus unmerged work, stop only owned servers, and unwatch the batch's completed/abandoned PRs.
2. Verify and stop only this run's keep-awake PID.
3. If other agent work, another keep-awake run or another active batch still needs the PC, skip suspension and record why.
4. Otherwise launch the copied language-run-sleep-helper.ps1 hidden with -File. It waits ten minutes and suspends only if the keyboard/mouse have been idle for that entire period. Never execute that helper as a test with suspension enabled.
5. Record helper scheduling or the reason sleep was skipped and end the turn. Do not claim the PC actually slept just because scheduling succeeded.

The supplied helper is a file, so no fragile multiline -Command quoting is needed. Keep its fail-closed behavior: inability to check idle state means no suspension.

## 6. Ticket selection, independence and failure limits

Prefer numeric order. The first ticket depends on #70; the area tickets depend on the shared-screen ticket; the final pass depends on all area tickets. Follow live native blocking edges rather than inventing a strictly linear graph. Never start a blocked/assigned ticket.

A ticket is complete only when all its criteria have evidence, independent review is CLEAR, required checks pass for the reviewed commit, and it is merged through the gate. An open issue or a checked local box alone is insufficient.

Unattended rules:
- Choose the smallest conservative solution within the written scope; record meaningful choices in “Decisions for Patryk to review”.
- Fix defects introduced by this ticket. Log unrelated defects separately; do not quietly expand scope to fix them.
- If a pre-existing failure prevents trustworthy verification, leave the affected ticket unmerged/open. Do not weaken checks, add blanket retries or claim success.
- After THREE unsuccessful repair attempts at the same unexpected failing check, or FOUR completed review rounds without CLEAR, checkpoint the work, record the reason and leave the ticket open. Expected initial red tests are not failed repair attempts.
- Continue only with genuinely independent unblocked tickets from clean current master. Keep each unfinished branch/worktree; do not reset, clean or switch away over uncommitted work.
- No routine product/wording question waits for Patryk. Real permission limits are not waived: if an action is rejected and no safer authorized route works, mark the affected work unfinished and report the rejection's actual reason.
- Missing tool/reviewer/device evidence remains missing; use supported fallbacks and accurately report their limits.
- Never close an issue with an unmet acceptance item. If a shared prerequisite fails, leave its dependent tickets pending.

## 7. Build and verify each complete user journey

The issue is the detailed scope; the approved full-app plan is the coverage reference. Each area owns the text actually displayed in its journey, including messages supplied by calculations/actions, not only dictionary keys.

First ticket must leave a usable shared shell, language selection/metadata behavior and concise user-facing English/Polish terminology guide. Reuse existing locale and translation mechanisms. Only extract a helper after concrete callers justify it.

For each ticket:
1. Read current project guidance and ALL earlier language HANDOFF.md files. Identify actual surfaces/states, official-language exceptions, user content and existing regression coverage.
2. Record an inventory of screens/dialogs/messages and their owning ticket. Do not leave a surface ownerless between groups.
3. Inspect before changing. Write meaningful tests first for missing/wrong-language rendering, state/locale errors and relevant formatting. Do not create hundreds of assertions that mirror the dictionary, a banned-word wall, or guessed output.
4. Rewrite English and Polish together. Use actual current #69–#70 features, not the stale main checkout. Keep correct plain copy unchanged.
5. Map expected validation failures to helpful selected-language explanations without losing existing error contracts or stale-plan/offline protections. Unexpected errors get a useful translated fallback; diagnostic details are not dumped onto the user.
6. Localize app-authored display values/messages, not stored user content or machine keywords. If saved text's origin cannot be distinguished safely, preserve it and document the limitation instead of rewriting records.
7. Review normal, empty, invalid, loading, saved, rejected and offline states where applicable. Matching dictionary keys alone does not prove coverage.
8. Inspect actual EN/PL views at 1440x900 and 390x844, touched controls at least 44px and no touched console/page errors. Long Polish text must fit. Use T3 preview_status then preview_open if needed, snapshots and focused interaction; use the current documented fallback only when justified and quote raw failures.
9. Check number/currency/decimal/plural/unit and date behavior without changing numeric or calendar meaning. Preserve the existing trip-local timezone formatter; do not apply browser timezone indiscriminately.
10. Check preview/print/export controls and deliberate recipient-language documents. New wording must not introduce clipping; unrelated existing binder-layout defects stay separately recorded.

Standard final gates for each changed-source ticket:
- corepack pnpm@9.15.5 exec tsc --noEmit
- pnpm verify
- pnpm test:e2e

Use targeted checks during development and the full gates at the ticket boundary. Respect commit hooks. New/touched functions complexity at most 10, existing higher functions must not worsen; retain stricter repository constraints. Run meaningful tests, not new tests for trivial word replacements alone.

Use pnpm 9.15.5 for nested commands and a frozen lockfile if installing. Record actual Node/pnpm versions. Local SQLite only, inside the isolated checkout; E2E uses its fresh seeded .e2e database. Never read .env.prod, obtain Turso credentials, copy the main .env.local or connect to household/remote databases. Assert TURSO_* absence by names/presence only before app/test commands. Use existing deterministic E2E authentication. Reserve a free local port and stop only processes owned by this worktree. Do not run billable evals or add paid translation/LLM services.

## 8. Documentation travels with every ticket

The builder prepares these in the same candidate PR:
- Current AGENTS guidance relevant to the visible wording/localization rules.
- CONTEXT user-facing terminology alignment while retaining precise internal/official concepts.
- A compact copy/terminology guide and the reviewed coverage inventory.
- evidence/<issue>/HANDOFF.md: delivered behavior/contracts, terms chosen, screens/states covered, official-language exceptions, test/browser proof, decisions, known gaps and what the next ticket must reuse.
- Batch checklist/ledger/resume records and exact verification evidence.

The independent reviewer checks both wording quality and correct documentation against the actual diff. Missing/wrong docs are review findings. The next builder and reviewer receive all prior handoffs and current guidance. Post-merge receipt updates go into the next ticket branch, or the final docs PR. Do not rewrite dated historical evidence.

## 9. Review, PR and live-delivery gate

The coordinator, not the builder/reviewer:
1. Commit a scoped candidate with a one-sentence message and actual contributor/model attribution. Push the ticket branch and verify remote/local candidate SHA match.
2. Obtain fresh independent read-only CLEAR for that exact head, assessing natural English/Polish, meaning preservation, inventory coverage, focused regression cases, browser/print evidence and docs.
3. Open a short Summary + Test plan PR with model attribution. Register immediately with link_pull_request. Refer only to this issue; avoid automatic closing until its evidence is verified.
4. Read comments, call watch_pull_request and END THE TURN. T3 wakes the parent; do not create a polling loop, scheduler or terminal watcher. Reviewers never watch/poll.
5. Merge only if the PR head equals the reviewed SHA, required checks passed on that head, the PR is mergeable, and no human comment is unanswered. Use gh pr merge <n> --merge --match-head-commit <reviewed SHA>. No time cutoff applies.
6. If code/wording changes or master integration changes the candidate, rerun affected checks and obtain a fresh full-context review. Honor the failure limits.
7. After merge, fetch and verify it. Inspect current master-check results when available; disclose failed or pending results instead of substituting successful PR-head evidence. A failed integrated check is not a successful batch.
8. Close only this batch issue when all its criteria are proven, linking PR, commit and evidence. Unwatch completed PRs, record state and use updated master for the next ticket.
9. Before finishing PR work, call list_thread_pull_requests and link any missing batch PR. Never self-approve, enable auto-merge, force-push, direct-push master, delete unrelated branches or edit unrelated issues.
10. Human review arriving during the unattended run is answered within the agreed rules. Requests needing out-of-scope changes leave the affected ticket open; no invented consent.

Native phone acceptance #71 additionally waits for the travel-language ticket. Do not close #71 or claim physical-device completion from this batch.

## 10. Final full-app pass and handback

The final language ticket reconciles ALL inventories and actually reviews every in-scope surface/state in both languages. Repair residual gaps within scope and repeat affected gates/review. A large dictionary test result is not the whole-app acceptance artifact.

Final deliverables:
- Final integrated typecheck, verify and isolated E2E, with commit/version evidence and honest failures/retries/pending checks.
- A per-screen language/state matrix, final English/Polish terminology guide and explicit recipient-language/user-content exceptions.
- Current AGENTS/CONTEXT/roadmap, issue states, all handoffs and batch records consistent with delivered code.
- A small self-contained summary.html plus SUMMARY.md in evidence/FINAL/: what is live, unfinished work, deliberate wording choices, unrelated defects and what Patryk should try on the two phones.
- Check the HTML with html_preview and publish it with html_render. Its claims must match the evidence.
- Actual-phone checks remain open when not performed. The separate #71 acceptance and any out-of-scope older backlog do not start automatically.
- Complete the owned keep-awake/idle-only sleep sequence and end. No recurring watchdog or further feature work.

On every resume: check owned keep-awake PID, read CHECKLIST/LEDGER/RESUME, inspect actual diff and active task/PR state, and continue the first genuinely unfinished step. Keep task IDs, branches, contributors, exact reviewed heads, PRs, checks, merge commits and decisions on disk. Never redo completed work or spawn a duplicate active worker.

## Technical references

Main planning files: D:/workspace/vlcHousing/vlcHousing/plans/.
Batch records: .scratch/plain-language-en-pl/.
Keep-awake skill/engine: C:/Users/wiecz/.claude/skills/keep-pc-awake/.
Known audited source baseline: 0fea49ba89fc6484ac6eb224823c7f4626384df2.
Source audit plan: 003-plain-language-and-complete-translations.md.
Issue register and pickup order: language-ticket-register.json and LANGUAGE-TICKETS.md.

