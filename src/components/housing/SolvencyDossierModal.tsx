"use client";

import React, { useState, useMemo } from "react";
import {
  SolvencyDossierInput,
  DEFAULT_PATRYK_SOLVENCY_PROFILE,
  DEFAULT_MARLENA_SOLVENCY_PROFILE,
  DEFAULT_WARSAW_YIELD_SOLVENCY,
  DEFAULT_SOLVENCY_CHECKLIST,
  buildSolvencyDossierPackage,
  deriveSolvencyInputFromProfile,
  DocumentChecklistItem,
} from "@/lib/calculators/solvency_dossier";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";
import { SeguroDeImpagoDossierPrintView } from "./SeguroDeImpagoDossierPrintView";
import {
  Eye,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  Edit2,
  Euro,
  FileText,
  Building,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  RotateCcw,
  CreditCard,
  Settings,
  ExternalLink,
} from "lucide-react";

const DOCUMENT_NAME_KEYS = {
  "doc-dni-passport": "docDniPassport",
  "doc-ceidg-b2b": "docCeidgB2b",
  "doc-invoices-banking": "docInvoicesBanking",
  "doc-b2b-contracts": "docB2bContracts",
  "doc-tax-declaration": "docTaxDeclaration",
  "doc-bank-reserves": "docBankReserves",
  "doc-warsaw-rental": "docWarsawRental",
  "doc-pet-passport": "docPetPassport",
} as const;

