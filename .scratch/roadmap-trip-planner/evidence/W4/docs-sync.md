# W4 docs sync (Track B), 2026-10-26

Branch `docs/41-w4-sync`, started from master `14e196c`. Documentation and evidence only: no source, translation or test file changed.

## Measured on committed master `14e196c`

| Check | Result | Evidence |
| :--- | :--- | :--- |
| `corepack pnpm@9.15.5 test` | 1072 tests, 80 files, exit 0 | `unit-master-14e196c.txt` |
| Complexity (ESLint `complexity`, files changed by PR #54) | `RoadTripWorkspace` 8, `CommandCenterApp` 27 (arrow function inside it: 21); no other function above 10 | `../41-6b/complexity.txt` (regenerated) |
| E2E | not re-run; 58 passed on the #41.6b PR head and in its CI. Coordinator step 5.4 runs the full suite on updated master | `../41-6b/e2e.txt` |

## Applied from the `docs-impact.md` files

| Source | Requested change | Applied to |
| :--- | :--- | :--- |
| 6a | ROADMAP, CONTEXT (re-plan option), AGENTS (daylight and `trip_replan.ts`) | `ROADMAP.md` #41.6 row; `CONTEXT.md` Re-plan Option; `AGENTS.md` |
| 6b | AGENTS edits 1–7, CONTEXT (held stop, outbox), ROADMAP, README lines | `AGENTS.md`, `CONTEXT.md`, `ROADMAP.md`, `README.md` |
| 6c | AGENTS cargo sentence and fonts, ROADMAP deliverable, README sentence | `AGENTS.md`, `ROADMAP.md`, `README.md` |
| 6d | CONTEXT vault entry, AGENTS `transit_hotels.ts`, README bullets, QUICK_START paragraph | `CONTEXT.md`, `AGENTS.md`, `README.md`, `QUICK_START.md` |

## Sweep beyond the requests

- Every "implemented but unmounted until #41.6" statement replaced in `AGENTS.md`, `README.md`, `ROADMAP.md`, `CONTEXT.md`, `QUICK_START.md`, `docs/deployment-runbook.md`, `docs/codebase-analysis-ux-dx-ax.md`, `docs/shared-access-and-deployment-architecture.md`, `docs/research/daylight-model-2026.md` and the #41.4/#41.5 ticket notes.
- `AGENTS.md` "Adaptive trip planning" rewritten for W1–W4: mounted workspace surfaces, apply/undo and held-stop behaviour, remaining order (D25), validation counts.
- Glossary (`CONTEXT.md`, new "Re-plan Options & Overnight Stays (W4)" section): Target Arrival vs Scheduled Arrival, Re-plan Option, Requires Unlock, Suggested Stop and Held Stop, plus the renamed Overnight Stay Vault. Locked Stay keeps its definition.
- Still owned by #41.8: deleting `calculateRouteACosts` and `ROUTE_A_WAYPOINTS`, map controls ≥ 44 px. D12 `forbid` rescheduling stays deferred. #41.9 is recorded as after the trip (D25).
- `docs/deployment-runbook.md`: status note replaced with the 2026-10-26 production snapshot findings (additive part live, destructive part not needed, `move_date` re-synced by one UI save); W4 adds no schema.
- Old rows #25.2 and #37.2 in `ROADMAP.md` carry a "superseded" note instead of the fixed three-stop and dog-surcharge claims; the parent ticket's root-docs AC is ticked.
- Count snapshots in `README.md`, `QUICK_START.md` and `AGENTS.md` now cite the measured master numbers; earlier snapshots stay as history.
- `ROADMAP.md` gains a #41.11 row marked IN PROGRESS. It is not claimed as delivered.

## Not claimed

- Pre-trip hardening (#41.11): route-scoped check-ins, vehicle height in re-plan, `CommandCenterApp` complexity, header hydration and packing-card touch targets are described as pending. If the hardening PR merges first, merge master in and document its behaviour (route-scoped check-ins, `trip_checkins.route_id` in the runbook's additive list) before this PR merges.
- Updated-master build and E2E, the Chrome DevTools MCP pass, `evidence/W4/summary.html` and the master final validation belong to the coordinator after both tracks merge.

## Coordinator state commit

Copied byte-for-byte from the main checkout (latest copy taken before the final commit): `LEDGER.md`, `RESUME.md`, `groups/GROUP-W4.md`, `groups/W3-worker-contract.md`, `IMPLEMENTATION_PROMPT_W4.md`, `IMPLEMENTATION_PROMPT_W4-CLOSEOUT.md`. They were already current (Closeout Step 0 state and Track B/C dispatch entries), so nothing in them was edited.
