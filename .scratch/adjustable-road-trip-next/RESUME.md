# Resume

Active: #64 compatibility decision pending from Patryk. Read ACTIVE-GROUP-PROMPT.md, CHECKLIST.md and LEDGER.md, then inspect git status/diff and the latest user reply. No application changes, servers, PRs or review tasks. #65/#66 not started because the batch requires sequential integration.

Synthetic proof in evidence/64/compatibility.json: a valid first-night locked stay at de-hermsdorfer-kreuz is feasible on every current S8 corridor; replacing only the Dresden–Nuremberg connection in memory with saved A72 geometry causes the real planner to reject that booking. No household data read. Old Nuremberg progress 991.2 km would now correspond to a different place (new town distance 950.4 km). Nothing was written to a database.

Pending question: retain the old path for trips with recorded/queued progress or held/booked stops, applying A72 only to trips without these records? This is a proposed product rule, not implemented or approved. Need account for older offline queues and other-partner queues; do not assume a client-only guard is sufficient. Consider a stored geometry revision only after the decision, with all affected readers using it. Do not automatically release stays or reinterpret kilometres.

TDD red baseline: four tests failed on current S8 corridors (A72 Plauen GPS is off_route). Test source archived verbatim as evidence/64/route_a72.test.ts.txt to preserve the red proof without leaving a deliberately failing active suite in an evidence-only checkpoint. Restore to src/lib/routes/route_a72.test.ts when continuing implementation. Existing route/planner suites: 210 tests passed. Full gates/browser/review/PR/merge not run.

Dependencies installed using frozen pnpm lockfile, no lock change. Optional better-sqlite3 install failed on Node 24 because no Visual Studio build tools/prebuilt binary; pnpm install exit 0, pure calculator tests ran. Investigate only if later real local SQLite gates require it. No dev server or owned background process remains.
