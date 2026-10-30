# Review of d5db9797d56be19ec096e14ff938c60b032d660c: not CLEAR

I found one blocking item. It is a gap between the code and the decision you and the user agreed, not a coding defect. I also found two minor items. The rest of the change looks correct.

## Blocking (medium): the existing household trip stays on the old Hermsdorf path

**Where:** `src/db/index.ts:27` and `src/db/schema.ts:338`. When the new column is added to an existing database, the trip plan row gets `'hermsdorf'`. Only newly created trips (`DEFAULT_TRIP_SETTINGS`, `trip_settings.ts:28`) get `a72`.

**What goes wrong:** The household's real trip is the only existing trip. Say it has no check-ins and no held or booked stays when this deploys. It still plans, maps, costs and prints documents on the 344 km Hermsdorf path, and the header says "Original path via Hermsdorfer Kreuz". It only moves to A72 if someone finds the new select in settings and saves.

That conflicts with two things:
- The user's reply: "Update the paths and make sure everything is aligned to the new approach".
- Your own stated reading in LEDGER line 9: "new A72 paths for trips without existing records".

The reason given is that another device might hold an offline queue we can't see. That doesn't justify it: the candidate already rejects and keeps any such queued item visibly, without converting it, so moving an empty trip to A72 loses no data.

**Smallest repair (not applied).** Pick one:
- **(a)** In `initializeDatabase`, right after adding the column: if there are no rows in `trip_checkins` and no stays other than cancelled ones, set the plan to `a72` and recompute it through `computeSavedTrip`. Add one temporary-SQLite test for each branch: empty → `a72`, has records → stays `hermsdorf`.
- **(b)** Get the user to explicitly accept "existing trip changes only when you choose it", and record that in the ledger.

One caution on (a): with the arrival time pinned, the derived departure will move about 28 minutes later. That is a plan change, not a history change, but the user should hear about it.

## Minor (not blocking)

1. **Distance labels disagree** (`src/lib/routes/route_catalog.ts:108`). `DEFAULT_ROUTE_TOTAL_KM` now always uses A72 (2,726 km). These places use it even when the active trip is on Hermsdorf (2,767 km):
   - `SettingsModal`, `SetupWizardModal`, `MissionControlWorkspace`
   - the command palette and the service-worker document names
   - `transit_execution`, `TransitPackingCard`, `road_emergency_protocols`

   Before this change, the default R1 values matched the household's trip. The issue requires distances and documents to agree. Fixing the blocking item mostly removes this, because the household trip would then be on A72 too.
2. **The connection choice shows for A2 trips.** It has no effect there, yet saved stays still block changing it. This is only confusing, not data-affecting.

## Verified as correct

- **Geometry matches the saved research:**
  - The new connection is 69.5 + 106.5 + 127.2 = 303.2 km and 38 + 59 + 73 = 170 min, against the old 344.0 km / 198 min.
  - The substitution only applies to the S8 entry and is the same across R1, R1B, R2 and R3. R1B routes through Hof and Nuremberg correctly.
  - A2 nodes and segments are unchanged, and a test proves it.
  - The old geometry is kept for recovery.
- **Every route consumer passes the saved connection:** stay validation, check-in stamping, milestones, `computeSavedTrip`, the active plan, comparison and costs, the command centre, the map, documents and the roadside card. The only exception is the default-label constant above.
- **The server guards are correct:**
  - A stale connection is rejected, even when route and entry leg still match.
  - Any check-in, or any stay that isn't cancelled, blocks a connection change.
  - The entry-leg and corridor confirmation rules from #62/#63 behave as before.
  - All four settings writers send `expectedConnection`.
- **Queue compatibility holds:**
  - Older two-part queue entries count as Hermsdorf.
  - The exact-payload match now also compares the connection, and it runs before the mismatch check, so an already-committed item is confirmed rather than flagged.
  - A legacy item replayed against an A72 trip is rejected and kept visible.
  - A server row with no connection defaults to `hermsdorf`. Any mismatch is rejected before a row is written.
- **Tests are meaningful:**
  - Old timing tests switched to the explicit legacy fixture without weakening any assertion.
  - The new expected values are anchored to sourced totals.
  - French tolls stay unknown (NaN), and a test checks it.
  - The temporary-SQLite tests cover the additive migration, held and booked stays, GPS, town and odometer history, and both partners.
- **No scope creep:** none of #65 or #66 is included, and there is no R1B realignment or Italy work.

## Limits

I did not run tests, builds or the browser; I relied on your logs. I read the source diff, the main receipts and the ledger. I did not open the screenshots, re-hash the raw research responses or read the generated polylines point by point.

## Workspace state

At the end HEAD is still `d5db9797d56be19ec096e14ff938c60b032d660c` and `git status --porcelain` is empty. I made no edits, commits, pushes, server starts or database access, and did not touch `D:/workspace/vlcHousing/vlcHousing`.

## What I need from you
1. Pick repair (a), migrating an empty existing trip to A72, or (b), getting the user to accept opting in through settings. If (b), ask the user and send their answer back to the implementer.
2. After any repair lands, send the new head SHA for another review round.

Meanwhile I'm idle; this review round is finished.
