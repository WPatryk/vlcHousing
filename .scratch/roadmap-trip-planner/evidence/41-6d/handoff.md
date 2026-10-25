# #41.6d implementation handoff

Implemented in the existing T3 worktree at `C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-0154cb9d`, local branch `t3/overnight-stay-vault-lock`, based on local master `cdb65fe`. The initial inspection found a clean worktree with no WIP commits or prior source edits. All three implementation checkpoints are retained. Push target: `origin feat/41-6d-overnight-stays`; no PR or merge.

## Behavior and scope

The vault derives suggested nights from the persisted plan and displays saved `trip_overnight_stays` details. It supports zero through six nights without a fixed three-stop model. The form saves hotel name, address, booking reference, room rate, parking fee and garage height through the existing upsert/lock actions. Its default rate is the saved plan rate (€100 initially), preserving free stays. Locking and cancellation survive reload and are visible to the other signed partner.

The height check requires garage clearance of measured vehicle height plus 0.05 m. A low known garage disables the lock button. Unknown vehicle or garage height shows an explicit unverified warning and never a passed clearance result; booking can still be saved with that warning. Navigation targets the booked street address. QR passes retain booking details and have no pet fields or pet fees. Household pet data, other pet features and the pocket-card pet panel were not changed.

No edits to stay actions, validation, schema, `RoadTripWorkspace.tsx` or coordinator state files were needed. The existing vault mount call is compatible with 6b. Translations are confined to the assigned `transitHotels` sections. E2E tooling now honors `E2E_PORT`, defaulting to 3000; worker checks used 3004.

## Exported interfaces for integration

```ts
buildHotelVault(input: {
  route: RouteDefinition;
  plan: TripPlan;
  stays: TripOvernightStay[];
  hotelNightRateEur: number;
}): TransitHotel[];

checkGarageClearance(input: {
  garageHeightLimitM: number | null;
  vehicleHeightWithBoxM: number | null;
}): "unknown_vehicle" | "unknown_garage" | "too_low" | "fits";

calculateHotelVaultBudget(hotels: TransitHotel[]): HotelVaultSummary;

generateHotelCheckinPass(params: {
  hotel: TransitHotel;
  guestNames?: string;
  vehiclePlate?: string;
}): HotelCheckinPass;

TransitHotelVaultCard(props: { selectedPartner?: string });
```

`TransitHotel` uses `nightIndex: number`, `nodeId: string` and status `suggested | locked | cancelled`. `PetPolicy`, `TransitHotel.petPolicy`, pass `dogName` and pet summary fields are removed. The vault loads persisted state internally; 6b does not need new parent props. No re-plan API was added by this sub-ticket.

## Verification

- Node 24.21.0; pnpm 9.15.5 proven through the PATH shim (`environment.txt`). Node 20 was not tested locally; CI is the Node 20 arbiter.
- TDD: two clearance tests failed before implementation (`tdd-red.txt`), then passed.
- Focused domain tests: 10 passed in 3 files (`unit-targeted.txt`).
- `corepack pnpm@9.15.5 exec tsc --noEmit`: exit 0 (`tsc.txt`).
- `pnpm verify`: exit 0; lint, 1,011 unit tests in 76 files and production build passed (`verify.txt`). Two existing lint warnings remain in the untouched housing image and map hook files.
- Targeted overnight/transit E2E: 7 passed, including both browser projects (`e2e-targeted.txt`).
- Full `pnpm test:e2e`, `E2E_PORT=3004`: 54 passed in 2.7 minutes (`e2e.txt`).
- Live worktree SQLite/browser checks: EN/PL at 1440×900 and 390×844. Lock/reload/cancel, low and unknown garage clearance, real QR, address links and modal dismissals; zero browser console/page errors and all touched controls at least 44×44 px. See `real-run.md`, screenshots and machine results.
- Complexity: all touched functions ≤9; baseline/final module maxima are 9→9, vault 5→8 and pass 7→7 (`complexity.md`, detailed JSON). The parking projection split was required to reduce the initial callback from 20 to 9.
- No remote database access, production environment files or household pet rewriting. The initial `db:push` could not open the absent local database directory; `db:seed` created and seeded the additive local schema successfully.

Earlier gate failures are retained as evidence: port-3000-only authentication assertions, an icon selected instead of the QR path, and the old config-source string assertion. They were corrected before the final green gates. These were ticket-induced test/tooling fixes, not claimed pre-existing gate failures.

## Acceptance criteria

The whole shared “Hotel vault supports 0–6 nights and the height check. No pet fields remain” criterion is completed and checked. Every 6d-specific item is delivered, including persistent partner-visible lock/cancel, default room rate, navigation/QR, and the new desktop/mobile journey.

Other shared #41.6 checkboxes remain unchecked: re-plan options, all workspace state/rewiring, the rewritten multi-feature transit journey, whole-workspace UI verification and root documentation are owned by the coordinator/other sub-tickets. The full automated gates passed here, but this worker does not mark the shared ticket complete.

## Documentation and remaining work

`docs-impact.md` classifies all required root docs, every file under `docs/`, the ticket and changed code documentation. The ticket checks only the vault criterion. The historical architecture report has a dated vault supersession banner and a current vault row. Exact root-document replacement text is provided for the coordinator; root documents remain untouched.

Open questions: none blocking 6d. Coordinator work remains: uninvolved-family review, root-document synchronization and normal integration. No PR or merge was performed.

## Contributing families

OpenAI / GPT-6.1 only contributed to this implementation. The previous Claude attempt left no tracked source edits or WIP commits in the inspected worktree, so no Claude co-author trailer is claimed. No additional sub-agents were spawned.

## Touched files (besides this evidence directory)

- `src/lib/calculators/transit_hotels.ts`
- `src/lib/calculators/transit_hotels.test.ts`
- `src/lib/calculators/transit_hotels_clearance.test.ts`
- `src/lib/calculators/transit_hotels_vault.test.ts`
- `src/components/transit/TransitHotelVaultCard.tsx`
- `src/components/transit/TransitHotelPassModal.tsx`
- `src/lib/i18n/translations.ts` (transitHotels only)
- `src/tests/fixtures/legacy_transit.ts`
- `src/lib/e2e_suite_integrity.test.ts`
- `e2e/overnight_stays.spec.ts`
- `e2e/transit_execution.spec.ts` (vault assertions only)
- `e2e/auth_session.spec.ts` (configured-port URL assertions only)
- `e2e/helpers/auth.ts` (configured-port cookie URL only)
- `e2e/server.ts`
- `playwright.config.ts`
- `docs/codebase-analysis-ux-dx-ax.md`
- `.scratch/roadmap-trip-planner/issues/41-6-replan-options-and-overnight-locking.md`
