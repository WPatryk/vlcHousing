# R2 SPA overnight loading regression

The first repaired full E2E run had 72 passes and one failure: the expense/protocol/pocket-card journey still showed “Loading overnight stays…” after its original five-second assertion window. Snapshot retained in r2-overnight-failure.md. The day plan and map already showed the correct suggested nights; no held/locked stop was present.

Ranked initial possibilities, shared in commentary: slow loading/action queue, rejected request, leftover state. A focused real-browser loop ran the preceding partner check-in case and the failing SPA-switch case three times against seeded local SQLite:

`corepack pnpm@9.15.5 test:e2e e2e/transit_execution.spec.ts --project=chromium --grep 'a tapped check-in|keeps the expense log' --repeat-each=3`

It reproduced all three times: partner journey passed, SPA stay journey failed in ~7 seconds, with “Loading overnight stays…”. Requests completed in tens of milliseconds, rejecting a simple slow-database explanation. Logs showed the new automatic-upgrade RPC being sent from the initial root page even for a deliberately saved Hermsdorf choice. The settings reader had erased the nullable “not reviewed” distinction, so the client could not avoid that needless action during SPA navigation.

Repair: preserve null in settings/API metadata, resolve it to the original geometry only at the route boundary, and call the authenticated adoption action only for an unreviewed empty S8 trip. Existing server-side transactional guards stay authoritative. Check-in replay normalizes the pending plan's route key to Hermsdorf; explicit recovery choices never invoke adoption. No extra marker field, timeout increase, assertion removal or retry was added.

The EXACT same six-case loop then passed 6/6: each previously failing SPA case finished in ~2.3 seconds. Logs: r2-overnight-repro.txt (red 3/3) and r2-overnight-repro-fixed.txt (green 3/3). Existing assertions provide the real regression seam. No production instrumentation or debug logs were added. Full gates are rerun on the resulting source rather than treating the focused loop as final acceptance.
