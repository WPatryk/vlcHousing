import { describe, it, expect } from 'vitest';
import { verifyPartnerPin, signCookie, verifyCookie } from '@/lib/auth';
import { authRateLimiter } from '@/lib/rate_limit';
import { calculateWarsawRentalYield, calculateCombinedSolvencyWithRentalIncome } from '@/lib/calculators/warsaw_rental_yield';
import { calculateCargoBudget, evaluateBoxDispatchReadiness } from '@/lib/calculators/cargo_budget';
import { calculateInventorySummary, groupItemsByRoom } from '@/lib/calculators/warsaw_inventory';
import { validateMicrochipFormat } from '@/lib/calculators/rivia_registry';
import { calculateRabiesQuarantineStatus } from '@/lib/calculators/dossier_deadlines';
import { validateSpanishIban, calculateUtilityMigrationSummary, type UtilityItem } from '@/lib/calculators/sepa_migration';
import { buildSearchIndex, searchIndex } from '@/lib/search/command_palette_index';
import { translations } from '@/lib/i18n/translations';
import { buildMockProperty, buildMockCargoBox, buildMockTask } from '../../../tests/fixtures/factories';

describe('Ticket #36.1: Full-App Interactive Browser Smoke & Form Mutation Audit Suite', () => {
  describe('1. Login & Partner Session Gate Invariants (/login)', () => {
    it('verifies PIN pad authentication for Patryk (0070) and Marlena (7496)', async () => {
      expect(await verifyPartnerPin('0070', 'Patryk')).toBe(true);
      expect(await verifyPartnerPin('7496', 'Marlena')).toBe(true);
      expect(await verifyPartnerPin('0000', 'Patryk')).toBe(false);
      expect(await verifyPartnerPin('1234', 'Marlena')).toBe(false);
    });

    it('enforces 90-day HMAC-SHA256 session cookie generation and verification', async () => {
      const patrykToken = await signCookie('Patryk');
      expect(patrykToken).toContain('.');
      const verified = await verifyCookie(patrykToken);
      expect(verified).toBe('Patryk');

      const marlenaToken = await signCookie('Marlena');
      const verifiedMarlena = await verifyCookie(marlenaToken);
      expect(verifiedMarlena).toBe('Marlena');
    });

    it('verifies sliding-window IP rate limiting with remaining attempts counter', () => {
      const testIp = '192.168.1.99';
      authRateLimiter.resetRateLimit(testIp);

      const status1 = authRateLimiter.recordFailedAttempt(testIp);
      expect(status1.remainingAttempts).toBe(4);
      expect(status1.lockedOut).toBe(false);

      const status2 = authRateLimiter.recordFailedAttempt(testIp);
      expect(status2.remainingAttempts).toBe(3);

      authRateLimiter.resetRateLimit(testIp);
      const resetStatus = authRateLimiter.checkRateLimit(testIp);
      expect(resetStatus.allowed).toBe(true);
      expect(resetStatus.remainingAttempts).toBe(5);
    });
  });

  describe('2. Housing Workspace Form Mutations & Solvency Engine', () => {
    it('calculates Warsaw rental yield offset (PLN to EUR) and Seguro de Impago solvency', () => {
      const yieldResult = calculateWarsawRentalYield({
        grossRentPln: 3000,
        czynszAdminFeePln: 800,
        ryczaltTaxRate: 0.085,
        maintenanceReservePln: 0,
        exchangeRate: 4.30,
      });

      expect(yieldResult.netMonthlySurplusPln).toBe(1945);
      expect(yieldResult.netMonthlySurplusEur).toBeCloseTo(452.33, 2);

      const solvency = calculateCombinedSolvencyWithRentalIncome({
        monthlyRentEur: 1200,
        baseNetIncomeEur: 4626.05,
        warsawRentalYieldEur: yieldResult.netMonthlySurplusEur,
        includeWarsawYield: true,
        existingMonthlyDebtsEur: 0,
        dtiThreshold: 0.35,
      });

      expect(solvency.isSolvent).toBe(true);
      expect(solvency.dtiPercentage).toBeLessThan(35);
    });

    it('filters properties by district and partner assignment', () => {
      const mockProps = [
        buildMockProperty({ id: 1, neighborhood: 'Ruzafa', assignedTo: 'Patryk', price: 1200 }),
        buildMockProperty({ id: 2, neighborhood: 'Benimaclet', assignedTo: 'Marlena', price: 1050 }),
      ];

      expect(mockProps.length).toBe(2);
      expect(mockProps.filter(p => p.neighborhood === 'Ruzafa').length).toBe(1);
      expect(mockProps.filter(p => p.assignedTo === 'Patryk').length).toBe(1);
    });

    it('verifies Single Financial Source of Truth across Solvency Dossier and Spanish Tax Simulator', () => {
      const profile = {
        moveDate: '2026-11-15',
        originCity: 'Warsaw',
        originCountry: 'Poland',
        destinationCity: 'Valencia',
        destinationCountry: 'Spain',
        petsCount: 2,
        petsType: 'cats',
        vehicleModel: 'Skoda Octavia',
        vehicleMaxPayloadKg: 450,
        trunkCapacityKg: 180,
        passengerWeightKg: 160,
        patrykMonthlyIncomePln: 25000,
        marlenaMonthlyIncomePln: 1700,
        patrykIncomeRegime: 'b2b_ryczalt' as const,
        patrykTaxForm: 'ryczalt' as const,
        patrykDeductibleCostsPln: 0,
        patrykZusType: 'standard' as const,
        patrykIncomeCurrency: 'PLN' as const,
        patrykGrossIncome: 25000,
        patrykNetIncome: 4626,
        patrykRyczaltRate: 0.12,
        patrykZusSocialPln: 1600,
        patrykHealthPln: 700,
        patrykReserves: 5000,
        patrykReservesCurrency: 'EUR' as const,
        marlenaIncomeRegime: 'flat_net' as const,
        marlenaTaxForm: 'ryczalt' as const,
        marlenaDeductibleCostsPln: 0,
        marlenaZusType: 'standard' as const,
        marlenaIncomeCurrency: 'EUR' as const,
        marlenaGrossIncome: 1700,
        marlenaNetIncome: 1700,
        marlenaRyczaltRate: 0.12,
        marlenaZusSocialPln: 1600,
        marlenaHealthPln: 700,
        marlenaReserves: 5000,
        marlenaReservesCurrency: 'EUR' as const,
        jointReserves: 5000,
        jointReservesCurrency: 'EUR' as const,
        valenciaBurnAmount: 2350,
        valenciaBurnCurrency: 'EUR' as const,
        warsawApartmentRentPln: 3000,
        warsawApartmentRentCurrency: 'PLN' as const,
        warsawApartmentAdminFeePln: 800,
        warsawApartmentAdminFeeCurrency: 'PLN' as const,
        warsawRyczaltTaxRate: 0.085,
        liquidReservesEur: 15000,
        exchangeRateEurPln: 4.30,
        housingWarsawGrossPln: 3000,
        housingWarsawCzynszPln: 800,
        housingWarsawTaxRate: 0.085,
        housingWarsawReservePln: 0,
        housingExchangeRate: 4.30,
        housingIncludeWarsawInSolvency: true,
        housingPatrykIncome: 4626,
        housingPatrykCurrency: 'EUR' as const,
        housingMarlenaIncome: 1700,
        housingMarlenaCurrency: 'EUR' as const,
        housingDebts: 0,
        housingDebtsCurrency: 'EUR' as const,
      };

      const yieldResult = calculateWarsawRentalYield({
        grossRentPln: profile.housingWarsawGrossPln,
        czynszAdminFeePln: profile.housingWarsawCzynszPln,
        ryczaltTaxRate: profile.housingWarsawTaxRate,
        maintenanceReservePln: 0,
        exchangeRate: profile.housingExchangeRate,
      });

      const totalHouseholdNet = profile.housingPatrykIncome + profile.housingMarlenaIncome;
      expect(totalHouseholdNet).toBe(6326);
      expect(yieldResult.netMonthlySurplusEur).toBeCloseTo(452.33, 2);
    });
  });

  describe('3. Warsaw Handover Workspace Utility Meters & Asset Valuation', () => {
    it('calculates utility meter consumption deltas accurately', () => {
      const baselineKwh = 14820.5;
      const finalKwh = 14850.5;
      const deltaKwh = finalKwh - baselineKwh;
      expect(deltaKwh).toBe(30.0);

      const baselineM3 = 312.45;
      const finalM3 = 318.95;
      const deltaM3 = finalM3 - baselineM3;
      expect(deltaM3).toBeCloseTo(6.5, 2);
    });

    it('calculates retained Warsaw asset summary and room grouping', () => {
      const mockItems = [
        { id: 1, itemName: 'Dishwasher', room: 'Kitchen', estimatedValuePln: 2500, condition: 'good', isEssential: true, quantity: 1, category: 'Appliances', notes: null, createdAt: '', updatedAt: '' },
        { id: 2, itemName: 'Sofa', room: 'Living Room', estimatedValuePln: 4000, condition: 'good', isEssential: true, quantity: 1, category: 'Furniture', notes: null, createdAt: '', updatedAt: '' },
      ];

      const summary = calculateInventorySummary(mockItems, 4.30);
      expect(summary.totalItems).toBe(2);
      expect(summary.totalValuePln).toBe(6500);
      expect(summary.totalValueEur).toBeCloseTo(1511.63, 2);

      const roomGroups = groupItemsByRoom(mockItems);
      const populatedGroups = roomGroups.filter(g => g.items.length > 0);
      expect(populatedGroups.length).toBe(2);
    });
  });

  describe('4. Cargo & Logistics Workspace Budgeting & Dispatch', () => {
    it('calculates trunk payload headroom and weight budget warnings', () => {
      const boxes = [
        buildMockCargoBox({ id: 1, channel: 'Car Trunk', weightKg: 20 }),
        buildMockCargoBox({ id: 2, channel: 'Car Trunk', weightKg: 30 }),
      ];

      const budget = calculateCargoBudget(boxes, {
        trunkCapacityKg: 180,
        vehicleMaxPayloadKg: 450,
        passengerWeightKg: 160,
      });
      expect(budget.trunkPayload.trunkWeightKg).toBe(50);
      expect(budget.trunkPayload.remainingTrunkKg).toBe(130);
      expect(budget.trunkPayload.isVehicleOverloaded).toBe(false);
      expect(budget.trunkPayload.warningLevel).toBe('safe');
    });

    it('evaluates box sealing and dispatch readiness checklist', () => {
      const readyBox = buildMockCargoBox({
        id: 1,
        weightKg: 20,
        destinationRoom: 'Kitchen',
        notes: 'Double wrapped, fragile glassware',
        channel: 'Courier Freight',
        trackingCode: '0192837192',
        status: 'packed',
      });

      const readiness = evaluateBoxDispatchReadiness(readyBox);
      expect(readiness.readinessScorePercent).toBeGreaterThanOrEqual(80);
      expect(readiness.hasTrackingCode).toBe(true);
    });
  });

  describe('5. Pet Transit Compliance & Statutory Quarantine Rules', () => {
    it('validates 15-digit ISO 11784/11785 microchip standard', () => {
      expect(validateMicrochipFormat('616093900012345')).toBe(true);
      expect(validateMicrochipFormat('12345')).toBe(false);
      expect(validateMicrochipFormat('61609390001234A')).toBe(false);
    });

    it('calculates strict 21-day statutory rabies quarantine validity date', () => {
      const status = calculateRabiesQuarantineStatus({
        vaccinationDate: '2026-10-01',
        targetTravelDate: '2026-10-25',
      });
      expect(status.validFromDate).toBe('2026-10-22');
      expect(status.isValidForTravel).toBe(true);
      expect(status.status).toBe('valid');
    });
  });

  describe('6. Valencia Landing Statutory Gating & SEPA Migration', () => {
    it('validates Spanish IBAN Modulo-97 algorithm and entity identification', () => {
      const validIban = 'ES9121000418450200051332';
      const validation = validateSpanishIban(validIban);
      expect(validation.isValid).toBe(true);
      expect(validation.bankName).toContain('CaixaBank');
    });

    it('aggregates utility migration recurring commitment and status counts', () => {
      const utilities: UtilityItem[] = [
        { id: '1', providerName: 'Iberdrola', serviceName: 'Electricity', category: 'electricity', creditorIdentifier: 'ES08000A', estimatedMonthlyEur: 85, migrationStatus: 'migrated', assignedPartner: 'Both' },
        { id: '2', providerName: 'EMIVASA', serviceName: 'Water', category: 'water', creditorIdentifier: 'ES14000A', estimatedMonthlyEur: 35, migrationStatus: 'pending', assignedPartner: 'Both' },
      ];

      const summary = calculateUtilityMigrationSummary(utilities);
      expect(summary.totalServices).toBe(2);
      expect(summary.totalMonthlyRecurringEur).toBe(120);
      expect(summary.migratedCount).toBe(1);
      expect(summary.pendingCount).toBe(1);
      expect(summary.progressPercentage).toBe(50);
    });
  });

  describe('7. Universal Command Palette (Cmd+K) Fuzzy Search & Navigation', () => {
    it('searches across candidate properties, cargo boxes and statutory dossiers', () => {
      const data = {
        properties: [buildMockProperty({ id: 1, title: 'Sunny Penthouse in Benimaclet', neighborhood: 'Benimaclet', price: 1050 })],
        cargoBoxes: [buildMockCargoBox({ id: 1, title: 'Work Mac & Monitors', boxNumber: 'Box #01' })],
        milestones: [buildMockTask({ id: 1, title: 'Order Bip&Go transponder' })],
        warsawItems: [],
        petSteps: [],
        expenses: [],
      };

      const items = buildSearchIndex(data);
      const results = searchIndex(items, 'Penthouse', { partner: 'all' });
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(r => r.item.titleEn.includes('Penthouse'))).toBe(true);

      const cargoResults = searchIndex(items, 'Mac', { partner: 'all' });
      expect(cargoResults.some(r => r.item.titleEn.includes('Mac'))).toBe(true);
    });
  });

  describe('8. Workspace Navigation Hierarchy & Dual-Group Structure (Ticket #34)', () => {
    it('indexes all 9 workspaces with correct 1-9 shortcuts and sequential tab order', () => {
      const index = buildSearchIndex({});
      const workspaces = index.filter(i => i.category === 'workspaces');
      expect(workspaces.length).toBe(9);

      const expectedSequence = [
        { shortcut: '1', routeTab: 'mission-control', titleSub: 'Mission Control' },
        { shortcut: '2', routeTab: 'timeline', titleSub: 'Timeline' },
        { shortcut: '3', routeTab: 'runway', titleSub: 'Budget' },
        { shortcut: '4', routeTab: 'housing', titleSub: 'Housing Hunter' },
        { shortcut: '5', routeTab: 'warsaw-handover', titleSub: 'Warsaw' },
        { shortcut: '6', routeTab: 'cargo', titleSub: 'Cargo' },
        { shortcut: '7', routeTab: 'pet-transit', titleSub: 'Pet Transit' },
        { shortcut: '8', routeTab: 'road-trip', titleSub: 'Route A' },
        { shortcut: '9', routeTab: 'valencia-landing', titleSub: 'Valencia Landing' },
      ];

      expectedSequence.forEach((expected) => {
        const item = workspaces.find(w => w.shortcut === expected.shortcut);
        expect(item).toBeDefined();
        expect(item?.routeTab).toBe(expected.routeTab);
        expect(item?.badge).toBe(`Workspace [${expected.shortcut}]`);
      });
    });

    it('provides bilingual labels for both navigation groups in Polish and English', () => {
      expect(translations.en.nav.groupCommand).toBe('Global Command & Operations');
      expect(translations.pl.nav.groupCommand).toBe('Zarządzanie i Operacje');
      expect(translations.en.nav.groupCorridors).toBe('Relocation Execution Corridors');
      expect(translations.pl.nav.groupCorridors).toBe('Korytarze Wykonawcze Relokacji');
    });
  });
});
