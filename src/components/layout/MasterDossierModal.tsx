"use client";

import { useTripAnchors } from "@/lib/TripAnchorContext";
import { getTripDeparture, getTripArrival } from "@/lib/calculators/trip_settings";
import React, { useState } from "react";
import {
  getMasterDossierCatalog,
  calculateMasterDossierBundleSummary,
  MasterDossierItem,
} from "@/lib/export/master_dossier";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { Language, Translations } from "@/lib/i18n/translations";
import { fillTemplate, formatWallClock } from "@/lib/i18n/trip_format";
import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";
import { SeguroDeImpagoDossierPrintView } from "@/components/housing/SeguroDeImpagoDossierPrintView";
import { ProtokolZdawczoOdbiorczyPrintView } from "@/components/handover/ProtokolZdawczoOdbiorczyPrintView";
import { PetTransitPassPrintView } from "@/components/pet/PetTransitPassPrintView";
import { RoadTripEmergencyPrintView } from "@/components/transit/RoadTripEmergencyPrintView";
import { DgtMatriculationDossierPrintView } from "@/components/transit/DgtMatriculationDossierPrintView";
import { LauContractAuditPrintView } from "@/components/housing/LauContractAuditPrintView";
import { SipHealthcareDossierPrintView } from "@/components/landing/SipHealthcareDossierPrintView";
import { SepaDirectDebitPrintView } from "@/components/landing/SepaDirectDebitPrintView";
import { RiviaTransferRequestPrintView } from "@/components/landing/RiviaTransferRequestPrintView";
import { PadronDossierPrintView } from "@/components/landing/PadronDossierPrintView";
import { Ex18NieVerdeDossierPrintView } from "@/components/landing/Ex18NieVerdeDossierPrintView";
import { TransitPocketCardPrintView } from "@/components/transit/TransitPocketCardPrintView";
import { getDefaultEx18Data, getDefaultPadronData } from "@/lib/calculators/cita_previa_dossier";

import {
  buildSolvencyDossierPackage,
  DEFAULT_PATRYK_SOLVENCY_PROFILE,
  DEFAULT_MARLENA_SOLVENCY_PROFILE,
  DEFAULT_WARSAW_YIELD_SOLVENCY,
  DEFAULT_SOLVENCY_CHECKLIST,
} from "@/lib/calculators/solvency_dossier";
import {
  getDefaultHandoverMeters,
  getDefaultHandoverKeys,
  getStandardPolishHandoverClauses,
  WarsawApartmentItemInput,
  HandoverProtocolDetails,
} from "@/lib/calculators/warsaw_inventory";
import { getDefaultSipDossier } from "@/lib/calculators/sip_healthcare";
import { generateSepaMandate } from "@/lib/calculators/sepa_migration";
import {
  getDefaultLauContractAuditInput,
  evaluateLauContractCompliance,
} from "@/lib/calculators/lau_contract_compliance";
import {
  CANONICAL_PET_PROFILE,
  validatePetTransitCompliance,
  getValenciaEmergencyVetClinics,
} from "@/lib/calculators/pet_transit_compliance";
import { useSavedTripDocuments } from "@/components/transit/useSavedTripDocuments";
import { buildMatriculationPackage } from "@/lib/calculators/dgt_matriculation";
import { getDefaultRiviaDossier } from "@/lib/calculators/rivia_registry";

import {
  FileCheck2,
  Printer,
  X,
  CheckCircle2,
  ShieldCheck,
  Building,
  Car,
  Dog,
  Scale,
  Layers,
  Eye,
} from "lucide-react";

interface MasterDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDossier?: (dossierId: string) => void;
}

const OUTPUT_LANGUAGE_KEY = {
  es: "languageEs",
  esVa: "languageEsVa",
  esEn: "languageEsEn",
  pl: "languagePl",
  en: "languageEn",
  screen: "languageScreen",
} as const;

