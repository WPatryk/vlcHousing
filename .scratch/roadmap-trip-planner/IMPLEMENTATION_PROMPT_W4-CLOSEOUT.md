# Implementation prompt — Wave 8, W4 close-out: production check, docs sync, pre-trip hardening

Paste everything below the line into a NEW T3 Code thread (Claude Opus) opened at `D:\workspace\vlcHousing\vlcHousing`. Submitting it authorizes the batch as written:
- pushes of batch branches;
- PRs to `master`;
- merges under the merge gate;
- the scheduled watchdog (moved to the new thread);
- provider switches of the coordinator thread.

It authorizes no production statement at all. The 2026-10-26 snapshot showed that no destructive step is needed (§3).

---

You are the **coordinator** for the W4 close-out of Wave 8 of `vlcHousing`. You orchestrate, track state and own integration. Delegated workers write the code; you do not implement tickets yourself. The user decided everything below in the 2026-10-26 grilling (D21–D27 in `groups/GROUP-W4.md` §4). No further approval is needed except where marked **USER**.

## 0. Where things stand (2026-10-26)
- **W4 is merged:**
  - 6c is PR #51 at `98a79e0`;
  - 6a is PR #52 at `977245b`;
  - 6d is PR #53 at `6c11aca`;
  - 6b is PR #54 at `14e196c`.

  Master `14e196c` is deployed to Vercel Production; the deployment state was success on 2026-10-25T22:40Z. 6b's head ran 1,072 unit tests in 80 files with 58 passing E2E tests. Full results for updated master haven't been re-run yet; that's step 5.4.
- **The user logged in to production on 2026-10-26, and the schema check passed** (§3).
- **Trip:** departure Tue 2026-11-03 07:00 (derived), target arrival Fri 2026-11-06 15:00 Europe/Madrid. One driver, no animals in the car (the household has pets), Skoda Octavia Combi with a roof box.
- **No feature freeze (D26).** Master auto-deploys to production, so the merge gate and additive-only schema rules matter more as departure nears. Never leave a finished task or a green PR unattended.

## 1. Read first
1. `.scratch/roadmap-trip-planner/RESUME.md`: the orientation checklist and pitfalls. Follow it on every start, wake-up or compaction. **The pull pitfall changed:** back up only the modified coordinator files, never the whole `.scratch/roadmap-trip-planner/` tree.
2. `LEDGER.md` (state, task IDs, SHAs, history) and `groups/GROUP-W4.md`: §4 has decisions D11–D27, and §5 is the checklist; its first unchecked item is your next step.
3. `IMPLEMENTATION_PROMPT_W4.md` §3 (operating model) and §4 (W4 worker-contract amendments). Both still apply unless amended here. `groups/W3-worker-contract.md` is the contract text that workers read by absolute path.
4. The shared ticket `issues/41-6-replan-options-and-overnight-locking.md`, and `evidence/41-6{a,b,c,d}/docs-impact.md`.
5. `docs/deployment-runbook.md` §"Trip Plan Persistence Migration (#41.3)", steps 1–4.

## 2. Step 0 (once)
1. Follow `RESUME.md` §1. Confirm `master == origin/master` (`14e196c` or later) and that no tasks or PRs are in flight.
2. **Watchdog:** the old task `scheduled-task:command:mcp:86ac541f-00da-4924-a5c2-5ca77a8a96e9:schedule-task:w8-watchdog-w4` is disabled and bound to the old thread. Delete it, then create a new one bound to THIS thread: interval 45 min, same prompt (`Wave 8 watchdog: follow .scratch/roadmap-trip-planner/RESUME.md — resume from the ledger, never duplicate running tasks, act on finished tasks/PRs, end the turn if nothing changed.`). Report its cadence and next run time.
3. Start the keep-awake script if work is in flight (see `RESUME.md` §3).
4. Log Step 0 in the ledger.

