// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { SeguroDeImpagoDossierPrintView } from "@/components/housing/SeguroDeImpagoDossierPrintView";
import { ProtokolZdawczoOdbiorczyPrintView } from "@/components/handover/ProtokolZdawczoOdbiorczyPrintView";
import { PetTransitPassPrintView } from "@/components/pet/PetTransitPassPrintView";
import { DgtMatriculationDossierPrintView } from "@/components/transit/DgtMatriculationDossierPrintView";
import { Ex18NieVerdeDossierPrintView } from "@/components/landing/Ex18NieVerdeDossierPrintView";
import { RiviaTransferRequestPrintView } from "@/components/landing/RiviaTransferRequestPrintView";
import { PadronDossierPrintView } from "@/components/landing/PadronDossierPrintView";
import { SipHealthcareDossierPrintView } from "@/components/landing/SipHealthcareDossierPrintView";
import { SepaDirectDebitPrintView } from "@/components/landing/SepaDirectDebitPrintView";
import { getDefaultSipDossier } from "@/lib/calculators/sip_healthcare";
import { generateSepaMandate } from "@/lib/calculators/sepa_migration";
import { buildSolvencyDossierPackage, DEFAULT_MARLENA_SOLVENCY_PROFILE, DEFAULT_PATRYK_SOLVENCY_PROFILE, DEFAULT_SOLVENCY_CHECKLIST, DEFAULT_WARSAW_YIELD_SOLVENCY } from "@/lib/calculators/solvency_dossier";
import { getDefaultHandoverKeys, getDefaultHandoverMeters, getStandardPolishHandoverClauses } from "@/lib/calculators/warsaw_inventory";
import { CANONICAL_PET_PROFILE, getValenciaEmergencyVetClinics, validatePetTransitCompliance } from "@/lib/calculators/pet_transit_compliance";
import { buildMatriculationPackage } from "@/lib/calculators/dgt_matriculation";
import { getDefaultEx18Data, getDefaultPadronData } from "@/lib/calculators/cita_previa_dossier";
import { getDefaultRiviaDossier } from "@/lib/calculators/rivia_registry";
import { LauContractAuditPrintView } from "@/components/housing/LauContractAuditPrintView";
import { SpanishTaxDossierPrintView } from "@/components/landing/SpanishTaxDossierPrintView";
import { evaluateLauContractCompliance, getDefaultLauContractAuditInput } from "@/lib/calculators/lau_contract_compliance";
import { simulateSpanishTaxScenarios } from "@/lib/calculators/spanish_tax_simulator";
import type { Language } from "@/lib/i18n/translations";

afterEach(cleanup);

function printedText(document: React.ReactElement, language: Language = "en") {
  return render(<LanguageProvider initialLanguage={language}>{document}</LanguageProvider>).container.textContent ?? "";
}

it("prints the rental contract check in Polish and labels the Spanish replies for the landlord", () => {
  const input = { ...getDefaultLauContractAuditInput(), agencyFeeChargedToTenantEur: 500 };
  const text = printedText(<LauContractAuditPrintView auditResult={evaluateLauContractCompliance(input)} input={input} />, "pl");
  for (const leftover of ["Dictamen Jurídico", "Texto de Renegociación", "Max 3m", "Legal Audit", "Real Estate Agency Fees", "Arrendador / Inmobiliaria"]) expect(text).not.toContain(leftover);
  expect(text).toContain("Sprawdzenie umowy najmu (LAU i Ley 12/2023)");
  expect(text).toContain("Prowizja Agencji Nieruchomości");
  expect(text).toContain("Proponowana odpowiedź dla wynajmującego (po hiszpańsku):");
});

it("prints the tax summary in Polish with Polish option names and amounts", () => {
  const input = { monthlyGrossRevenueEur: 6000, polishRyczaltRatePercent: 12, autonomoExpenseRatioPercent: 10, autonomoIsTarifaPlana: true };
  const text = printedText(<SpanishTaxDossierPrintView simulation={simulateSpanishTaxScenarios(input)} input={input} />, "pl");
  for (const leftover of ["Informe de Planificación", "Desglose Mensual", "Neto Mensual", "Spanish Tax Briefing", "Polish B2B Ryczałt", "/mes"]) expect(text).not.toContain(leftover);
  expect(text).toContain("Podsumowanie podatków: Hiszpania czy Polska");
  expect(text).toContain("Polski B2B, ryczałt (12%)");
  expect(text).toContain("Przychód przed opodatkowaniem:6000,00 €");
  expect(text).not.toMatch(/stawka podatku: \d+\.\d/);
});