export interface SolvencyDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTargetRent?: number;
  initialNeighborhood?: string;
  initialPropertyTitle?: string;
  initialPropertyAddress?: string;
  profile?: RelocationProfileData;
  patrykNetIncome?: number;
  marlenaNetIncome?: number;
  warsawNetSurplusEur?: number;
  liquidReservesEur?: number;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function SolvencyDossierModal({
  isOpen,
  onClose,
  initialTargetRent = 1200,
  initialNeighborhood = "Valencia",
  initialPropertyTitle = "Piso en Valencia",
  initialPropertyAddress,
  profile,
  patrykNetIncome,
  marlenaNetIncome,
  warsawNetSurplusEur,
  liquidReservesEur,
  onNavigateTab,
  onOpenSettings,
}: SolvencyDossierModalProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"print" | "config" | "text">("print");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Derive initial baseline input from centralized profile
  const profileBaseline = useMemo(() => {
    return deriveSolvencyInputFromProfile(profile, {
      targetMonthlyRentEur: initialTargetRent,
      targetNeighborhood: initialNeighborhood,
      targetPropertyTitle: initialPropertyTitle,
      targetPropertyAddress: initialPropertyAddress,
    });
  }, [profile, initialTargetRent, initialNeighborhood, initialPropertyTitle, initialPropertyAddress]);

  const defaultPatrykNet = patrykNetIncome ?? profileBaseline.patryk.monthlyNetEur;
  const defaultMarlenaNet = marlenaNetIncome ?? profileBaseline.marlena.monthlyNetEur;
  const defaultWarsawNet = warsawNetSurplusEur ?? profileBaseline.warsawYield.netMonthlySurplusEur;
  const defaultReserves = liquidReservesEur ?? profileBaseline.liquidReservesEur;
  const defaultIncludeWarsaw = profileBaseline.includeWarsawYieldInSolvency;

  // Tunable state
  const [targetRent, setTargetRent] = useState<number>(initialTargetRent);
  const [targetNeighborhood, setTargetNeighborhood] = useState<string>(initialNeighborhood);
  const [targetPropertyTitle, setTargetPropertyTitle] = useState<string>(initialPropertyTitle);

  const [patrykNet, setPatrykNet] = useState<number>(defaultPatrykNet);
  const [marlenaNet, setMarlenaNet] = useState<number>(defaultMarlenaNet);
  const [includeWarsawYield, setIncludeWarsawYield] = useState<boolean>(defaultIncludeWarsaw);
  const [warsawNetEur, setWarsawNetEur] = useState<number>(defaultWarsawNet);
  const [liquidReserves, setLiquidReserves] = useState<number>(defaultReserves);
  const [checklist, setChecklist] = useState<DocumentChecklistItem[]>(DEFAULT_SOLVENCY_CHECKLIST);

  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [hasCopyFailed, setHasCopyFailed] = useState(false);

  // Sync state if profile defaults change
  React.useEffect(() => {
    if (isOpen) {
      setTargetRent(initialTargetRent);
      setTargetNeighborhood(initialNeighborhood);
      setTargetPropertyTitle(initialPropertyTitle);
      setPatrykNet(defaultPatrykNet);
      setMarlenaNet(defaultMarlenaNet);
      setWarsawNetEur(defaultWarsawNet);
      setLiquidReserves(defaultReserves);
      setIncludeWarsawYield(defaultIncludeWarsaw);
    }
  }, [isOpen, initialTargetRent, initialNeighborhood, initialPropertyTitle, defaultPatrykNet, defaultMarlenaNet, defaultWarsawNet, defaultReserves, defaultIncludeWarsaw]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isCustomOverride =
    Math.abs(patrykNet - defaultPatrykNet) > 0.01 ||
    Math.abs(marlenaNet - defaultMarlenaNet) > 0.01 ||
    Math.abs(warsawNetEur - defaultWarsawNet) > 0.01 ||
    Math.abs(liquidReserves - defaultReserves) > 0.01 ||
    includeWarsawYield !== defaultIncludeWarsaw;

  const handleResetToProfile = () => {
    setPatrykNet(defaultPatrykNet);
    setMarlenaNet(defaultMarlenaNet);
    setWarsawNetEur(defaultWarsawNet);
    setLiquidReserves(defaultReserves);
    setIncludeWarsawYield(defaultIncludeWarsaw);
  };

  const dossierInput: SolvencyDossierInput = {
    patryk: {
      ...profileBaseline.patryk,
      monthlyNetEur: patrykNet,
      annualNetEur: Math.round(patrykNet * 12 * 100) / 100,
    },
    marlena: {
      ...profileBaseline.marlena,
      monthlyNetEur: marlenaNet,
      annualNetEur: Math.round(marlenaNet * 12 * 100) / 100,
    },
    warsawYield: {
      ...profileBaseline.warsawYield,
      netMonthlySurplusEur: warsawNetEur,
    },
    includeWarsawYieldInSolvency: includeWarsawYield,
    targetMonthlyRentEur: targetRent,
    targetNeighborhood,
    targetPropertyTitle,
    targetPropertyAddress: initialPropertyAddress,
    liquidReservesEur: liquidReserves,
    checklist,
    generationDate: new Date().toISOString().split("T")[0],
  };

  const dossierPackage = buildSolvencyDossierPackage(dossierInput);

  const handlePrint = () => {
    window.print();
  };

  const handleToggleDoc = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isAttached: !item.isAttached } : item
      )
    );
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(dossierPackage.spanishExecutiveSummary).then(() => {
      setHasCopyFailed(false);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    }, () => setHasCopyFailed(true));
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(dossierPackage.markdownSolvencyReport).then(() => {
      setHasCopyFailed(false);
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 2500);
    }, () => setHasCopyFailed(true));
  };

  const documentName = (id: string, fallback: string) => {
    const key = DOCUMENT_NAME_KEYS[id as keyof typeof DOCUMENT_NAME_KEYS];
    return key ? t.housing[key] : fallback;
  };

  const handleNavigateRunway = () => {
    onClose();
    if (onNavigateTab) {
      onNavigateTab("runway");
    } else if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "runway");
      window.location.href = url.toString();
    }
  };

  const handleSettingsClick = () => {
    onClose();
    if (onOpenSettings) {
      onOpenSettings();
    }
  };

  return (
    <>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
      >
        <div role="dialog" aria-modal="true" aria-label={t.housing.dossierTitle} className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto print:max-h-none print:overflow-visible p-4 sm:p-7 shadow-2xl space-y-5 my-4 print:border-none print:shadow-none print:p-0 print:m-0">
          {/* Header Controls (Hidden in Print) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3 print:hidden">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-serif font-bold text-stone-900">
                    {t.housing.dossierTitle}
                  </h3>
                  {/* Single Financial Source of Truth Badge */}
                  {!isCustomOverride ? (
                    <span
                      data-testid="solvency-sync-badge"
                      className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      {t.housing.dossierSynced}
                    </span>
                  ) : (
                    <span
                      data-testid="solvency-custom-badge"
                      className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    >
                      <Edit2 className="w-3 h-3 text-amber-600" />
                      {t.housing.dossierCustom}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500">
                  {t.housing.dossierSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Tab switch */}
              <div role="group" aria-label={t.housing.dossierTitle} className="bg-stone-100 p-1 rounded-xl flex flex-wrap items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab("print")}
                  aria-pressed={activeTab === "print"}
                  className={`px-3 py-1.5 min-h-[44px] rounded-lg font-semibold transition-all cursor-pointer ${
                    activeTab === "print"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {t.housing.tabDocument}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("config")}
                  aria-pressed={activeTab === "config"}
                  className={`px-3 py-1.5 min-h-[44px] rounded-lg font-semibold transition-all cursor-pointer ${
                    activeTab === "config"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {t.housing.tabNumbers}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("text")}
                  aria-pressed={activeTab === "text"}
                  className={`px-3 py-1.5 min-h-[44px] rounded-lg font-semibold transition-all cursor-pointer ${
                    activeTab === "text"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {t.housing.tabCopy}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
              >
                <Eye className="w-4 h-4 text-amber-800" /> {t.housing.preview}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              >
                <Printer className="w-4 h-4" /> {t.housing.print}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Quick Deep-Links Ribbon (Visible across tabs) */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs print:hidden">
            <div className="flex items-center gap-2 text-stone-600 text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {t.housing.dossierSource}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleNavigateRunway}
                className="min-h-[44px] px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-xl font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <CreditCard className="w-3.5 h-3.5 text-amber-700" />
                <span>{t.nav.runway}</span>
              </button>
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={handleSettingsClick}
                  className="min-h-[44px] px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-xl font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Settings className="w-3.5 h-3.5 text-stone-600" />
                  <span>{t.housing.taxSettings}</span>
                </button>
              )}
            </div>
          </div>

          {/* Tab 1: Config & Tuner (Hidden in Print) */}
          {activeTab === "config" && (
            <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs print:hidden shadow-inner animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                <div className="font-serif font-bold text-stone-900 flex items-center gap-1.5 text-sm">
                  <Edit2 className="w-4 h-4 text-emerald-700" /> {t.housing.tabNumbers}
                </div>
                {isCustomOverride && (
                  <button
                    type="button"
                    onClick={handleResetToProfile}
                    className="min-h-[44px] px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.housing.resetNumbers}</span>
                  </button>
                )}
              </div>

              {/* Target Rent & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="dossier-rent" className="text-stone-700 block mb-1 font-semibold">{t.housing.rentRequested}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-stone-400 font-mono">€</span>
                    <input
                      id="dossier-rent"
                      type="number"
                      min={100}
                      step={25}
                      value={targetRent}
                      onChange={(e) => setTargetRent(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-white border border-stone-200 rounded-xl pl-7 pr-3 py-2 text-stone-900 shadow-2xs font-mono font-bold min-h-[44px]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="dossier-area" className="text-stone-700 block mb-1 font-semibold">{t.housing.dossierArea}</label>
                  <input
                    id="dossier-area"
                    type="text"
                    value={targetNeighborhood}
                    onChange={(e) => setTargetNeighborhood(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs min-h-[44px]"
                  />
                </div>
                <div>
                  <label htmlFor="dossier-savings" className="text-stone-700 block mb-1 font-semibold">{t.housing.savingsEu}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-stone-400 font-mono">€</span>
                    <input
                      id="dossier-savings"
                      type="number"
                      min={0}
                      step={500}
                      value={liquidReserves}
                      onChange={(e) => setLiquidReserves(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-white border border-stone-200 rounded-xl pl-7 pr-3 py-2 text-stone-900 shadow-2xs font-mono font-bold min-h-[44px]"
                    />
                  </div>
                </div>
              </div>

              {/* Incomes Tuner */}
              <div className="space-y-2 pt-2 border-t border-stone-200">
                <div className="flex justify-between items-center">
                  <div className="font-bold text-stone-800 text-xs">
                    {t.housing.incomeHeading}
                  </div>
                  <span className="text-[11px] text-stone-500">
                    {t.housing.incomeHelp}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                    <label htmlFor="dossier-patryk" className="text-stone-700 font-semibold block">{t.common.patryk}</label>
                    <input
                      id="dossier-patryk"
                      type="number"
                      min={0}
                      step={100}
                      value={patrykNet}
                      onChange={(e) => setPatrykNet(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-stone-900 min-h-[44px]"
                    />
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                    <label htmlFor="dossier-marlena" className="text-stone-700 font-semibold block">{t.common.marlena}</label>
                    <input
                      id="dossier-marlena"
                      type="number"
                      min={0}
                      step={50}
                      value={marlenaNet}
                      onChange={(e) => setMarlenaNet(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-stone-900 min-h-[44px]"
                    />
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                    <div className="flex justify-between items-center">
                      <label htmlFor="dossier-warsaw" className="text-stone-700 font-semibold block">{t.housing.warsawIncome}</label>
                      <input
                        type="checkbox"
                        checked={includeWarsawYield}
                        onChange={(e) => setIncludeWarsawYield(e.target.checked)}
                        className="rounded border-stone-300 text-emerald-600 cursor-pointer min-h-[44px] min-w-[44px]"
                        title={t.housing.includeWarsawToggle}
                        aria-label={t.housing.includeWarsawToggle}
                      />
                    </div>
                    <input
                      id="dossier-warsaw"
                      type="number"
                      min={0}
                      step={10}
                      disabled={!includeWarsawYield}
                      value={warsawNetEur}
                      onChange={(e) => setWarsawNetEur(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-stone-50 disabled:opacity-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-stone-900 min-h-[44px]"
                    />
                  </div>
                </div>
              </div>

              {/* Checklist Toggle switches */}
              <div className="space-y-2 pt-2 border-t border-stone-200">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-stone-800 text-xs">
                    {t.housing.checklistHeading.replace("{attached}", String(checklist.filter((c) => c.isAttached).length)).replace("{total}", String(checklist.length))}
                  </span>
                  <span className="text-[11px] text-stone-500">{t.housing.checklistHelp}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {checklist.map((doc) => (
                    <label
                      key={doc.id}
                      className="flex items-center justify-between p-2.5 bg-white border border-stone-200 rounded-xl cursor-pointer hover:bg-stone-50 transition-colors shadow-2xs min-h-[44px]"
                    >
                      <div className="flex items-center gap-2 pr-2">
                        <input
                          type="checkbox"
                          checked={doc.isAttached}
                          onChange={() => handleToggleDoc(doc.id)}
                          className="rounded border-stone-300 text-emerald-600 cursor-pointer min-h-[20px] min-w-[20px]"
                        />
                        <span className="text-xs">
                          <span className="text-stone-800 font-medium block">{documentName(doc.id, doc.titleEs)}</span>
                          <span lang="es" className="text-[10px] text-stone-500 block">{doc.titleEs}</span>
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-stone-500 uppercase">{doc.referenceCode}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Text / Copy View (Hidden in Print) */}
          {activeTab === "text" && (
            <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs print:hidden shadow-inner animate-in fade-in duration-150">
              <div className="flex justify-between items-center border-b border-stone-200 pb-2">
                <span className="font-serif font-bold text-stone-900 flex items-center gap-1.5 text-sm">
                  <FileText className="w-4 h-4 text-emerald-700" /> {t.housing.copyHeading}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-2xs min-h-[44px]"
                  >
                    {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSummary ? t.housing.copied : t.housing.copySummary}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-2xs min-h-[44px]"
                  >
                    {copiedMarkdown ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMarkdown ? t.housing.copied : t.housing.copyReport}
                  </button>
                </div>
              </div>

              {hasCopyFailed && <p role="alert" className="text-rose-700">{t.housing.copyFailed}</p>}
              <div className="space-y-2">
                <label htmlFor="dossier-summary" className="text-stone-700 font-semibold block">{t.housing.summaryLabel}</label>
                <textarea
                  id="dossier-summary"
                  lang="es"
                  rows={4}
                  readOnly
                  value={dossierPackage.spanishExecutiveSummary}
                  className="w-full bg-white border border-stone-200 rounded-xl p-3 text-stone-900 font-mono text-[11px] shadow-2xs"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="dossier-report" className="text-stone-700 font-semibold block">{t.housing.reportLabel}</label>
                <textarea
                  id="dossier-report"
                  lang="es"
                  rows={7}
                  readOnly
                  value={dossierPackage.markdownSolvencyReport}
                  className="w-full bg-white border border-stone-200 rounded-xl p-3 text-stone-900 font-mono text-[11px] shadow-2xs"
                />
              </div>
            </div>
          )}

          {/* Tab 3: High-Fidelity Printable Document Sheet */}
          <div className={`${activeTab !== "print" ? "hidden print:block" : "block"}`}>
            <SeguroDeImpagoDossierPrintView pkg={dossierPackage} />
          </div>
        </div>
      </div>

      {isPreviewOpen && (
        <A4DocumentPreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          dossierType="solvency_dossier"
          data={dossierPackage}
        >
          <SeguroDeImpagoDossierPrintView pkg={dossierPackage} />
        </A4DocumentPreviewModal>
      )}
    </>
  );
}