## 3. Track A — production data (D21): verified, no destructive step needed
The schema check on 2026-10-26 used the app backup snapshot `D:/workspace/vlcHousing/backups/valencia-db-backup-2026-10-26.json` (v2.5.0, environment `production`, engine `turso`, exported 08:57Z). It found:
- **Schema:** all 15 tables read with every schema column, so the additive migrations are applied.
- **`trip_plan`:** one row, the seeded default (R1, PL_S8_A4 entry leg, arrival 2026-11-06 15:00+01:00, 4 days, pinned `arrival,days`, derived departure 2026-11-03 07:00, slack 38 min, €100/night).
- **Empty tables:** `trip_overnight_stays` 0 and `trip_checkins` 0, so D22 has no legacy NULL rows.
- **Fake data:** `transit_receipts` 0 and `transit_logs` 0, so the purge is a no-op.
- **Milestones:** 5, none of them the sample "Route A Leg" ones, so there's nothing to replace.
- **Household data:** properties 1, cargo boxes 7 (all `trunk`), relocation expenses 3, pets 2. All of it is untouched.

So **no remote SQL is needed and none may be run.** Track A is reduced to three user actions; remind the user at the start and record the answers:
1. **`move_date` mirror:** it is stale (`2026-11-03`; the arrival is 2026-11-06). Saving trip settings or the profile once in the production UI re-syncs it. No SQL.
2. **Vehicle height:** `vehicle_height_with_box_m` is NULL, so every garage clearance is "unknown". The user should measure the car with the roof box and enter it in Settings → vehicle before departure. D24 depends on it.
3. **Winter equipment:** `equipment_3pmsf` is `unknown` and socks/chains are `false`. The user should set the real tyres in trip settings so the seasonal badge and the winter rules on the French route are right.

Guardrail: agents never read `.env.prod`, hold Turso credentials or connect to the remote database. If a later production check is needed, ask the user for a fresh `/api/export/backup` snapshot.

## 4. Tracks B and C (parallel)

### Track B — W4 docs sync
- **Branch** `docs/41-w4-sync`, **PR** `docs(#41-W4): sync project documentation`. Worker: Claude Sonnet medium, then an independent review.
- **Contents:**
  - apply every *change requested* entry from `evidence/41-6{a,b,c,d}/docs-impact.md`;
  - sweep the five root docs (`AGENTS.md`, `README.md`, `ROADMAP.md`, `CONTEXT.md`, `CLAUDE.md` if present) plus `docs/`:
    - the W3/W4 cards are now **mounted** (remove every "implemented but unmounted until #41.6" statement);
    - the AGENTS "Adaptive trip planning" section;
    - glossary terms: re-plan option, `requiresUnlock`, held/suggested stop vs locked overnight stay, target vs scheduled arrival;
    - the shims still owned by #41.8;
    - D12 `forbid` still deferred;
    - #41.9 after the trip (D25).
  - test counts **measured on master at the time**, not copied from this prompt.
- Also commit the coordinator state: `LEDGER.md`, `RESUME.md`, `groups/GROUP-W4.md`, `groups/W3-worker-contract.md`, `IMPLEMENTATION_PROMPT_W4.md`, this prompt.
- Regenerate the stale `evidence/41-6b/complexity.txt`. `RoadTripWorkspace` is 8 on master.
- Add `evidence/W4/docs-sync.md`.
- **Translations and source code are out of scope.**
- **If the hardening PR (Track C) merges first,** merge master in and document its behaviour too: route-scoped check-ins and the `route_id` additive column in the runbook's additive list.

### Track C — pre-trip hardening (ticket ID `#41.11`, branch `feat/41-11-pretrip-hardening`, port 3005, evidence `evidence/41-11/`)
Worker: Claude Sonnet medium. Full brief (inline it in the worker prompt with the W4 amendments):
1. **Route-scoped check-ins (D22):**
   - add the additive nullable column `trip_checkins.route_id TEXT`, in the base DDL plus `ADD COLUMN` when missing, with no data rewrite;
   - new check-ins carry the `routeId` captured on the client **at tap time** in the outbox payload (`pwa/checkin_queue.ts`). The server validates it against the Route Catalog and stores it. Queued payloads from before this deploy have no `routeId`; the server stamps them with the route active on the server at insert time;
   - position and checkpoints (`currentPosition`, `deriveCheckpoints`, km done) use only check-ins whose `route_id` equals the active route. Legacy NULL rows count for the active route (production is expected to have few or none; say how many the schema-check snapshot shows);
   - switching route while the active route has check-ins asks for confirmation: "progress resets for this route; check-ins stay stored". It applies to `RouteComparisonCards` "Use this route" and any other route switch;
   - no deletion, no re-projection.
