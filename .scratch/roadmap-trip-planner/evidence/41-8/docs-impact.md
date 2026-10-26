# Documentation impact — W5 #41.8

- Root README: active map and saved document behavior, four-panel scope, PDF regeneration and removed runtime shims.
- AGENTS: module pointers and invariants, preserving pet data, migration signatures and later-ticket boundaries.
- CONTEXT: active-route reference and saved document snapshot meanings; target/scheduled arrival distinction remains.
- ROADMAP / scratch README / revised ticket / GROUP-W5: reduced scope and actual execution/verification/review state. Historical W1–W4 evidence stays unchanged.
- Module documentation: active map geometry/position projection; saved document loader's reopen semantics; missing credentials stay unknown.
- Runtime master-dossier metadata: remove fixed Route A/four-day labels from the existing emergency dossier; folding card remains an existing document type.
- Sources: Swiss emergency numbers verified 2026-10-26 at https://www.bakom.admin.ch/en/other-numbers-free-of-charge-or-not (112 general, 117 police, 118 fire, 144 ambulance). Vignette data comes from the catalog/research; current federal FAQ https://www.bazg.admin.ch/en/faq-vignette-and-e-vignette-purchase confirms CHF 40 and annual validity. No prices invented or unknown tolls replaced by zero.
- No schema, seed, migration, provider or service-worker changes. No production connections/statements. Pet panel text and data template unchanged.

Browser: T3 preview_status unavailable initially; preview_open and navigation succeeded. Two preview_snapshot attempts returned exactly `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` Switched to repository Playwright workflow under the documented fallback. W4 Chrome DevTools-specific acceptance item stays open.

Environment: Node v24.21.0 locally versus CI Node 20; pnpm shim resolves 9.15.5. Frozen installation succeeded, with an optional better-sqlite3 native build warning (no Node24 prebuild / no Visual Studio). Local LibSQL seed, unit tests and production build succeed.

Review correction: document day plans now use the workspace's pure daylight provider, preserving predawn/after-dark warnings and existing forbid behavior. The existing dossier explicitly distinguishes saved scheduled arrival from the held-stop itinerary arrival. No rescheduling follow-up was implemented. Normal E2E artifacts go to test-results; W5_CAPTURE_EVIDENCE=1 explicitly refreshes evidence. Removed the now-unused toEmergencyCheckpoints adapter/test; database code remains unchanged.
