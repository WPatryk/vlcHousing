import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { getDefaultEx18Data, getDefaultPadronData } from "@/lib/calculators/cita_previa_dossier";
import { getDefaultSipDossier } from "@/lib/calculators/sip_healthcare";
import { buildMatriculationPackage } from "@/lib/calculators/dgt_matriculation";
import { generateSepaMandate, validateSpanishIban } from "@/lib/calculators/sepa_migration";
import { PadronDossierPrintView } from "./PadronDossierPrintView";
import { Ex18NieVerdeDossierPrintView } from "./Ex18NieVerdeDossierPrintView";
import { SipHealthcareDossierPrintView } from "./SipHealthcareDossierPrintView";
import { SepaDirectDebitPrintView } from "./SepaDirectDebitPrintView";
import { DgtMatriculationDossierPrintView } from "../transit/DgtMatriculationDossierPrintView";

const INVENTED_VALUES = [
  "Wieczorek", "Kowalska", "EA7291048", "EB8392019", "DL8392019", "FP4928104", "1992-04-15", "1994-08-22", "Warszawa", "Kraków",
  "Russafa 24", "Germanies 15", "46004", "+48 500 000 070", "+48 600 000 567", "example.com", "9482103YJ2898B0006TR",
  "Carlos Vicente Navarro Gómez", "22849103D", "+34 612 345 678", "2026-11-20", "2026-11-21", "2026-12-04", "1450", "1 450",
  "NRC-PENDING-BANK", "NIE-PENDING", "461234567890", "46/1234567890", "PL/S1/2026/099482", "ESXXXXXX", "ES9121000418450200051332",
  "Entidad Bancaria Española", "Polska", "undefined",
];

const printoutsOf = (partner: "Patryk" | "Marlena") => ({
  padron: renderToStaticMarkup(<PadronDossierPrintView data={getDefaultPadronData()} />),
  ex18: renderToStaticMarkup(<Ex18NieVerdeDossierPrintView data={getDefaultEx18Data(partner)} />),
  sipAutonomo: renderToStaticMarkup(<SipHealthcareDossierPrintView data={getDefaultSipDossier(partner, "alta_autonomo")} />),
  sipS1: renderToStaticMarkup(<SipHealthcareDossierPrintView data={getDefaultSipDossier(partner, "s1_polish_nfz")} />),
});
const sepaForIban = (iban: string) =>
  generateSepaMandate({
    mandateReference: "VLC-SEPA-ELECTRIC-001",
    schemeType: "CORE",
    paymentType: "RCUR",
    creditorName: "Iberdrola Clientes, S.A.U.",
    creditorId: "ES08000A95748375",
    creditorAddress: "València, España",
    debtorName: "",
    debtorDocNumber: "",
    debtorAddress: "",
    iban,
    signCity: "València",
    signDate: "2026-11-25",
  });
const UNLISTED_BANK_IBAN = "ES9398760001850000000001";
const unlistedBankSepa = sepaForIban(UNLISTED_BANK_IBAN);
const patryk = printoutsOf("Patryk");
const everyPrintout = [
  ...Object.values(patryk),
  ...Object.values(printoutsOf("Marlena")),
  renderToStaticMarkup(<DgtMatriculationDossierPrintView pkg={buildMatriculationPackage()} />),
  renderToStaticMarkup(<SepaDirectDebitPrintView mandate={sepaForIban("")} />),
  renderToStaticMarkup(<SepaDirectDebitPrintView mandate={unlistedBankSepa} />),
];

it("prints no made-up personal data on the padrón, NIE, SIP, DGT and SEPA printouts", () => {
  expect(validateSpanishIban(UNLISTED_BANK_IBAN).isValid).toBe(true);
  expect(unlistedBankSepa.bankName).toBe("");
  expect(unlistedBankSepa.bic).toBe("");
  for (const html of everyPrintout) {
    for (const value of INVENTED_VALUES) expect(html).not.toContain(value);
    expect(html).not.toMatch(/18\D?500|12\D?000/); // invented savings, in any locale's thousands separator
  }
});

it("prints the nationality Polaca (UE) and the insurer NFZ (Polonia) in the Spanish text", () => {
  expect(patryk.ex18).toContain("Polaca (UE)");
  expect(patryk.ex18).toContain("NFZ (Polonia)");
  expect(patryk.sipS1).toContain("NFZ (Polonia)");
});
