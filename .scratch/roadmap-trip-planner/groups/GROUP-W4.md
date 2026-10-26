# Group W4: Re-plan options, overnight locking & Road Trip workspace rewire (Ticket #41.6 as 6a / 6b / 6c / 6d)

Status: **Gate 1 APPROVED 2026-10-25** after a grilling session (decisions D11–D20 in §4). Tier 1. The user intends to finish W4 on 2026-10-25/26; no deploy freeze (D20). W3 is merged (PRs #45–#48) and docs-synced (PR #49, `cdb65fe`). Execution runs from `../IMPLEMENTATION_PROMPT_W4.md`.

## 0. Resumption
Read `../LEDGER.md`, this checklist, `git status`, `gh pr list`, and `task_status` on every task ID before launching anything. Continue at the first unchecked item. Never re-dispatch a running task.

## 1. Guardrails (carried over from W3)
- Local SQLite only. The worktree `.env.local` holds only `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET` and `CALENDAR_TOKEN`. Assert `TURSO_DATABASE_URL` is unset before db/dev/E2E/verify.
- Schema changes are **additive** (base DDL + `localSchemaAdditions` + remote-sim test). `master` auto-deploys to Vercel Production.
- Household pets are preserved; no animals ride in the car. Pet fields leave the road-trip hotel vault and check-in pass only (D17).
- Root docs (`ROADMAP`, `CONTEXT`, `AGENTS`, `README`, `QUICK_START`) are coordinator-owned; workers give exact replacement text in `docs-impact.md`.
- pnpm 9.15.5. CI runs Node 20.x; locally use Node 20.19+ / 22.13+ / 24+.
- Functions stay at CC ≤ 10; legacy functions over 10 must not get worse. PL/EN parity, ≥ 44 px targets, 0 console errors.
- **Every worker runs `corepack pnpm@9.15.5 exec tsc --noEmit` (exit 0) in addition to `pnpm verify`**, because verify does not type-check test files (lesson from #41.7).
- The worker contract is `W3-worker-contract.md`, with the W4 amendments in `../IMPLEMENTATION_PROMPT_W4.md` §4.

## 2. Sub-tickets
Ticket text: `../issues/41-6-replan-options-and-overnight-locking.md`. Where this plan differs from the ticket, this plan wins (user-approved).

### 6a: Re-plan engine (pure)
- **Branch:** `feat/41-6a-replan-engine`
- **Port:** 3001
- **Evidence:** `evidence/41-6a/`
- **Files:**
  - new `src/lib/calculators/trip_replan.ts` (+ tests);
  - `src/lib/calculators/trip_planner*.ts`, for the daylight sampling;
  - `trip_planner_types.ts`, for the additive `minutesAfterSunset`.
  - **No** UI, translations, schema or actions.

**Scope:**
- `suggestReplans({ route, settings, position, now, lockedStays, daylight? })` re-runs `planTrip` from the current position. When `slackMinutes < 0`, or a day breaks a limit, it generates candidates of **all five kinds** (D15):

  | Kind | Effect |
  | :--- | :--- |
  | `extend_today` | uses the remaining block/cap headroom today, up to `maxBlockMinutes` / `maxDailyDrivingMinutes` |
  | `start_earlier_tomorrow` | starts tomorrow earlier, never before 05:30 |
  | `add_night` | adds one more day; it moves the arrival pin |
  | `shift_arrival` | keeps the days and moves the pinned arrival later |
  | `change_unlocked_stay` | moves a *suggested* overnight to another candidate |

- When `slackMinutes > 90`, it also offers the ahead-of-schedule variants: finish earlier and longer break.
- **Ranking:** hard-limit-free options first, then fewest warnings, then smallest change to the pinned arrival, then cost. The order must be deterministic, with a stable tiebreak.
- Every option carries:
  - `kind`;
  - the resulting plan summary (days, arrival, slack, warnings);
  - a cost delta where computable (hotel nights × rate; reuse `route_costs.ts`);
  - `movesPinnedArrival: boolean`;
  - `requiresUnlock: boolean`, true when it would touch a locked stay.
- Options that touch a locked stay are never auto-applicable. Pure: no clock (`now` is an input), no I/O, no randomness.
- **Daylight engine gaps from #41.7:**
  - (a) evaluate each block at its **end** coordinates (interpolate along the segment where a block ends mid-segment);
  - (b) add a `minutesAfterSunset` (or a before-sunrise equivalent) value to the `AFTER_DARK` warning, additive in the types.
  - (c) `forbid` rescheduling is **deferred** to a Tier 2 follow-up (D12); document it.
- **Regression:** both golden scenarios from #41.2 must stay unchanged except for the intended daylight fields. Re-run `daylight_planner.test.ts`.

**Tests first:**
- each option kind is generated where applicable;
- locked stays are never moved (`requiresUnlock`);
- the ranking order is deterministic;
- the ahead-of-schedule variants appear;
- 05:30 is the floor;
- `movesPinnedArrival` is correct per kind;
- the daylight end-sampling and the `minutesAfterSunset` value.

**Real run:** a module probe on the seeded plan with a simulated late check-in. A live-app smoke at both sizes in EN and PL (nothing regressed).

### 6c: Cargo follow-ups + self-hosted fonts
- **Branch:** `feat/41-6c-cargo-fonts`
- **Port:** 3003
- **Evidence:** `evidence/41-6c/`

**Scope:**
- **Trunk gauge init fix:** `CargoWorkspace.tsx` initialises the trunk capacity from `vehicleMaxPayloadKg`; use `trunkCapacityKg` (180) instead.
- **Roof gauge at zero capacity:** `RoofBoxGauge` / `summarizeRoofBox` should show a full, red bar when capacity is 0 kg and contents exist (`ratio = capacity > 0 ? contents / capacity : contents > 0 ? 1 : 0`).
- **"Roof box fitted" switch** in Settings → vehicle (`src/components/wizard/SettingsModal.tsx`), next to the bar and empty-box weights. It saves `roofBoxFitted` via the existing `updateRelocationProfileAction`, extending its zod schema if needed (D13). Switching it off keeps existing roof items counted, with the existing warning. Add an E2E: switch off → roof UI hidden, roof placement rejected; switch on → roof UI back.
- **Remove the unused `transitExpense.cardSubtitle`** (EN and PL), which still says €662.33, after confirming that nothing reads it.
- **Fonts (D16):** replace `next/font/google` in `src/app/layout.tsx` (Plus Jakarta Sans, JetBrains Mono, Newsreader) with `next/font/local`.
  - Keep the same CSS variables (`--font-sans`, `--font-serif`, `--font-mono`), weights and styles in use, so the look doesn't change. Get the files from the official sources (the Google Fonts / upstream GitHub releases; all are SIL OFL), using latin + latin-ext subsets as woff2.
  - Commit them under `src/app/fonts/`, with their `OFL.txt` licence files.
  - `pnpm build` must succeed with the network unavailable for fonts. Prove it by building with outbound access to `fonts.googleapis.com` and `fonts.gstatic.com` blocked, or by showing that no build-time fetch occurs. If anything in the CSP referenced Google font hosts, remove it.
  - Real run: screenshots before and after at both sizes, showing identical typography.

**Translations (D2 rule):** only the `cargo` section (switch label and help) and the `transitExpense` section (the deletion).

### 6d: Hotel vault → overnight stays + lock flow
- **Branch:** `feat/41-6d-overnight-stays`
- **Port:** 3004
- **Evidence:** `evidence/41-6d/`

**Scope:**
- `TransitHotel.nightNumber: 1 | 2 | 3` becomes `nightIndex: number`, sourced from `trip_overnight_stays` (#41.3 table; actions `upsertOvernightStayAction`, `lockOvernightStayAction`, `cancelOvernightStayAction` in `src/app/actions.ts`, validated by `src/lib/actions/trip_validation.ts`). The vault supports **0–6 nights**.
- **Lock flow:** from a suggested night (the saved plan's overnight nodes), enter hotel name, address, booking ref, rate, parking fee and garage height.
  - The form warns if `garageHeightLimitM < vehicleHeightWithBoxM + 0.05`.
  - When the vehicle height is unknown, say so and don't pass the check.
  - Rate defaults to the plan's `hotel_night_rate_eur` (€100).
  - Locking and cancelling persist and survive a reload; the other partner sees them.
- **Remove pet fields** from the road-trip vault and check-in pass (D17): `PetPolicy`, `dogName`, dog-surcharge totals and the pass's pet line. Pet data stays in the DB, with no zeroing. Keep the pet profile, Pet Transit, RIVIA, landlord/solvency mentions and the road-trip pocket-card pet panel (#41.9/#41.8 decide that).
- The navigation deep-link and the QR check-in pass keep working for locked stays.
- **Files:**
  - `src/lib/calculators/transit_hotels.ts`;
  - `src/components/transit/TransitHotelVaultCard.tsx`;
  - `src/components/transit/TransitHotelPassModal.tsx`;
  - `translations.ts`, **`transitHotels` section only**;
  - `trip_validation.ts` / stay actions only if validation must change; schema changes only if additive and justified;
  - `RoadTripWorkspace.tsx` **only** the lines that feed data/props to the vault card. 6b owns the rest of that file.
- **E2E:** a new `e2e/overnight_stays.spec.ts`:
  - lock a suggested night with a low garage → warning;
  - lock with an OK garage → reload → locked;
  - cancel → reload → unlocked.

  Keep the existing `e2e/transit_execution.spec.ts` green, adjusting only the assertions about the vault that your change makes obsolete; 6b rewrites the rest.

### 6b: Workspace rewire (after 6a AND 6d merge)
- **Branch:** `feat/41-6b-workspace-rewire`
- **Port:** 3002
- **Evidence:** `evidence/41-6b/`
- **Start condition:** dispatch only after 6a and 6d are merged and pulled. It needs `suggestReplans` and the new vault API, and it owns `RoadTripWorkspace.tsx`.

**`RoadTripWorkspace.tsx` layout, top to bottom:**
1. **Header:** active route name, derived departure → arrival, a slack badge (on track / X behind / X ahead), and km done / total from the catalog and check-ins.
2. **`WhereAreWeCard`** (#41.5), with the check-in outbox and `useCheckinQueue`, fed by `deriveCheckpoints`.
3. **Re-plan banner** from `suggestReplans` (6a), shown only when options exist. Top 3 options, with "Apply" behaving per **D18**:
   - options with `movesPinnedArrival` (`add_night`, `shift_arrival`) open a confirmation showing the old → new arrival, and save the new pin only on confirm;
   - `requiresUnlock` options aren't applicable and show "unlock first";
   - all other options apply with one tap plus an undo toast.

   Persist via `saveTripSettingsAction` / the stay actions.
4. **New `src/components/transit/TripDayPlan.tsx`:** one card per day, showing blocks, stops, start/end times, the overnight node, warnings (including after-dark minutes from 6a), a lock state, and **sunrise/sunset** from `getDaylight` (#41.7). Wire `getDaylight` as the default `DaylightProvider` wherever the active plan is computed (`computeSavedTrip` callers / `TripCostContext`) so warnings appear.
5. **`RouteComparisonCards`** (#41.4), collapsed by default once the trip has started, plus **`TripSettingsPanel`** (#41.4), reachable from the header or the cards.
6. The existing cards stay: packing, expense log (computed baseline), roadside protocols, emergency, pocket card, DGT, and the hotel vault (6d).

**Shims and in-memory state:**
- Remove the **workspace** reads of `getDefaultCheckpoints`, `calculateRouteACosts`, `ROUTE_A_WAYPOINTS` (checkpoint use) and the #41.1 distance shims.
- Do NOT delete the shims: the map (`RouteAMap.tsx`, `route_map_data.ts`), the pocket card (`transit_pocket_card.ts`, `TransitPocketCardPrintView.tsx`) and `MasterDossierModal.tsx` still use them. #41.8 deletes them.
- No in-memory-only trip state remains in the workspace; reload keeps everything.

**E2E:** rewrite `e2e/transit_execution.spec.ts` around the journey:
1. open Road Trip and see the derived 4-day plan for arrival on Fri 2026-11-06;
2. check in at a node;
3. simulate a delay with a late check-in → the banner appears;
4. apply `extend_today` → the plan updates;
5. lock a hotel → a later option that would move it shows `requiresUnlock`.

Also add the four checks moved from W3 (D3):
- a route switch updates the header;
- the seasonal badge flips with the equipment setting;
- tap → reload → the other partner session sees the check-in;
- an offline check-in syncs on the mobile project.

**Translations:** only the `roadTrip`, `whereAreWe`, `routeCosts` and `roadTransit` sections.

## 3. Conflict scout (2026-10-25, against master `cdb65fe`)
- **6a vs 6c vs 6d:** file-disjoint. 6a is pure `src/lib/calculators/trip_planner*` + new `trip_replan.ts`. 6c touches cargo components, `SettingsModal`, `layout.tsx`, fonts, and the `cargo`/`transitExpense` translation regions. 6d touches transit hotel files, the `transitHotels` region, and vault props in `RoadTripWorkspace.tsx`.
- **`translations.ts`:** shared by 6c and 6d in non-adjacent regions; merges are sequential, and a conflicting later PR is rebased by its worker and gets a review delta.
- **`actions.ts`:** possible overlap only if 6c extends the profile zod schema and 6d changes stay validation. Those are different functions; rebase if needed.
- **6b:** starts from master after 6a and 6d merge. It may rebase onto 6c if 6c lands later; the overlap is unlikely (6b doesn't touch cargo, settings or layout).

## 4. Decisions from the 2026-10-25 grilling (authoritative)
- **D11 Split:** four PRs. 6a ∥ 6c ∥ 6d now; 6b after 6a and 6d merge. (The user approved 6a ∥ 6c → 6b, then split 6d out of 6b, Q9. 6b also waits for 6d because both edit `RoadTripWorkspace.tsx`.)
- **D12 `forbid`:** rescheduling is deferred to a Tier 2 follow-up after Tier 1. Daylight gaps (a) end-of-block sampling and (b) `minutesAfterSunset` are in 6a.
  - Follow-up implemented 2026-10-26: sunrise waits, bounded block partitions and candidate-night backtracking; hard pins, check-ins and bookings retained. Exact-head delivery and validation: `../evidence/41-forbid/LEDGER.md`. The original Tier 1 decision above is historical.
- **D13 Roof box switch:** a "roof box fitted" switch in Settings → vehicle, in 6c.
- **D14 Pet scope:** see D17.
- **D15 Option set:** all five kinds plus the ahead-of-schedule variants, in 6a.
- **D16 Fonts:** self-host the three OFL fonts with `next/font/local`, in 6c.
- **D17 Pets:** pet fields are removed from the road-trip hotel vault and check-in pass only; no data zeroing. Everything else pet-related stays.
- **D18 Apply semantics:** options that move the pinned arrival need explicit confirmation (old → new arrival). `requiresUnlock` options are never applied. All others apply with one tap and an undo.
- **D19 Watchdog:** paused while waiting for user decisions; re-enabled (or recreated in the new thread) at dispatch.
- **D20 No freeze:** the user plans to finish W4 on 2026-10-25/26, so there is no deploy freeze and no cut order.

- **D21 Production destructive migration (2026-10-26):** approved, then found unnecessary: the 2026-10-26 production snapshot shows zero fake receipts or stints and no sample milestones. No remote SQL. Agents never access Turso.
- **D22 Route-scoped check-ins:** additive `trip_checkins.route_id`; new check-ins stamped; position uses only active-route check-ins; switching route after the first check-in shows a "progress resets for this route" confirmation. No clearing, no re-projection.
- **D23 Held stops:** no automatic expiry; keep manual "Release stop" and the existing auto-drop when unreachable.
- **D24 Vehicle height in re-plan:** pass `vehicleHeightM` into `suggestReplans` before departure.
- **D25 Next-stage order:** W4 docs sync → pre-trip hardening ticket (D22, D24, CommandCenterApp complexity back down from 27, HeaderHUD hydration, packing-card <44 px) → #41.8 → `forbid` follow-up (D12) → #41.9 after the trip.
- **D26 Freeze:** no feature freeze at all (user overrode the Sat 31 Oct recommendation; D20 stands).
- **D27 6b browser AC:** accept Playwright evidence plus one coordinator Chrome DevTools MCP pass (1440/390, EN/PL) during the updated-master verification; map <44 px controls move to #41.8.

## 5. Checklist
- [x] Gate 1 approved (D11–D20) — 2026-10-25.
- [x] Step 0: coordinator state committed via docs PR #50, merged at b2a6f3e and pulled; watchdog active for this thread.
- [x] 6a, 6c, 6d dispatched (`w8-41.6a-impl-1`, `w8-41.6c-impl-1`, `w8-41.6d-impl-1`) — 2026-10-25, before coordinator docs merge as permitted.
- [x] 6a reviewed CLEAR, CI, merged, pulled — PR52 / 977245b.
- [x] 6c reviewed CLEAR, CI, merged, pulled — PR51 / 98a79e0.
- [x] 6d reviewed CLEAR, CI, merged, pulled — PR53 / 6c11aca.
- [x] 6b dispatched (`w8-41.6b-impl-1`) after 6a + 6d merged; reviewed CLEAR, CI, merged, pulled — PR54 / 14e196c.
- [x] USER REQUEST (2026-10-25): once 6b is merged and pulled, PUT THE PC TO SLEEP: log it in the ledger, disable the watchdog (update_scheduled_task enabled=false), stop the keepalive.ps1 process, unwatch all PRs, then sleep (S3; hibernate is enabled so do NOT use rundll32) via PowerShell: `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Application]::SetSuspendState([System.Windows.Forms.PowerState]::Suspend, $false, $false)`. Do not start later W4 items (docs sync etc.) first.
- [x] Tier 1 complete: user decided D21–D27 (2026-10-26) and logged in to production. Close-out runs from `IMPLEMENTATION_PROMPT_W4-CLOSEOUT.md` in a new thread.
- [x] Closeout Step 0 (2026-10-26): master equals origin/master at 14e196c, no open PRs or active prior workers; old disabled watchdog deleted and replacement bound to current thread (45 min); keepalive running; Track A reminders delivered (answers pending).
- [x] Closeout Tracks B and C dispatched in parallel to isolated Claude personal Sonnet 5.5 medium workers; full task IDs in LEDGER.md.
- [x] #41.11 hardening reviewed (Codex review3 CLEAR), exact-head CI 3/3 green, merged and pulled: PR56 / 5829012.
- [ ] W4 docs sync + summary reviewed, CI, merged.
- [ ] Updated-master tests/build/E2E; wave report; W5 (#41.8), the revised #41.9 Gate 1 and the `forbid` follow-up presented.