function describeDocument(item: MasterDossierItem, language: Language, t: Translations) {
  return {
    title: language === "pl" ? item.titlePl : item.titleEn,
    subtitle: language === "pl" ? item.subtitlePl : item.subtitleEn,
    documentLanguage: fillTemplate(t.masterDossier.documentLanguage, { language: t.masterDossier[OUTPUT_LANGUAGE_KEY[item.outputLanguage]] }),
  };
}

interface BinderDocument {
  content: React.ReactNode;
  data: unknown;
}

function findBinderDocument(documents: Map<string, BinderDocument>, id: string | null, fallbackContent: React.ReactNode): BinderDocument {
  return (id === null ? undefined : documents.get(id)) ?? { content: fallbackContent, data: {} };
}

export function MasterDossierModal({
  isOpen,
  onClose,
  onOpenDossier,
}: MasterDossierModalProps) {
  const anchors = useTripAnchors();
  const { t, language } = useLanguage();
  const [dossiers] = useState<MasterDossierItem[]>(getMasterDossierCatalog());
  const [previewDossierId, setPreviewDossierId] = useState<string | null>(null);
  const { data: tripDocuments, error: tripError } = useSavedTripDocuments({ isOpen: isOpen && previewDossierId !== null });

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewDossierId) {
          setPreviewDossierId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, previewDossierId]);

  if (!isOpen) return null;

  const summary = calculateMasterDossierBundleSummary(getTripArrival(anchors).slice(0, 10), dossiers);
  const previewItem = dossiers.find((item) => item.id === previewDossierId);
  const previewText = previewItem && describeDocument(previewItem, language, t);

  const getDossierIcon = (category: string) => {
    switch (category) {
      case "housing":
        return <Scale className="w-4 h-4 text-amber-700" />;
      case "warsaw":
        return <Building className="w-4 h-4 text-amber-700" />;
      case "pet":
        return <Dog className="w-4 h-4 text-emerald-700" />;
      case "transit":
        return <Car className="w-4 h-4 text-sky-700" />;
      case "landing":
        return <ShieldCheck className="w-4 h-4 text-terracotta-700" />;
      default:
        return <FileCheck2 className="w-4 h-4 text-stone-700" />;
    }
  };

  const defaultSolvencyPkg = buildSolvencyDossierPackage({
    patryk: DEFAULT_PATRYK_SOLVENCY_PROFILE,
    marlena: DEFAULT_MARLENA_SOLVENCY_PROFILE,
    warsawYield: DEFAULT_WARSAW_YIELD_SOLVENCY,
    includeWarsawYieldInSolvency: true,
    targetMonthlyRentEur: 1200,
    targetNeighborhood: "Ruzafa / Valencia",
    targetPropertyTitle: "Vivienda en Alquiler",
    liquidReservesEur: 15000,
    reservesBankName: "Santander / CaixaBank",
    checklist: DEFAULT_SOLVENCY_CHECKLIST,
  });

  const defaultWarsawItems: WarsawApartmentItemInput[] = [
    { itemName: "Lodówka Bosch NoFrost", room: "Kitchen", category: "Appliances", quantity: 1, condition: "good", estimatedValuePln: 2500, isEssential: true },
    { itemName: "Pralka Samsung EcoBubble", room: "Bathroom", category: "Appliances", quantity: 1, condition: "good", estimatedValuePln: 2000, isEssential: true },
    { itemName: "Sofa rozkładana 3-osobowa", room: "Living Room", category: "Furniture", quantity: 1, condition: "good", estimatedValuePln: 3000, isEssential: true },
    { itemName: "Łóżko 160x200 z materacem", room: "Bedroom", category: "Furniture", quantity: 1, condition: "good", estimatedValuePln: 2500, isEssential: true },
  ];

  const defaultWarsawDetails: HandoverProtocolDetails = {
    protocolType: "handover_to_tenant",
    propertyAddress: "ul. Mokotowska 45 m. 12, 00-542 Warszawa",
    handoverDate: getTripDeparture(anchors).slice(0, 10),
    landlordName: "Patryk Wieczorek",
    landlordId: "PESEL: 90010199999",
    landlordPhone: "+48 600 123 456",
    tenantName: "Nowy Najemca",
    tenantId: "PESEL: 95050512345",
    tenantPhone: "+48 500 987 654",
    meters: getDefaultHandoverMeters(),
    keys: getDefaultHandoverKeys(),
    legalClauses: getStandardPolishHandoverClauses("handover_to_tenant"),
  };

  const defaultSipData = getDefaultSipDossier("Patryk", "alta_autonomo");
  const defaultSepaMandate = generateSepaMandate({
    mandateReference: "VLC-SEPA-ELEC-001",
    schemeType: "CORE",
    paymentType: "RCUR",
    creditorName: "Iberdrola Clientes S.A.U.",
    creditorId: "ES98000A80000000",
    creditorAddress: "Bilbao, Espana",
    debtorName: "Patryk Wieczorek",
    debtorDocNumber: "DL8392019",
    debtorAddress: "Gran Via 15, Valencia",
    iban: "ES9121000418450200051332",
    bic: "CAIXESBBXXX",
    bankName: "CaixaBank",
    signCity: "Valencia",
    signDate: "2026-09-08",
  });

  const defaultLauInput = getDefaultLauContractAuditInput();
  const defaultLauAudit = evaluateLauContractCompliance(defaultLauInput);
  const defaultDgtPkg = buildMatriculationPackage();
  const defaultRiviaData = getDefaultRiviaDossier("Marlena");

  const defaultPadronData = getDefaultPadronData();
  const defaultEx18Data = getDefaultEx18Data("Patryk");
  const petCompliance = validatePetTransitCompliance(CANONICAL_PET_PROFILE);

  const tripLoading = <p role="status">{tripError || t.tripDocument.loading}</p>;
  const emergencyDocument = tripDocuments ? <RoadTripEmergencyPrintView trip={tripDocuments} /> : tripLoading;
  const pocketDocument = tripDocuments ? <TransitPocketCardPrintView trip={tripDocuments} /> : tripLoading;
  const solvencyDocument = <SeguroDeImpagoDossierPrintView pkg={defaultSolvencyPkg} />;
  const sipDocument = { content: <SipHealthcareDossierPrintView data={defaultSipData} />, data: defaultSipData };

  const binderDocuments = new Map<string, BinderDocument>([
    ["solvency_dossier", { content: solvencyDocument, data: defaultSolvencyPkg }],
    ["warsaw_handover", { content: <ProtokolZdawczoOdbiorczyPrintView details={defaultWarsawDetails} items={defaultWarsawItems} />, data: { items: defaultWarsawItems, details: defaultWarsawDetails } }],
    ["pet_transit_pass", {
      content: <PetTransitPassPrintView pet={CANONICAL_PET_PROFILE} compliance={petCompliance} vetClinics={getValenciaEmergencyVetClinics()} />,
      data: { pet: CANONICAL_PET_PROFILE, compliance: petCompliance },
    }],
    ["road_emergency_dossier", { content: emergencyDocument, data: {} }],
    ["dgt_matriculation", { content: <DgtMatriculationDossierPrintView pkg={defaultDgtPkg} />, data: defaultDgtPkg }],
    ["lau_contract_audit", { content: <LauContractAuditPrintView auditResult={defaultLauAudit} input={defaultLauInput} />, data: { auditResult: defaultLauAudit, input: defaultLauInput } }],
    ["sip_healthcare", sipDocument],
    ["sip_healthcare_dossier", sipDocument],
    ["sepa_mandate", { content: <SepaDirectDebitPrintView mandate={defaultSepaMandate} />, data: defaultSepaMandate }],
    ["rivia_pet_registry", { content: <RiviaTransferRequestPrintView data={defaultRiviaData} />, data: defaultRiviaData }],
    ["transit_pocket_card", { content: pocketDocument, data: {} }],
    ["padron_dossier", { content: <PadronDossierPrintView data={defaultPadronData} />, data: defaultPadronData }],
    ["ex18_dossier", { content: <Ex18NieVerdeDossierPrintView data={defaultEx18Data} />, data: defaultEx18Data }],
  ]);
  const previewDocument = findBinderDocument(binderDocuments, previewDossierId, solvencyDocument);

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.masterDossier.modalTitle}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
      >
        <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-5 my-4 max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 shadow-2xs">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-serif font-bold text-stone-900">
                  {t.masterDossier.modalTitle}
                </h3>
                <p className="text-xs">{t.tripAnchors.departure}: {formatWallClock(getTripDeparture(anchors), language)} · {t.tripAnchors.arrival}: {formatWallClock(getTripArrival(anchors), language)}</p>
                <p className="text-xs text-stone-500 font-mono">
                  {t.masterDossier.modalSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* HUD Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200 text-xs">
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-2xs">
              <span className="text-stone-500 block text-[10px] uppercase font-bold tracking-wider">
                {t.masterDossier.totalDossiers}
              </span>
              <span className="text-lg font-mono font-bold text-stone-900">
                {summary.totalDossiers}
              </span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-2xs">
              <span className="text-stone-500 block text-[10px] uppercase font-bold tracking-wider">
                {t.masterDossier.readiness}
              </span>
              <span className="text-lg font-mono font-bold text-emerald-700">
                {summary.readyDossiersCount} / {summary.totalDossiers}
              </span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-2xs">
              <span className="text-stone-500 block text-[10px] uppercase font-bold tracking-wider">
                {t.masterDossier.totalPages}
              </span>
              <span className="text-lg font-mono font-bold text-stone-900">
                {summary.totalPagesEstimate}
              </span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/80 shadow-2xs">
              <span className="text-stone-500 block text-[10px] uppercase font-bold tracking-wider">
                {t.masterDossier.bundleRef}
              </span>
              <span className="text-sm font-mono font-bold text-amber-700 truncate block mt-0.5">
                {summary.bundleRefCode}
              </span>
            </div>
          </div>

          {/* Dossiers List */}
          <ul className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            {dossiers.map((item) => {
              const text = describeDocument(item, language, t);
              return (
              <li
                key={item.id}
                className="bg-stone-50/70 hover:bg-stone-50 border border-stone-200/90 rounded-2xl p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-white border border-stone-200 shadow-2xs shrink-0 mt-0.5">
                    {getDossierIcon(item.category)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-bold text-stone-900">
                        {text.title}
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-200/80 text-stone-700 font-medium">
                        {fillTemplate(t.masterDossier.pageCount, { count: item.pagesEstimate })}
                      </span>
                      {item.isReady ? (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {t.masterDossier.available}
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                          {t.masterDossier.draft}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {text.subtitle}
                    </p>
                    <p className="text-[11px] font-semibold text-stone-700 mt-1">
                      {text.documentLanguage}
                    </p>
                    <div className="text-[10px] font-mono text-stone-500 mt-1 flex flex-wrap items-center gap-x-3">
                      <span>{t.masterDossier.reference}: {item.refPrefix}</span>
                      <span>{t.masterDossier.legalBasis}: {item.jurisdiction}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDossierId(item.id)}
                    className="bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 px-3 py-1.5 min-h-[44px] min-w-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-700" />
                    <span>{t.masterDossier.previewAction}</span>
                  </button>
                  {onOpenDossier && (
                    <button
                      type="button"
                      onClick={() => onOpenDossier(item.id)}
                      className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 min-h-[44px] min-w-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t.masterDossier.openAction}</span>
                    </button>
                  )}
                </div>
              </li>
              );
            })}
          </ul>

          {/* Footer */}
          <div className="border-t border-stone-200 pt-3 flex items-center justify-between text-xs text-stone-500">
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Layers className="w-3.5 h-3.5" />
              {t.masterDossier.modalSubtitle}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl font-semibold transition-colors cursor-pointer min-h-[44px] min-w-[44px]"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      </div>

      {previewItem && (
        <A4DocumentPreviewModal
          isOpen={!!previewDossierId}
          onClose={() => setPreviewDossierId(null)}
          dossierType={previewItem.id}
          data={previewDocument.data}
          title={previewText?.title}
          subtitle={previewText?.documentLanguage}
        >
          {previewDocument.content}
        </A4DocumentPreviewModal>
      )}
    </>
  );
}
