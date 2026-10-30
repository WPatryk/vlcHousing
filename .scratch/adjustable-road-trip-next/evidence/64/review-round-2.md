CLEAR 891de5c4137e153778c38b8cfb5ce61c56a2802a

I found no blocking findings. All three R1 items are fixed, and the overnight-loading regression is fixed at its cause rather than hidden.

**What I checked myself (source, BASE..HEAD and d5db979..HEAD):**
- **Null model:**
  - The `trip_plan.german_connection` column is now nullable and added only by the additive startup step (`src/db/index.ts:27`, `schema.ts:338`).
  - `tripSettingsSchema` defaults the connection to `null` and `readTripSettings` keeps it as null.
  - Null is turned into the original Hermsdorf path only at the route boundary: the `GERMAN_CONNECTIONS` map in `route_catalog.ts:10`, plus the `?? "hermsdorf"` in the save, stay, check-in, queue, panel and document code.
  - New plans still default to A72.
- **Skipping the unneeded call** (`CommandCenterApp.tsx:95-107`):
  - The app asks the server to adopt A72 only when the connection is null, the entry leg is S8, nothing has been loaded (no check-ins, no non-cancelled stays) and the local queue is empty.
  - If the queue can't be read, or the call fails or the device is offline, the original path stays.
  - The effect's inputs are server props that only change on refresh, so it does not repeat the call.
- **Server-side checks** (`actions.ts:986-1010`):
  - Inside one transaction it re-reads the current plan. It stops if the choice has already been made or the entry leg isn't S8, and if there are any check-ins (any corridor, legacy rows included) or any non-cancelled stay.
  - `assertRouteWrite` rejects an out-of-date route or entry. A test confirms a partner's newer R2 change is kept.
  - It recomputes with `readTripSettings(current)`, so it never trusts a settings snapshot sent by the client, and saves the derived trip plus the `moveDate` mirror.
- **Concurrency:** libsql `client.transaction()` defaults to write mode, so adoption and a check-in being recorded run one after the other. `recordCheckinAction` re-reads the plan inside its own transaction. An old-path check-in that arrives after adoption is rejected and left in the queue, never converted.
- **Geometry:** the three A72 segments add up to 69.5 + 106.5 + 127.2 = 303.2 km and 38 + 59 + 73 = 170 min. Tests confirm the A2 nodes and segments are identical on both connections. The consumer tests pin totals for all 8 route/entry combinations and check the map, day plan, fuel, documents and the unknown French tolls (NaN).
- **Distance labels:** `useTripDistanceLabel` has three real callers. Search and offline document names no longer show a fixed default distance. The connection control is hidden for A2.
- **Tests and receipts:** the SQLite tests cover the empty upgrade (selected pins kept), check-in/held/booked rows left unchanged, an explicit Hermsdorf choice kept, and the stale partner route. The e2e tests check the notice, the old queued path at 2,767 km, partner visibility, and assert no console or page errors.
- **Recorded results:** I read the saved results only: 73 e2e passed, 1200 unit tests passed, typecheck output empty. I also viewed `automatic-upgrade.png` and `settings-390-pl.png`; both show the notice or control as described.

**Minor, not blocking:** if an old null plan with records later becomes empty (for example, its only held stay is cancelled), it adopts A72 automatically on the next visit and shows the notice. That matches the user's "update the paths" direction.

**Limits:**
- I ran no tests, builds or browser sessions, and didn't rehash the raw research. I didn't re-derive the R1 geometry, reader and guard checks beyond the spot-checks above.
- I didn't look at whether the real household data has records, and per brief I didn't check #65/#66 scope.
- No edits, commits, PR changes or database access.

HEAD was 891de5c4137e153778c38b8cfb5ce61c56a2802a at start and end, matching the remote branch, and `git status` was empty both times.

Nothing needed from you right now.
