# #69 review round 1 — claudeAgent_claude_personal/claude-opus-5-5 medium (read-only)

Task: node:delegated-task:command%3Amcp%3A4dccce7e-c0ed-44fd-9ee7-c3aa0ff52a05%3Adelegate-task%3Avlc-final-69-review-r1-fbfcfe29 (clientRequestId vlc-final-69-review-r1-fbfcfe29).

VERDICT: NOT CLEAR fbfcfe29386447ad60f1b1a873fe789bb2f17bb8

1. BLOCKING — a released stay's old booking link comes back when a re-plan holds the same town again.
   `src/components/transit/replan_persistence.ts:5-8` (`CLEARED_STAY_DETAILS` has no `bookingUrl`) with
   `src/app/actions.ts:1113` (`writeSuggestedStay` keeps an omitted `bookingUrl` when `existing.nodeId === stay.nodeId`,
   even if the existing row is `cancelled`). Scenario: night 1 held/booked at de-dresden with hotel X and a booking URL →
   released (`cancelOvernightStayAction` / `cancelNights` only change status) → later re-plan holds de-dresden again;
   upsert omits `bookingUrl`, Drizzle skips undefined in `onConflictDoUpdate.set`, old URL survives on a `suggested` row.
   User impact: Vault shows "Booking link" beside an empty hotel name (`TransitHotelVaultCard.tsx:225`), the form
   pre-fills it (`:268`) so a later "Booked" save for a different hotel attaches the released reservation's link, and
   the dossier prints it (`RoadTripEmergencyPrintView.tsx:129`). Contradicts HANDOFF decision 7. Untested.
   Fix: `bookingUrl: null` in `CLEARED_STAY_DETAILS`, or clear it in `writeSuggestedStay` when the existing row is
   `cancelled`; red-first DB test (upsert with URL → cancel → same-night same-town upsert with cleared details →
   `bookingUrl: null`).

Checked with no further findings: #66 contracts, server recheck inside the transaction, night numbering, vehicle height,
#67/#68 rules untouched, other stay writers, link encoding (diacritics pinned), no price/room/parking/clearance claims,
http(s)-only URL + rel="noopener noreferrer", pocket card decision 8 acceptable, additive migration (fresh + existing),
tests only extended, complexity ≤ 10. Focused unit tests 31/31.

Receipts: HEAD fbfcfe2 at start and end; status only coordinator LEDGER.md, unchanged.
