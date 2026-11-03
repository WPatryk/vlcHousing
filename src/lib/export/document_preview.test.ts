import { describe, it, expect } from 'vitest';
import {
  calculateA4Scale,
  getNextZoomIn,
  getNextZoomOut,
  formatZoomLabel,
  validateDocumentPreflight,
  A4_PAGE_WIDTH_PX,
  A4_PAGE_HEIGHT_PX,
  ZOOM_PRESETS,
} from './document_preview_helpers';
import { getDefaultSipDossier } from '@/lib/calculators/sip_healthcare';
import { getDefaultRiviaDossier } from '@/lib/calculators/rivia_registry';
import { generateSepaMandate } from '@/lib/calculators/sepa_migration';
import { getDefaultHandoverKeys, getDefaultHandoverMeters } from '@/lib/calculators/warsaw_inventory';
import {
  DEFAULT_PATRYK_SOLVENCY_PROFILE,
  DEFAULT_MARLENA_SOLVENCY_PROFILE,
  DEFAULT_WARSAW_YIELD_SOLVENCY,
  DEFAULT_SOLVENCY_CHECKLIST,
  buildSolvencyDossierPackage,
} from '@/lib/calculators/solvency_dossier';

describe('A4 Document Preview Scaling Engine', () => {
  it('defines standard A4 display dimensions at 96 DPI', () => {
    expect(A4_PAGE_WIDTH_PX).toBe(794);
    expect(A4_PAGE_HEIGHT_PX).toBe(1123);
    expect(ZOOM_PRESETS).toEqual([0.5, 0.75, 1.0, 1.25, 1.5]);
  });

  it('calculates exact fixed zoom scales with boundary clamping', () => {
    expect(calculateA4Scale(1200, 1.0)).toBe(1.0);
    expect(calculateA4Scale(1200, 0.75)).toBe(0.75);
    expect(calculateA4Scale(1200, 0.5)).toBe(0.5);
    expect(calculateA4Scale(1200, 1.5)).toBe(1.5);
    // Boundary clamps [0.35, 2.0]
    expect(calculateA4Scale(1200, 0.1)).toBe(0.35);
    expect(calculateA4Scale(1200, 3.5)).toBe(2.0);
  });

  it('calculates fit-to-width scale based on container width', () => {
    const scale826 = calculateA4Scale(826, 'fit', 32);
    expect(scale826).toBeCloseTo(1.0, 2);

    const mobileScale = calculateA4Scale(400, 'fit', 32);
    expect(mobileScale).toBeCloseTo(0.463, 2);

    const desktopScale = calculateA4Scale(1600, 'fit', 32);
    expect(desktopScale).toBe(1.0);
  });

  it('navigates zoom steps forward and backward', () => {
    expect(getNextZoomIn(0.5)).toBe(0.75);
    expect(getNextZoomIn(0.75)).toBe(1.0);
    expect(getNextZoomIn(1.0)).toBe(1.25);
    expect(getNextZoomIn(1.25)).toBe(1.5);
    expect(getNextZoomIn(1.5)).toBe(1.5);

    expect(getNextZoomOut(1.5)).toBe(1.25);
    expect(getNextZoomOut(1.25)).toBe(1.0);
    expect(getNextZoomOut(1.0)).toBe(0.75);
    expect(getNextZoomOut(0.75)).toBe(0.5);
    expect(getNextZoomOut(0.5)).toBe(0.5);
  });

  it('formats zoom labels cleanly for UI display', () => {
    expect(formatZoomLabel(1.0)).toBe('100%');
    expect(formatZoomLabel(0.75)).toBe('75%');
    expect(formatZoomLabel(0.5)).toBe('50%');
    expect(formatZoomLabel(1.25)).toBe('125%');
    expect(formatZoomLabel('fit')).toBe('Fit');
  });
});