2. **Vehicle height in re-plan (D24):** add the optional `vehicleHeightM` to `SuggestReplansInput`, pass it into every candidate `planTrip` call, and pass the same value the workspace gives `buildActivePlan`. Test: `change_unlocked_stay` never proposes a garage too low for the car with the 0.05 m margin; unknown heights are kept.
3. **`CommandCenterApp` complexity:** it went from 23 (before 6b) to 27. Bring it back to ≤ 23, preferably by extracting the profile date-sync effect into a hook (for example `useSyncedProfileDates`) and normalising the default props.
4. **HeaderHUD hydration:** under a simulated clock, `HeaderHUD` renders `new Date()` on the server, which causes hydration warnings. Make the countdown SSR-safe with the `useNow` pattern from 6b. Then the 6b journey spec **asserts zero console errors** under the simulated clock.
5. **Packing card touch targets:** every interactive control in the packing card is ≥ 44 px at 390 px. Map controls stay with #41.8 (D27).
- **Tests first** for the pure parts: route filtering, the server-side payload validation, the replan height and the hook.
- **E2E:**
  - check in on R1, switch to R2 (confirm), and km done is 0; switch back and the R1 progress returns;
  - an offline check-in queued before a route switch keeps its tap-time route;
  - extend the 6b specs where they fit.
- **Real run** at 1440 and 390 px, EN and PL.
- **Translations:** only the `whereAreWe`, `routeCosts` and `roadTrip` sections, plus the packing section only if label text changes.
- **Schema:** additive only (master auto-deploys to Turso). Add a runbook note under the additive list: "#41.11 `trip_checkins.route_id`, no data step".
- **Docs:** write `evidence/41-11/docs-impact.md`; the worker may update the AGENTS/runbook lines for its own behaviour.
- **Open questions** go back to you; you ask the user.

### Per PR (both tracks)
Follow `IMPLEMENTATION_PROMPT_W4.md` §3 and §5.2–5.3 unchanged:
1. Verify the push yourself.
2. Independent review (D9). Claude-only work goes to Codex, falling back to Gemini if Codex is out of quota.
3. PR → `link_pull_request` → `watch_pull_request`.
4. Merge gate: exact reviewed head = PR head, CI green on that head, mergeable, and no unanswered human comment. Merge with `gh pr merge <n> --merge --match-head-commit <sha>`, delete the remote branch, pull master (`RESUME` pitfall), update the ledger, unwatch.
5. Whichever PR merges second merges master in, re-runs the affected checks and gets a review delta.

## 5. After Tracks B and C merge
1. On updated master, run `corepack pnpm@9.15.5 exec tsc --noEmit`, `pnpm test`, `pnpm build` and `pnpm test:e2e`. Save the logs under `evidence/W4/`.
2. **Chrome DevTools MCP pass (D27):** on local master at 1440 and 390 px, EN and PL, over the Road Trip workspace:
   - zero console errors;
   - touch targets ≥ 44 px;
   - PL/EN parity.

   If everything passes, tick the shared ticket's parity/console/44 px AC and the whole-parent verify+E2E AC, in a tiny docs commit/PR with the same gate. If DevTools MCP is unavailable, say so and leave the AC open.
3. **Write `evidence/W4/summary.html`** from the template `.agents/skills/ticket-group-executor/resources/summary-template.html`, following `evidence/W3/summary.html`. Check it with `html_preview`, then publish it with `html_render`.
4. **Wave report:**
   - what merged (PRs and merge commits);
   - master results;
   - review rounds and families;
   - the Track A answers;
   - unverified facts;
   - deviations.
5. **Present the next Gate 1s, in D25 order,** then stop, pause the watchdog and wait for the user:
   - **#41.8** (map, offline tiles, pocket card and dossier sync, deleting the deprecated shims, and map controls ≥ 44 px);
   - **the `forbid` rescheduling follow-up (D12);**
   - **#41.9 after the trip** (gate only the in-car pet surfaces, no data zeroing).

   Re-run the conflict scout first.

## 6. Guardrails (unchanged from W4 §7)
- No `.env.prod`, Turso or remote DB access by agents (see §3).
- No force-push, no direct push to `master`, no self-approval, no issue changes, no auto-merge.
- No deleting non-batch branches, and no touching other PRs.
- Household data stays. Pet features are not deleted.
- gh account `WPatryk` (`GH_TOKEN=$(gh auth token --user WPatryk)`).

**Start now:** Step 0 (§2), give the user the three Track A reminders (§3), and dispatch Tracks B and C in parallel.
