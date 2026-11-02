# Complexity check

ESLint compared source with the base. New functions stay at or below 10; existing functions above 10 do not increase. The viewing action stays at 20. Raw details: complexity-raw.json.

| Source | Largest before | Largest after |
| --- | ---: | ---: |
| src/app/actions.ts | 32 | 32 |
| src/components/CommandCenterApp.tsx | 21 | 21 |
| src/components/housing/InquiryGeneratorModal.tsx | 15 | 15 |
| src/components/housing/LauContractAuditorModal.tsx | 18 | 18 |
| src/components/housing/PropertyIngestionModal.tsx | 57 | 57 |
| src/components/housing/ScheduleViewingModal.tsx | 15 | 15 |
| src/components/housing/SolvencyDossierModal.tsx | 34 | 28 |
| src/components/landing/SpanishTaxSimulatorCard.tsx | 11 | 8 |
| src/components/maps/ValenciaNeighborhoodMap.tsx | 13 | 7 |
| src/components/workspaces/HousingWorkspace.tsx | 3 | 3 |
| src/components/workspaces/RunwayWorkspace.tsx | 74 | 73 |
| src/components/workspaces/housing/HousingBookmarkletModal.tsx | 5 | 6 |
| src/components/workspaces/housing/HousingCard.tsx | 29 | 23 |
| src/components/workspaces/housing/HousingEditModal.tsx | 36 | 18 |
| src/components/workspaces/housing/HousingFilters.tsx | 32 | 13 |
| src/components/workspaces/housing/HousingHeader.tsx | 5 | 5 |
| src/components/workspaces/housing/HousingKanbanView.tsx | 6 | 4 |
| src/components/workspaces/housing/HousingModalsContainer.tsx | 13 | 13 |
| src/components/workspaces/housing/HousingSolvencyCard.tsx | 7 | 3 |
| src/components/workspaces/housing/HousingStatsHUD.tsx | 9 | 3 |
| src/components/workspaces/housing/HousingTableRow.tsx | 27 | 21 |
| src/components/workspaces/housing/HousingTableView.tsx | 22 | 22 |
| src/components/workspaces/housing/HousingWarsawYieldCard.tsx | 8 | 2 |
| src/components/workspaces/housing/useHousingWorkspace.ts | 40 | 40 |
| src/components/workspaces/runway/HouseholdCommandCard.tsx | 5 | 6 |
| src/components/workspaces/runway/LiquidReservesPotsCard.tsx | 1 | 2 |
| src/components/workspaces/runway/PartnerIncomeCard.tsx | 16 | 16 |
| src/components/workspaces/runway/RunwayCategoryLedger.tsx | 10 | 10 |
| src/components/workspaces/runway/RunwayExpenseModal.tsx | 26 | 22 |
| src/components/workspaces/runway/RunwaySettlementCard.tsx | 32 | 14 |
| src/components/workspaces/runway/RunwaySummaryHUD.tsx | 6 | 4 |
| src/components/workspaces/runway/WarsawRentalCard.tsx | 2 | 1 |
| src/lib/calculators/landlord_inquiry.ts | 13 | 13 |
| src/lib/calculators/lau_contract_compliance.ts | 5 | 5 |
| src/lib/calculators/spanish_tax_simulator.ts | 6 | 6 |
| src/lib/i18n/translations.ts | 0 | 0 |
| src/lib/i18n/trip_format.ts | 5 | 5 |
| src/lib/maps/route_map_data.ts | 34 | 34 |
| src/components/workspaces/housing/housing_copy.ts | 0 | 2 |
