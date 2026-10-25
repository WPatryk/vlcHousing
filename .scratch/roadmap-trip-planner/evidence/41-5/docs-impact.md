# #41.5 documentation impact — 2026-10-25

Root documents are coordinator-owned and were not edited. Exact proposed text follows the inventory.

## Inventory

- `ROADMAP.md` — **change requested**: mark #41.5 implementation complete with mounting and both browser journeys owned by #41.6; update verification counts after integration.
- `CONTEXT.md` — **change requested**: define Check-in, Off-route and Check-in Outbox; distinguish saved data from pending local writes.
- `AGENTS.md` — **change requested**: add the position/outbox modules, explain the unmounted card and update the Wave 8 delivery status.
- `README.md` — **change requested**: distinguish implemented position/check-in building blocks from the pending workspace mount.
- `QUICK_START.md` — **no change needed**: setup and user-visible controls are unchanged; the new card is unmounted.
- `docs/agents/domain.md` — **no change needed**: glossary discovery conventions are unchanged.
- `docs/agents/issue-tracker.md` — **no change needed**: no tracker operations or conventions change.
- `docs/agents/triage-labels.md` — **no change needed**: no label changes.
- `docs/architecture-review-ponytail.md` — **changed**: dated banner supersedes its historical advice against service workers/offline support.
- `docs/codebase-analysis-ux-dx-ax.md` — **changed**: replace the stale generic queue proposal with implemented check-in scope and remaining proposals.
- `docs/deploy-ready-implementation-plan.md` — **no change needed**: historical deployment ticket sequence does not specify this position module.
- `docs/deployment-runbook.md` — **changed**: no migration step for #41.5; explain outbox lifecycle, clearing storage and duplicate-delivery limits.
- `docs/shared-access-and-deployment-architecture.md` — **changed**: replace the always-online/no-service-worker statement with the existing caches and new unmounted check-in outbox.
- `docs/research/pet-transit-compliance.md` — **no change needed**: household pet features and research are preserved; no animals ride in the car.
- `docs/research/route-alternatives-2026.md` — **no change needed**: no route facts, geometry, prices or confidence labels changed; this remains the catalog source.
- `docs/research/spanish-rental-regulations.md` — **no change needed**: rental rules are outside this ticket.
- `docs/research/warsaw-valencia-driving-route.md` — **no change needed**: its existing dated supersession banner already points to current route research.
- `.scratch/roadmap-trip-planner/issues/41-5-live-position-and-checkins.md` — **changed**: check only delivered criteria; move mounting and both new E2E journeys to #41.6 (D3), record API/queue decisions and contributions.
- `.scratch/roadmap-trip-planner/README.md` — **change requested** (shared decision log): preserve approved decisions; append the implementation-status sentence below.
- Module header comments and JSDoc — **changed**: new position module explains distance scaling/off-route behavior and checkpoint handoff; queue module explains action replay and reconciliation; hook documents durable storage/locking; card documents the deferred mount. No existing production module comments were edited.

## Exact root-document proposals

### ROADMAP.md — replace the #41.5 row

```md
| **#41.5** | **Live Position & Check-ins** | • Pure road-scaled GPS snap, odometer conversion and source-priority check-ins.<br>• Durable check-in outbox and PL/EN card implemented; card remains unmounted until #41.6.<br>• Catalog/SQLite probes and component tests pass; both new browser journeys move to #41.6 (D3). | **Tier 1** | **IMPLEMENTED — integration in #41.6** | [Issue #41.5](.scratch/roadmap-trip-planner/issues/41-5-live-position-and-checkins.md) |
```

After coordinator verification, use this ticket's 926 unit tests in 69 files and E2E log as evidence, rather than overwriting counts from parallel work.

### AGENTS.md — add under Domain Calculations & Diagnostics

