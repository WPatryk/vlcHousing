"use client";

import React, { useState } from "react";
import {
  SolvencyDossierInput,
  DEFAULT_PATRYK_SOLVENCY_PROFILE,
  DEFAULT_MARLENA_SOLVENCY_PROFILE,
  DEFAULT_WARSAW_YIELD_SOLVENCY,
  DEFAULT_SOLVENCY_CHECKLIST,
  buildSolvencyDossierPackage,
  DocumentChecklistItem,
} from "@/lib/calculators/solvency_dossier";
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
} from "lucide-react";

interface SolvencyDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTargetRent?: number;
  initialNeighborhood?: string;
  initialPropertyTitle?: string;
}

export function SolvencyDossierModal({
  isOpen,
  onClose,
  initialTargetRent = 1200,
  initialNeighborhood = "Valencia",
  initialPropertyTitle = "Piso en Valencia",
}: SolvencyDossierModalProps) {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<"print" | "config" | "text">("print");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Tunable state
  const [targetRent, setTargetRent] = useState<number>(initialTargetRent);
  const [targetNeighborhood, setTargetNeighborhood] = useState<string>(initialNeighborhood);
  const [targetPropertyTitle, setTargetPropertyTitle] = useState<string>(initialPropertyTitle);

  const [patrykNet, setPatrykNet] = useState<number>(DEFAULT_PATRYK_SOLVENCY_PROFILE.monthlyNetEur);
  const [marlenaNet, setMarlenaNet] = useState<number>(DEFAULT_MARLENA_SOLVENCY_PROFILE.monthlyNetEur);
  const [includeWarsawYield, setIncludeWarsawYield] = useState<boolean>(true);
  const [warsawNetEur, setWarsawNetEur] = useState<number>(DEFAULT_WARSAW_YIELD_SOLVENCY.netMonthlySurplusEur);
  const [liquidReserves, setLiquidReserves] = useState<number>(15000);
  const [checklist, setChecklist] = useState<DocumentChecklistItem[]>(DEFAULT_SOLVENCY_CHECKLIST);

  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const dossierInput: SolvencyDossierInput = {
    patryk: {
      ...DEFAULT_PATRYK_SOLVENCY_PROFILE,
      monthlyNetEur: patrykNet,
      annualNetEur: patrykNet * 12,
    },
    marlena: {
      ...DEFAULT_MARLENA_SOLVENCY_PROFILE,
      monthlyNetEur: marlenaNet,
      annualNetEur: marlenaNet * 12,
    },
    warsawYield: {
      ...DEFAULT_WARSAW_YIELD_SOLVENCY,
      netMonthlySurplusEur: warsawNetEur,
    },
    includeWarsawYieldInSolvency: includeWarsawYield,
    targetMonthlyRentEur: targetRent,
    targetNeighborhood,
    targetPropertyTitle,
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
    navigator.clipboard.writeText(dossierPackage.spanishExecutiveSummary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(dossierPackage.markdownSolvencyReport);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 2500);
  };

  return (
    <>
      <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-7 shadow-2xl space-y-5 my-4 print:border-none print:shadow-none print:p-0 print:m-0">
        {/* Header Controls (Hidden in Print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-900">
                Dossier de Solvencia • Seguro de Impago (ARAG / Caser)
              </h3>
              <p className="text-[11px] text-stone-500 font-mono">
                Documento acreditativo de ingresos, solvencia DTI y garantías de pago para inmobiliarias
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tab switch */}
            <div className="bg-stone-100 p-1 rounded-xl flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("print")}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all cursor-pointer ${
                  activeTab === "print"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                📄 Vista A4 / PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("config")}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all cursor-pointer ${
                  activeTab === "config"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                ⚙️ Ajustes y Rentas
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("text")}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all cursor-pointer ${
                  activeTab === "text"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                📋 Texto / Copiar
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
            >
              <Eye className="w-4 h-4 text-amber-800" /> Podgląd A4
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" /> Drukuj / PDF (Ctrl+P)
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tab 1: Config & Tuner (Hidden in Print) */}
        {activeTab === "config" && (
          <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs print:hidden shadow-inner animate-in fade-in duration-150">
            <div className="font-serif font-bold text-stone-900 flex items-center gap-1.5 text-sm border-b border-stone-200 pb-2">
              <Edit2 className="w-4 h-4 text-emerald-700" /> Parámetros Financieros y Documentación Acreditativa
            </div>

            {/* Target Rent & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-stone-700 block mb-1 font-semibold">Renta Mensual Solicitada (€/mes)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-stone-400 font-mono">€</span>
                  <input
                    type="number"
                    min={100}
                    step={25}
                    value={targetRent}
                    onChange={(e) => setTargetRent(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-white border border-stone-200 rounded-xl pl-7 pr-3 py-2 text-stone-900 shadow-2xs font-mono font-bold min-h-[40px]"
                  />
                </div>
              </div>
              <div>
                <label className="text-stone-700 block mb-1 font-semibold">Barrio / Distrito en Valencia</label>
                <input
                  type="text"
                  value={targetNeighborhood}
                  onChange={(e) => setTargetNeighborhood(e.target.value)}
                  className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs min-h-[40px]"
                />
              </div>
              <div>
                <label className="text-stone-700 block mb-1 font-semibold">Reservas Líquidas en Banco UE (€)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-stone-400 font-mono">€</span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={liquidReserves}
                    onChange={(e) => setLiquidReserves(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-white border border-stone-200 rounded-xl pl-7 pr-3 py-2 text-stone-900 shadow-2xs font-mono font-bold min-h-[40px]"
                  />
                </div>
              </div>
            </div>

            {/* Incomes Tuner */}
            <div className="space-y-2 pt-2 border-t border-stone-200">
              <div className="font-bold text-stone-800 text-xs">
                Ingresos Netos Mensuales Demostrables (€/mes)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                  <label className="text-stone-700 font-semibold block">Patryk (B2B Remote UE)</label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={patrykNet}
                    onChange={(e) => setPatrykNet(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-stone-900"
                  />
                </div>
                <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                  <label className="text-stone-700 font-semibold block">Marlena (Operations Remote)</label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={marlenaNet}
                    onChange={(e) => setMarlenaNet(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-stone-900"
                  />
                </div>
                <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                  <div className="flex justify-between items-center">
                    <label className="text-stone-700 font-semibold block">Renta Varsovia (Neto EUR)</label>
                    <input
                      type="checkbox"
                      checked={includeWarsawYield}
                      onChange={(e) => setIncludeWarsawYield(e.target.checked)}
                      className="rounded border-stone-300 text-emerald-600 cursor-pointer"
                      title="Incluir en el cálculo de solvencia"
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    disabled={!includeWarsawYield}
                    value={warsawNetEur}
                    onChange={(e) => setWarsawNetEur(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-stone-50 disabled:opacity-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-stone-900"
                  />
                </div>
              </div>
            </div>

            {/* Checklist Toggle switches */}
            <div className="space-y-2 pt-2 border-t border-stone-200">
              <div className="flex justify-between items-center">
                <span className="font-bold text-stone-800 text-xs">
                  Lista de Verificación Documental Anexada ({checklist.filter((c) => c.isAttached).length}/{checklist.length})
                </span>
                <span className="text-[11px] text-stone-500">Marcar documentos adjuntos</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {checklist.map((doc) => (
                  <label
                    key={doc.id}
                    className="flex items-center justify-between p-2.5 bg-white border border-stone-200 rounded-xl cursor-pointer hover:bg-stone-50 transition-colors shadow-2xs"
                  >
                    <div className="flex items-center gap-2 pr-2">
                      <input
                        type="checkbox"
                        checked={doc.isAttached}
                        onChange={() => handleToggleDoc(doc.id)}
                        className="rounded border-stone-300 text-emerald-600 cursor-pointer"
                      />
                      <span className="text-stone-800 font-medium truncate text-xs">{doc.titleEs}</span>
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
                <FileText className="w-4 h-4 text-emerald-700" /> Plantillas de Mensaje y Resumen para Inmobiliarias
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
                >
                  {copiedSummary ? <Check className="w-3.5 h-3.5 text-sage-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSummary ? "Copiado!" : "Copiar Resumen"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
                >
                  {copiedMarkdown ? <Check className="w-3.5 h-3.5 text-sage-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedMarkdown ? "Copiado!" : "Copiar Informe Markdown"}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-stone-700 font-semibold block">Resumen Ejecutivo (Idealista / WhatsApp / Email)</label>
              <textarea
                rows={4}
                readOnly
                value={dossierPackage.spanishExecutiveSummary}
                className="w-full bg-white border border-stone-200 rounded-xl p-3 text-stone-900 font-mono text-[11px] shadow-2xs"
              />
            </div>

            <div className="space-y-2">
              <label className="text-stone-700 font-semibold block">Informe Completo de Solvencia (Markdown)</label>
              <textarea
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
