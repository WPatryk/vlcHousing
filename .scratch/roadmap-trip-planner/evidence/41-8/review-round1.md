# Independent review round 1 — CHANGES REQUESTED

Provider: claudeAgent_claude_personal / claude-opus-5-5, effort medium; read-only, no delegated implementation. Exact base 0b53209754cfa595c54b46e05492afc3ab4b923c to head a9571c3878796b3511ecf8840c7c1a8767f64fac.
Task ID: node:delegated-task:command%3Amcp%3Ace929047-f371-4b7e-9600-d1df55270711%3Adelegate-task%3Aw5-41-8-review-r1-a9571c3

## Blocking findings and responses

1. B1, medium: ActiveRouteMap's effect depends on a freshly allocated model every 60-second useNow tick, so map.remove/reinitialise/fitBounds loses pan, zoom and popup state even when geometry/stops/position are unchanged. Fixed by a serialized model dependency and parsing that stable drawing input within the effect. The new component regression failed with two Leaflet constructors, then passed with one (review-map-red.txt). Actual route/stop/position changes still redraw; the fit button remains explicit.
2. B2, medium: buildTripDocuments omitted the daylight provider, dropping AFTER_DARK warnings and potentially disagreeing with the workspace's existing forbid behavior. Fixed by passing the same pure getDaylight provider. Captured expected default-R1 warnings independently from the public active-plan API in capture-daylight.ts / review-daylight-capture.txt; pinned 3, 21 and 29 minutes before sunrise. Test first failed (review-daylight-red.txt), then passed. No new forbid rescheduling behavior and no change to daylight-free saved-trip persistence.

## Every optional finding and response

1. E2E generated PNG/PDF files in committed evidence on every normal run. Fixed: default output is testInfo.outputPath; only explicit W5_CAPTURE_EVIDENCE=1 refreshes the committed evidence folder.
2. toEmergencyCheckpoints was dead runtime code, only called by its old test. Removed both under the original authorized cleanup scope, with no database/migration edits.
3. Saved-row conversion duplicates server-only trip_persistence. Accepted as disclosed by reviewer: keep the small client-safe conversion; no speculative shared module or database changes.
4. Saved scheduled arrival can differ from held-stop itinerary arrival. Clarified the existing dossier with separate Saved scheduled arrival and Itinerary arrival (including held stops) labels, preserving the target arrival separately. Pocket card continues to show the saved scheduled arrival and has no detailed itinerary.
5. Arrival fallback and error string were hardcoded. Fixed: arrival uses the active catalog destination name; load failure uses EN/PL dictionary strings.

## Review's positive findings

Active geometry and both entries; absent and route-scoped position; whole-trip night numbering; locked/held/suggested states; locked-only booking contacts; labelled absent credentials; incomplete French tolls; R3-only sourced Swiss content; reopen/error handling; distinct anchors; unchanged pet panel; removal of the four specified legacy shims; preserved neighbourhoods and migration/service-worker scope; synchronized root docs all held up.

## Review's evidence limits

Reviewer read committed source/logs only, ran nothing and viewed no PNG/PDF. Local Node24 vs CI20; no CI yet. W4 Chrome DevTools item remains open. Round 2 must review the fixes, exact new head and new validation evidence; no CLEAR exists yet.
