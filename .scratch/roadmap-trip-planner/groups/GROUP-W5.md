# W5 Gate 1 — Correct Map and Documents (#41.8)

## Authority and state

The user confirmed this complete scope after grilling on 2026-10-26. This file and the revised [ticket](../issues/41-8-map-pocket-card-and-dossier-sync.md) supersede the old offline-download and alternative-route-map proposal. W4 is merged through PR57 at `0b53209`.

The subsequent IMPLEMENTATION_PROMPT_W5.md execution instruction supersedes the earlier planning-only pause and authorizes implementation, verification, independent review, push, PR and exact-head merge gating. No production database statements or new timers are authorized. The W4 watchdog stays paused.

## Confirmed decisions

1. Google Maps handles navigation and offline maps. No custom offline feature, snapshot or installed-app requirement.
2. App map: active route only, last recorded active-route position, borders and overnight stops. Existing cards remain the route-switch interface with #41.11 protections.
3. Map controls are at least 44 px; preserve attribution and PL/EN behavior.
4. Compact existing pocket card: countries, emergency information, equipment/toll notes and booked hotel contacts. Detailed day plan and booking information stay in the existing emergency dossier.
5. Only locked stays are bookings; unknown/unverified data stays labelled. Target and scheduled arrival remain distinct.
6. Documents use current saved state when opened; exported PDFs are snapshots to regenerate after changes.
7. Remove obsolete runtime fixed-route assumptions/helpers; preserve historical migration records and legitimate catalog names.
8. Keep pet panels, household data, neighbourhood/housing consumers and existing offline features unchanged.
9. Separate later stages remain forbid rescheduling, then #41.9 after the trip.

The earlier two-delivery suggestion (map/documents, then custom offline work) is superseded. One reduced feature ticket remains; no offline second delivery is planned.

## Implementation handoff for a future executor

### 1. Baseline and isolation

Read this file, the revised ticket, current AGENTS, scratch README decisions and relevant worker contract. Reconcile inherited W4-only file ownership with #41.8 before dispatch. Confirm master/PR/task state and remaining old-helper consumers. Preserve modified coordinator files only when pulling, never the whole scratch tree.

Use one isolated worktree on the ticket branch; this reduced scope needs no parallel source workers. Use pnpm 9.15.5 and the existing four-key local environment allowlist/guards. No `.env.prod`, Turso credentials, remote database connections or production statements.

### 2. Map

Trace active-route/workspace state into the map. Add focused regression coverage for all routes/both entry legs, absent check-ins and route-scoped progress. Reuse the existing route-switch flow and guards. Replace old geometry, enlarge controls, retain attribution and neighbourhood exports. No provider or service-worker changes.

### 3. Documents and cleanup

Trace pocket-card, emergency and master-dossier callers so they consume current saved trip/stay data. Test route-specific country content (including R3), booking-only contacts, missing/unverified values and reopening after saved changes. Expected content must be sourced/pinned, not copied from the generated output.

Keep existing print formats and pet panels. Use the existing dossier for detailed itinerary. Remove old runtime readers/helpers after migrating consumers; preserve historical signatures and evidence.

### 4. Verification and delivery

Record complexity baselines and follow existing function limits; limit translations to touched sections. Run typecheck, verify and isolated E2E. Save logs, print proof and real local EN/PL 1440/390 browser evidence under `evidence/41-8/`. Measure touch targets and inspect console errors. Report the actual browser tool and limitations; W4's DevTools-specific item remains open unless separately satisfied.

Write docs-impact and synchronize live docs. Once execution is separately instructed, obtain independent review of the exact pushed head and apply the established PR registration/watch, exact-head CI and merge gates. No direct master push or automatic merge.

## Conflict scout and boundaries

- Internal touchpoints: workspace map props, map module/data, pocket-card exports/views, emergency views, master dossier and touched translations; implement sequentially in one worktree.
- Preserve the five housing/neighbourhood consumers if map data is separated.
- #41.9 shares pocket-card/master-dossier/translations, so it follows #41.8 and remains after the trip.
- Forbid work principally changes planner/re-plan logic. File separation is not authorization to dispatch it in parallel.
- The original blanket place-name grep is withdrawn; verify runtime data flow rather than deleting legitimate history.
- No tile-provider, storage-cap or travel-phone installation decision is needed for this reduced scope.

## Research context

The read-only scout found that the existing OSM standard tile service prohibits offline downloads/prefetch: [official tile policy](https://operations.osmfoundation.org/policies/tiles/). The user then removed custom offline work entirely. Existing tile caching was not proven to cover offline maps; this iteration makes no such promise and neither removes nor expands it.

## Checklist

- [x] Interview completed and shared scope confirmed.
- [x] Revised ticket and implementation plan recorded.
- [x] Implementation started under the subsequent execution instruction (2026-10-26).
- [x] Feature implemented and locally verified (1093 unit tests / 64 E2E; see W5 evidence).
- [ ] Independent CLEAR and PR delivery gate (live receipt: `../evidence/41-8/review-state.local.json`).
- [ ] PR merged under its exact-head gate; docs/evidence synchronized.
