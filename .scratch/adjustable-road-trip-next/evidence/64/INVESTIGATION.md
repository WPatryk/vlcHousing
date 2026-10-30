# Compatibility decision before #64 implementation

Source: 15483cf5695236e48de2fbb376a31030f8337a02; research: a3c872bfa6f802f159808e98df7ef640a7570fb7, clean and read-only. Raw copies are hash-verified in research/manifest.json. Full batch prompt is saved in ../../ACTIVE-GROUP-PROMPT.md.

Saved raw responses reproduce Dresden–Nuremberg mean 303.20635 km / 170.292108 minutes by A72, versus 345.28835 km / 201.565875 minutes via Hermsdorf: saving 42.082 km / 31.273767 minutes. Both engines use OSM, so their agreement is not an independent road survey. No live routing refresh was needed. Current catalog's two old segments total 344.0 km; replacing only these with the saved mean reduces the catalog total by 40.8 km, not exactly the raw-response comparison's 42.1 km. No unrelated distance scaling or Dijon change.

Real public planner invoked on synthetic in-memory routes (no DB): the first-night booking at Hermsdorfer Kreuz is feasible before, rejected after, on all four S8 corridors. The candidate is an investigation-only direct Dresden–Nuremberg segment from the saved OSRM geometry with mean engine distance/time; no production implementation or new-node design is claimed. Candidate failure: `TripPlanError: lockedStays nodeId must be an intermediate node of the route`. Full output in compatibility.json. This does not establish that a real household booking exists.

Old cumulative distance at Nuremberg is 991.2 km; candidate is 950.4 km. Reusing a stored old kilometre count would change its physical meaning even when rows stay untouched. Existing progress has no geometry revision. Thus a blanket catalog replacement needs an explicit compatibility choice before merge.

The batch and live #64 explicitly require a decision if bookings become unreachable. Asked Patryk whether to preserve the old path for trips with progress/queues/stays and use A72 for trips without them. No answer assumed. No household database inspected, no automatic release, migration or write.

## Commands and results

- `git fetch origin`: origin/master unchanged at source above. `gh auth status`: active WPatryk. `gh pr list --repo WPatryk/vlcHousing --state open --json number,title,headRefName,author`: empty. T3 active thread list: this thread only.
- `gh issue view <64|65|66> --json number,title,body,comments,state,assignees`: complete bodies/comments saved in each evidence directory; all open, unassigned, no comments. Native blocked_by endpoints saved: #64/#65 depend on closed #61; #66 depends on closed #62/#63.
- `corepack pnpm@9.15.5 install --frozen-lockfile`: exit 0. Node v24.21.0, pnpm 9.15.5. TURSO process names absent; no loaded worktree env configuration. Initial overbroad env guard rejected the non-loaded .env.local.example template; corrected to exclude *.example, without editing config. .env.prod absent and never read. Optional better-sqlite3 native build failed (no Node 24 prebuilt binary or Visual Studio installation); no global changes attempted. Pure-domain runs succeeded.
- `corepack pnpm@9.15.5 exec vitest run src/lib/routes/route_a72.test.ts`: exit 1, four expected baseline failures; saved report's Plauen point (50.549, 12.271) is off_route for each S8 corridor. Log red-a72.txt; exact test archived in route_a72.test.ts.txt pending decision.
- `corepack pnpm@9.15.5 exec tsx .scratch/adjustable-road-trip-next/evidence/64/probe-compatibility.ts`: exit 0 after correcting the probe's initial relative-import typo; full successful output probe-compatibility.txt and compatibility.json. It changes no application data. Synthetic candidate only.
- `corepack pnpm@9.15.5 exec vitest run src/lib/routes/route_catalog.test.ts src/lib/calculators/trip_planner.test.ts`: exit 0, 210 tests in two files. Log existing-focused.txt.
- Hash-verified four raw JSON copies against the research originals. Research status stayed clean. `git diff -- pnpm-lock.yaml`: empty. T3 list_thread_pull_requests: empty.

## Limits and next action

No source fix, full typecheck/verify/E2E/browser acceptance, independent CLEAR, pushed candidate, PR, merge or issue closure. No production/phone acceptance claimed. No complexity change to application functions. After Patryk resolves compatibility, continue #64 only, restore the archived red regression and implement the smallest approved behavior before all delivery gates. Stop point here is the explicit booking decision, not completion of the batch.