```md
  - `routes/position.ts`: pure catalog-polyline snapping with local equirectangular projection scaled to segment road km, a >25 km off-route guard, explicit-total odometer clamping, latest-instant check-in selection (ties: tap > odometer > GPS), and `deriveCheckpoints` for border/city/overnight-candidate passed state.
  - `pwa/checkin_queue.ts`: validated check-in outbox payloads and replay outcomes, exact-payload reconciliation before retry, retained transport failures and surfaced server rejections. `components/transit/useCheckinQueue.ts` persists localStorage before sending, serializes tabs with Web Locks where available and requires sync before undoing ambiguous attempted writes. `WhereAreWeCard` remains unmounted until #41.6; no server action, schema or service-worker POST-cache changes.
```

Replace the adaptive-planning status sentence that lists live check-ins as wholly planned with:

```md
Position helpers, the durable check-in outbox and an unmounted PL/EN `WhereAreWeCard` are implemented in #41.5; #41.6 owns the workspace mount, replacing legacy checkpoints and the cross-partner/mobile-offline E2E journeys. Planner settings, route-aware costs, re-plan options and map rewires retain their separately tracked delivery status.
```

### CONTEXT.md — append terms

```md
**Check-in**:
A timestamped household position recorded by tap, confirmed GPS snap or odometer. The latest instant determines position; equal instants prefer tap, then odometer, then GPS. An odometer departure reading establishes the 0 km baseline.
_Avoid_: Continuous tracking, inferred live location.

**Off-route**:
A GPS fix more than 25 km from the selected catalog polyline. It is shown as off-route and cannot be saved through GPS confirmation; the user can choose a checkpoint or odometer instead.
_Avoid_: Automatically rerouted, verified road location.

**Check-in Outbox**:
Pending check-ins durably stored on the originating browser before submission. Writes leave only after server acknowledgment or reconciliation with an identical saved payload. Server rejections remain visible for discard; transport failures stay queued. Replay happens while the card is mounted, on reconnect/remount/manual sync. This is not database-enforced exactly-once delivery.
_Avoid_: Shared unsynced position, background GPS tracking.
```

### README.md — replace the live-check-ins planning clause

```md
The pure position helpers, durable check-in outbox and PL/EN `WhereAreWeCard` are implemented in #41.5 and remain unmounted until #41.6. That integration owns replacing legacy checkpoints and the cross-partner/mobile-offline browser journeys. Planner settings, route-aware costs and re-plan options retain their separately tracked delivery status.
```

### Shared roadmap README — append delivery status

```md
2026-10-25, #41.5: position helpers, check-in outbox and card are implemented and verified; the card remains unmounted and the workspace rewrite plus both new browser journeys move to #41.6 (D3). See evidence/41-5/real-run.md. The decision log's target behavior is unchanged.
```

## Scope and coordination

No disagreement with the decision log's target behavior. D3 deliberately stages the mount in #41.6; the old ticket's workspace rewrite is superseded by that inline approval. Step 0 docs PR #44 was CI-pending when dispatch happened; the coordinator owns the recorded sequencing deviation. No other branch, PR, main-checkout file or GitHub issue was changed.

## CI compatibility follow-up — 2026-10-25

**Changed**: `package.json`, `pnpm-lock.yaml`, the renamed `WhereAreWeCard.test.tsx`, and `vitest.config.ts` restore Node 20 test-environment compatibility, await saved-state completion before saved undo, and fix the provider wrapper's type contract with JSX discovery. `real-run.md` and `ci-node20-*` evidence logs record actual Node 20.20.2 / pnpm 9.15.5 red/green results. Earlier green evidence alone did not cover the CI runtime.

**No additional document changes needed**: every root document, every `docs/` file listed in the inventory, the ticket, shared decision log, module header and JSDoc retains its previous impact status and requested text. Production functionality, route facts, schema, deployment procedure and the deferred #41.6 integration are unchanged. No CI Node upgrade or new environment setup requirement is introduced; the selected test environment requires Node 20.19+ within the existing CI 20.x line. Root package engine metadata is unchanged by this test-only compatibility fix.
