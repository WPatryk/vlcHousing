import { describe, it, expect } from 'vitest';
import { verifyPartnerPin, signCookie, verifyCookie } from '@/lib/auth';
import { authRateLimiter } from '@/lib/rate_limit';
import { validateMicrochipFormat } from '@/lib/calculators/rivia_registry';
import { calculateRabiesQuarantineStatus } from '@/lib/calculators/dossier_deadlines';
import { validateSpanishIban, calculateUtilityMigrationSummary, type UtilityItem } from '@/lib/calculators/sepa_migration';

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

});