it("dates the English contract check and tax summary in the day-month-year format used across the app", () => {
  vi.useFakeTimers({ now: new Date("2026-11-02T12:00:00Z"), toFake: ["Date"] });
  try {
    const lauInput = getDefaultLauContractAuditInput();
    expect(printedText(<LauContractAuditPrintView auditResult={evaluateLauContractCompliance(lauInput)} input={lauInput} />)).toContain("Printed on 2 Nov 2026");
    cleanup();
    const taxInput = { monthlyGrossRevenueEur: 6000, polishRyczaltRatePercent: 12, autonomoExpenseRatioPercent: 10, autonomoIsTarifaPlana: true };
    expect(printedText(<SpanishTaxDossierPrintView simulation={simulateSpanishTaxScenarios(taxInput)} input={taxInput} />)).toContain("Printed on 2 Nov 2026");
  } finally {
    vi.useRealTimers();
  }
});

it("presents the solvency summary as prepared by the applicants, not as an official insurer report", () => {
  const pkg = buildSolvencyDossierPackage({ patryk: DEFAULT_PATRYK_SOLVENCY_PROFILE, marlena: DEFAULT_MARLENA_SOLVENCY_PROFILE, warsawYield: DEFAULT_WARSAW_YIELD_SOLVENCY,
    includeWarsawYieldInSolvency: true, targetMonthlyRentEur: 1200, targetNeighborhood: "Ruzafa / Valencia", targetPropertyTitle: "Vivienda en Alquiler",
    liquidReservesEur: 15000, reservesBankName: "Santander / CaixaBank", checklist: DEFAULT_SOLVENCY_CHECKLIST });
  const note = "Preparado por los solicitantes para el arrendador y la aseguradora de impago. Es una estimación, no una decisión de la aseguradora.";
  const text = printedText(<SeguroDeImpagoDossierPrintView pkg={pkg} />);
  expect(text).not.toContain("Informe Oficial de Suscripción");
  expect(text).toContain(note);
  expect(pkg.markdownSolvencyReport).not.toContain("Informe Oficial de Suscripción");
  expect(pkg.markdownSolvencyReport).toContain(note);
});

it("keeps the Spanish EX-18, DGT and RIVIA documents free of English placeholders", () => {
  const ex18 = printedText(<Ex18NieVerdeDossierPrintView data={getDefaultEx18Data("Patryk")} />);
  expect(ex18).not.toContain("NRC-PENDING-BANK");
  expect(ex18).toContain("Pendiente: se obtiene al pagar en el banco");
  cleanup();
  const dgt = printedText(<DgtMatriculationDossierPrintView pkg={buildMatriculationPackage()} />);
  for (const english of ["NIE-PENDING", "Obtain Certificate of Conformity", "Manufacturer / Spanish Collegiate Engineer", "Deregister Vehicle in Poland"]) expect(dgt).not.toContain(english);
  expect(dgt).toContain("Pendiente (solicitud EX-18)");
  expect(dgt).toContain("Obtener el Certificado de Conformidad (COC) o la Ficha Reducida");
  expect(dgt).toContain("Dar de baja el vehículo en Polonia (Wydział Komunikacji)");
  cleanup();
  const rivia = printedText(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("Marlena")} />);
  for (const english of ["EU Pet Passport (PL)", "Booster"]) expect(rivia).not.toContain(english);
  expect(rivia).toContain("Pasaporte europeo emitido en Polonia");
});