describe('Document Pre-flight Validation Hub', () => {
  describe('Solvency Dossier Pre-flight', () => {
    it('validates a fully populated Solvency Dossier package as ready', () => {
      const pkg = buildSolvencyDossierPackage({
        patryk: DEFAULT_PATRYK_SOLVENCY_PROFILE,
        marlena: DEFAULT_MARLENA_SOLVENCY_PROFILE,
        warsawYield: DEFAULT_WARSAW_YIELD_SOLVENCY,
        includeWarsawYieldInSolvency: true,
        targetMonthlyRentEur: 1200,
        targetNeighborhood: 'Ruzafa',
        targetPropertyTitle: 'Piso en Ruzafa',
        liquidReservesEur: 15000,
        checklist: DEFAULT_SOLVENCY_CHECKLIST,
        generationDate: '2026-09-08',
      });

      const result = validateDocumentPreflight('solvency_dossier', pkg);
      expect(result.isReady).toBe(true);
      expect(result.status).toBe('ready');
      expect(result.readinessScore).toBe(100);
      expect(result.errors).toHaveLength(0);
      expect(result.checks.every((c) => c.passed)).toBe(true);
    });

    it('flags missing applicant ID and 0 income in Solvency Dossier', () => {
      const pkg = buildSolvencyDossierPackage({
        patryk: { ...DEFAULT_PATRYK_SOLVENCY_PROFILE, taxId: '', monthlyNetEur: 0, annualNetEur: 0 },
        marlena: { ...DEFAULT_MARLENA_SOLVENCY_PROFILE, taxId: '', monthlyNetEur: 0, annualNetEur: 0 },
        warsawYield: DEFAULT_WARSAW_YIELD_SOLVENCY,
        includeWarsawYieldInSolvency: false,
        targetMonthlyRentEur: 0,
        targetNeighborhood: '',
        targetPropertyTitle: '',
        liquidReservesEur: 0,
        checklist: [],
        generationDate: '',
      });

      const result = validateDocumentPreflight('solvency_dossier', pkg);
      expect(result.isReady).toBe(false);
      expect(result.status).toBe('incomplete');
      expect(result.readinessScore).toBeLessThan(70);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('SIP Public Healthcare Pre-flight', () => {
    it('validates a complete SIP healthcare dossier', () => {
      const sipData = {
        ...getDefaultSipDossier('Patryk', 'alta_autonomo'),
        isPadronCompleted: true,
      };

      const result = validateDocumentPreflight('sip_healthcare_dossier', sipData);
      expect(result.isReady).toBe(true);
      expect(result.status).toBe('ready');
      expect(result.readinessScore).toBe(100);
    });

    it('issues a warning when Empadronamiento is not yet completed', () => {
      const sipData = {
        ...getDefaultSipDossier('Patryk', 'alta_autonomo'),
        isPadronCompleted: false,
      };

      const result = validateDocumentPreflight('sip_healthcare_dossier', sipData);
      expect(result.status).toBe('warning');
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });

  describe('SEPA Direct Debit Mandate Pre-flight', () => {
    it('validates a valid SEPA mandate with Spanish IBAN', () => {
      const mandate = generateSepaMandate({
        mandateReference: 'VLC-SEPA-ELEC-001',
        schemeType: 'CORE',
        paymentType: 'RCUR',
        creditorName: 'Iberdrola Clientes S.A.U.',
        creditorId: 'ES98000A80000000',
        creditorAddress: 'Bilbao, Espana',
        debtorName: 'Patryk Wieczorek',
        debtorDocNumber: 'DL8392019',
        debtorAddress: 'Gran Via 15, Valencia',
        iban: 'ES9121000418450200051332',
        bic: 'CAIXESBBXXX',
        bankName: 'CaixaBank',
        signCity: 'Valencia',
        signDate: '2026-09-08',
      });

      const result = validateDocumentPreflight('sepa_mandate', mandate);
      expect(result.isReady).toBe(true);
      expect(result.status).toBe('ready');
      expect(result.errors).toHaveLength(0);
    });

    it('flags invalid IBAN and missing debtor document', () => {
      const mandate = generateSepaMandate({
        mandateReference: '',
        schemeType: 'CORE',
        paymentType: 'RCUR',
        creditorName: '',
        creditorId: '',
        creditorAddress: '',
        debtorName: '',
        debtorDocNumber: '',
        debtorAddress: '',
        iban: 'ES00INVALID',
        bic: '',
        bankName: '',
        signCity: '',
        signDate: '',
      });

      const result = validateDocumentPreflight('sepa_mandate', mandate);
      expect(result.isReady).toBe(false);
      expect(result.status).toBe('incomplete');
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('RIVIA Companion Animal Registration Pre-flight', () => {
    it('validates a compliant RIVIA pet dossier', () => {
      const riviaData = getDefaultRiviaDossier('Marlena');
      const result = validateDocumentPreflight('rivia_registry', riviaData);

      expect(result.isReady).toBe(true);
      expect(result.status).toBe('ready');
      expect(result.readinessScore).toBe(100);
    });

    it('flags missing 15-digit ISO microchip format', () => {
      const riviaData = {
        ...getDefaultRiviaDossier('Marlena'),
        pet: {
          ...getDefaultRiviaDossier('Marlena').pet,
          microchipNumber: '12345',
        },
      };

      const result = validateDocumentPreflight('rivia_registry', riviaData);
      expect(result.isReady).toBe(false);
      expect(result.status).toBe('incomplete');
      expect(result.errors).toContain("Enter the pet's microchip number: exactly 15 digits.");
    });
  });

  describe('Other Relocation Dossiers Pre-flight', () => {
    it('validates DGT matriculation dossier', () => {
      const dgtData = {
        vin: 'WAUZZZ8V1KA012345',
        licensePlate: 'WI 12345',
        ownerFullName: 'Patryk Wieczorek',
        ownerDocNumber: 'DL8392019',
        matriculationDate: '2020-05-15',
        itvStationId: 'itv-campanar',
      };

      const result = validateDocumentPreflight('dgt_matriculation', dgtData);
      expect(result.isReady).toBe(true);
      expect(result.status).toBe('ready');
    });

    it('validates Warsaw handover protocol', () => {
      const handoverData = {
        items: [],
        details: {
          propertyAddress: 'ul. Sarmacka 10/12, Warszawa',
          tenantName: 'Jan Nowak',
          meters: getDefaultHandoverMeters(),
          keys: getDefaultHandoverKeys(),
        },
      };

      const result = validateDocumentPreflight('warsaw_handover', handoverData);
      expect(result.isReady).toBe(true);
      expect(result.status).toBe('ready');
    });

    it.each([
      ['sip_health', getDefaultSipDossier('Patryk', 'alta_autonomo'), 'sip-'],
      ['rivia_pet_registry', getDefaultRiviaDossier('Marlena'), 'rivia-'],
    ])('checks the data from the %s dialog with that document\'s own checks', (dialogId, data, checkPrefix) => {
      const result = validateDocumentPreflight(dialogId, data);
      expect(result.checks.length).toBeGreaterThan(1);
      expect(result.checks.every((check) => check.id.startsWith(checkPrefix))).toBe(true);
    });

    it('handles generic fallback dossier with reasonable default', () => {
      const result = validateDocumentPreflight('unknown_dossier', {});
      expect(result.dossierTitle).toBeDefined();
      expect(result.checks.length).toBeGreaterThan(0);
    });
  });

  describe('Completeness text in the selected language', () => {
    const documentTypes = ['solvency_dossier', 'sip_healthcare', 'sepa_mandate', 'rivia_registry', 'dgt_matriculation', 'warsaw_handover', 'rivia_pet_registry'];

    it('shows no broken characters in any title, recipient or check', () => {
      for (const language of ['en', 'pl'] as const) {
        for (const type of documentTypes) {
          const result = validateDocumentPreflight(type, {}, language);
          const text = [result.dossierTitle, result.statutoryAuthority, ...result.checks.flatMap((c) => [c.label, c.hint])].join(' ');
          expect(text, `${language} ${type}`).not.toContain('�');
        }
      }
    });

    it('translates every check label and hint into Polish', () => {
      for (const type of documentTypes) {
        const english = validateDocumentPreflight(type, {}, 'en');
        const polish = validateDocumentPreflight(type, {}, 'pl');
        polish.checks.forEach((check, index) => {
          expect(check.label, `${type} ${check.id}`).not.toBe(english.checks[index].label);
          expect(check.hint, `${type} ${check.id}`).not.toBe(english.checks[index].hint);
        });
      }
    });

    it('keeps the official Spanish name next to the Polish explanation of a missing family doctor', () => {
      const sipData = { ...getDefaultSipDossier('Patryk', 'alta_autonomo'), isPadronCompleted: true, assignedDoctor: {} };
      const result = validateDocumentPreflight('sip_healthcare', sipData, 'pl');
      expect(result.status).toBe('warning');
      expect(result.checks.find((c) => c.id === 'sip-doctor-allocated')?.label).toBe('Lekarz rodzinny (Médico de Cabecera)');
    });

    it('does not show an internal document code as the title', () => {
      expect(validateDocumentPreflight('rivia_pet_registry', {}, 'en').dossierTitle).not.toContain('rivia_pet_registry');
    });

    it('writes the general details check as an instruction, because it is shown even when the check passes', () => {
      const english = validateDocumentPreflight('lau_contract_audit', { input: {} }, 'en').checks[0];
      const polish = validateDocumentPreflight('lau_contract_audit', { input: {} }, 'pl').checks[0];
      expect(english.passed).toBe(true);
      expect(english.hint).toBe('Fill in the document details where you prepare it.');
      expect(polish.hint).toBe('Uzupełnij dane dokumentu tam, gdzie go przygotowujesz.');
    });
  });
});