it("prints the Spanish documents with Spanish amounts, decimals and dates", () => {
  vi.useFakeTimers({ now: new Date("2026-11-02T12:00:00Z"), toFake: ["Date"] });
  try {
    const solvencyPkg = buildSolvencyDossierPackage({ patryk: DEFAULT_PATRYK_SOLVENCY_PROFILE, marlena: DEFAULT_MARLENA_SOLVENCY_PROFILE, warsawYield: DEFAULT_WARSAW_YIELD_SOLVENCY,
      includeWarsawYieldInSolvency: true, targetMonthlyRentEur: 1200, targetNeighborhood: "Ruzafa / Valencia", targetPropertyTitle: "Vivienda en Alquiler",
      liquidReservesEur: 15000, reservesBankName: "Santander / CaixaBank", checklist: DEFAULT_SOLVENCY_CHECKLIST });
    const mandate = generateSepaMandate({ mandateReference: "VLC-SEPA-ELEC-001", schemeType: "CORE", paymentType: "RCUR", creditorName: "Iberdrola Clientes S.A.U.",
      creditorId: "ES98000A80000000", creditorAddress: "Bilbao, Espana", debtorName: "Patryk Wieczorek", debtorDocNumber: "DL8392019", debtorAddress: "Gran Via 15, Valencia",
      iban: "ES9121000418450200051332", bic: "CAIXESBBXXX", bankName: "CaixaBank", signCity: "Valencia", signDate: "2026-09-08" });
    const documents = {
      solvency: <SeguroDeImpagoDossierPrintView pkg={solvencyPkg} />,
      ex18: <Ex18NieVerdeDossierPrintView data={getDefaultEx18Data("Patryk")} />,
      dgt: <DgtMatriculationDossierPrintView pkg={buildMatriculationPackage()} />,
      rivia: <RiviaTransferRequestPrintView data={getDefaultRiviaDossier("Marlena")} />,
      padron: <PadronDossierPrintView data={getDefaultPadronData()} />,
      sip: <SipHealthcareDossierPrintView data={getDefaultSipDossier("Patryk", "alta_autonomo")} />,
      sepa: <SepaDirectDebitPrintView mandate={mandate} />,
    };
    const texts: Record<string, string> = {};
    for (const [name, document] of Object.entries(documents)) {
      texts[name] = printedText(document);
      cleanup();
      expect(texts[name], name).not.toMatch(/(?<!\d[\s ])€\s?\d/);
      expect(texts[name], name).not.toMatch(/\b\d{4}-\d{2}-\d{2}\b/);
    }
    expect(texts.ex18).toContain("Importe Estatutario: 12,00 €");
    expect(texts.padron).toContain("Fecha Inicio Contrato: 20/11/2026");
    expect(texts.dgt).toContain("Potencia Fiscal (CVF): 13,8 CVF");
    expect(texts.dgt).toContain("De 12 a 15,99 CVF (Prorrateado)");
    expect(texts.solvency).toContain("28,9%");
  } finally {
    vi.useRealTimers();
  }
});

it("asks for the rabies dates to be checked instead of declaring them correct", () => {
  const rivia = printedText(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("Marlena")} />);
  for (const unchecked of ["Posterior a Microchip (Conforme)", "Vacuna de refuerzo en vigor"]) expect(rivia).not.toContain(unchecked);
  expect(rivia).toContain("Comprobar que es posterior a la implantación del microchip");
  expect(rivia).toContain("Comprobar la fecha de validez en el pasaporte europeo");
});

it("writes the English pet travel pass timing without T-minus shorthand", () => {
  const text = printedText(<PetTransitPassPrintView pet={CANONICAL_PET_PROFILE} compliance={validatePetTransitCompliance(CANONICAL_PET_PROFILE)} vetClinics={getValenciaEmergencyVetClinics()} />);
  expect(text).not.toContain("T-48h");
  expect(text).toContain("48 to 24 hours before departure");
  expect(text).toContain("Rabies (first dose or booster)");
});

it("prints the Polish handover record with whole Polish condition labels and Polish room names", () => {
  const details = { protocolType: "handover_to_tenant" as const, propertyAddress: "ul. Mokotowska 45 m. 12, 00-542 Warszawa", handoverDate: "2026-11-03",
    landlordName: "Patryk", landlordId: "", landlordPhone: "", tenantName: "Najemca", tenantId: "", tenantPhone: "",
    meters: getDefaultHandoverMeters(), keys: getDefaultHandoverKeys(), legalClauses: getStandardPolishHandoverClauses("handover_to_tenant") };
  const items = [{ itemName: "Szafka", room: "Kitchen", category: "Appliances", quantity: 1, condition: "fair" as const, estimatedValuePln: 100, isEssential: false },
    { itemName: "Pralka", room: "Bedroom", category: "Garden tools", quantity: 1, condition: "needs_repair" as const, estimatedValuePln: 100, isEssential: false }];
  const text = printedText(<ProtokolZdawczoOdbiorczyPrintView details={details} items={items} />);
  expect(text).toContain("Ślady użytkowania");
  expect(text).toContain("Wymaga naprawy");
  expect(text).toContain("Kuchnia");
  expect(text).toContain("AGD");
  expect(text).not.toContain("Kitchen");
  expect(text).toContain("Sypialnia");
  expect(text).toContain("Garden tools");
});
