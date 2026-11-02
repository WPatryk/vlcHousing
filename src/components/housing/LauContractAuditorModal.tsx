"use client";

import React, { useState } from "react";
import {
  evaluateLauContractCompliance,
  getDefaultLauContractAuditInput,
  LauContractClauseInput,
} from "@/lib/calculators/lau_contract_compliance";
import { LauContractAuditPrintView } from "./LauContractAuditPrintView";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  Scale,
  Printer,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  FileText,
  X,
  ShieldCheck,
  Building,
  Info,
} from "lucide-react";

const CLAUSE_TITLE_KEYS = {
  agency_fees: "clauseAgencyFees",
  deposit_caps: "clauseDepositCaps",
  lease_duration: "clauseLeaseDuration",
  rent_indexation: "clauseRentIndexation",
  early_termination: "clauseEarlyTermination",
  repairs_habitability: "clauseRepairsHabitability",
  community_ibi: "clauseCommunityIbi",
} as const;

interface LauContractAuditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRent?: number;
  propertyTitle?: string;
}

export function LauContractAuditorModal({
  isOpen,
  onClose,
  initialRent = 1200,
  propertyTitle = "Piso en Ruzafa / Valencia",
}: LauContractAuditorModalProps) {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<"audit" | "clauses" | "print">("audit");
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null);

  // Form input state
  const [input, setInput] = useState<LauContractClauseInput>({
    ...getDefaultLauContractAuditInput(),
    monthlyRentEur: initialRent,
  });

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const auditResult = evaluateLauContractCompliance(input);
  const isPl = language === "pl";
  const clauseTitle = (clauseId: string) => t.lauAudit[CLAUSE_TITLE_KEYS[clauseId as keyof typeof CLAUSE_TITLE_KEYS]] ?? clauseId;
  const summary = t.lauAudit.summaryProblems.replace("{critical}", String(auditResult.criticalIssuesCount)).replace("{warnings}", String(auditResult.warningIssuesCount));

  const handleCopyText = (clauseId: string, text: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopyFailedId(null);
        setCopiedIndex(clauseId);
        setTimeout(() => setCopiedIndex(null), 2000);
      },
      () => setCopyFailedId(clauseId)
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div role="dialog" aria-modal="true" aria-label={t.lauAudit.modalTitle} className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-stone-900">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-white border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-900 shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
                  {t.lauAudit.modalTitle}
                </h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ${
                  auditResult.isFullyCompliant
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : "bg-amber-100 text-amber-800 border border-amber-200"
                }`}>
                  {t.lauAudit.score.replace("{score}", String(auditResult.overallScore))}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">{propertyTitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* Tabs */}
            <div role="group" aria-label={t.lauAudit.modalTitle} className="flex flex-wrap bg-stone-100 p-1 rounded-2xl border border-stone-200 text-xs">
              <button
                onClick={() => setActiveTab("audit")}
                aria-pressed={activeTab === "audit"}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                  activeTab === "audit" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {t.lauAudit.tabDetails}
              </button>
              <button
                onClick={() => setActiveTab("clauses")}
                aria-pressed={activeTab === "clauses"}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                  activeTab === "clauses" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {t.lauAudit.tabReplies}
              </button>
              <button
                onClick={() => setActiveTab("print")}
                aria-pressed={activeTab === "print"}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                  activeTab === "print" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {t.lauAudit.tabSheet}
              </button>
            </div>

            <button
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors"
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === "audit" && (
            <div className="space-y-6">
              {/* Score Banner */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                auditResult.isFullyCompliant
                  ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                  : "bg-amber-50 border-amber-200 text-amber-950"
              }`}>
                <div className="flex items-center gap-3">
                  {auditResult.isFullyCompliant ? (
                    <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <h4 className="text-sm font-serif font-bold">
                      {auditResult.isFullyCompliant ? t.lauAudit.fullyCompliant : t.lauAudit.actionRequired}
                    </h4>
                    <p className="text-xs text-stone-600 mt-0.5">{summary}</p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-2xl font-serif font-bold font-mono">{auditResult.overallScore}%</div>
                  <span className="text-[10px] uppercase font-mono tracking-wider font-bold">{t.lauAudit.safetyScore}</span>
                </div>
              </div>

              {/* Form Inputs Grid */}
              <div className="bg-white border border-stone-200 rounded-3xl p-5 space-y-4">
                <h4 className="text-xs font-serif font-bold uppercase tracking-wider text-stone-900">
                  {t.lauAudit.formTitle}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label htmlFor="lau-rent" className="block font-semibold text-stone-700 mb-1">{t.lauAudit.monthlyRent}</label>
                    <input
                      id="lau-rent"
                      type="number"
                      value={input.monthlyRentEur}
                      onChange={(e) => setInput({ ...input, monthlyRentEur: Number(e.target.value) || 0 })}
                      className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono shadow-2xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="lau-fee" className="block font-semibold text-stone-700 mb-1">{t.lauAudit.agencyFee}</label>
                    <input
                      id="lau-fee"
                      type="number"
                      value={input.agencyFeeChargedToTenantEur}
                      onChange={(e) => setInput({ ...input, agencyFeeChargedToTenantEur: Number(e.target.value) || 0 })}
                      className={`min-h-[44px] w-full border rounded-xl px-3 py-2 font-mono shadow-2xs ${
                        input.agencyFeeChargedToTenantEur > 0
                          ? "bg-rose-50 border-rose-300 text-rose-900"
                          : "bg-stone-50 border-stone-200 text-stone-900"
                      }`}
                    />
                    {input.agencyFeeChargedToTenantEur > 0 && (
                      <span className="text-[10px] text-rose-600 font-semibold block mt-1">
                        {t.lauAudit.agencyFeeRule}
                      </span>
                    )}
                  </div>

                  <div>
                    <label htmlFor="lau-landlord" className="block font-semibold text-stone-700 mb-1">{t.lauAudit.landlordType}</label>
                    <select
                      id="lau-landlord"
                      value={input.landlordType}
                      onChange={(e) => setInput({ ...input, landlordType: e.target.value as any })}
                      className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs"
                    >
                      <option value="natural_person">{t.lauAudit.naturalPerson}</option>
                      <option value="legal_entity">{t.lauAudit.legalEntity}</option>
                    </select>
                    <p className="mt-1 text-[11px] text-stone-500">{t.lauAudit.landlordHelp}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label htmlFor="lau-deposit" className="block font-semibold text-stone-700 mb-1">{t.lauAudit.depositMonths}</label>
                    <input
                      id="lau-deposit"
                      type="number"
                      value={input.fianzaMonths}
                      onChange={(e) => setInput({ ...input, fianzaMonths: Number(e.target.value) || 1 })}
                      className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono shadow-2xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="lau-guarantee" className="block font-semibold text-stone-700 mb-1">{t.lauAudit.extraGuarantee}</label>
                    <input
                      id="lau-guarantee"
                      type="number"
                      value={input.garantiaAdicionalMonths}
                      onChange={(e) => setInput({ ...input, garantiaAdicionalMonths: Number(e.target.value) || 0 })}
                      className={`min-h-[44px] w-full border rounded-xl px-3 py-2 font-mono shadow-2xs ${
                        input.garantiaAdicionalMonths > 2
                          ? "bg-rose-50 border-rose-300 text-rose-900"
                          : "bg-stone-50 border-stone-200 text-stone-900"
                      }`}
                    />
                    {input.garantiaAdicionalMonths > 2 && (
                      <span className="text-[10px] text-rose-600 font-semibold block mt-1">
                        {t.lauAudit.guaranteeRule}
                      </span>
                    )}
                  </div>

                  <div>
                    <label htmlFor="lau-update" className="block font-semibold text-stone-700 mb-1">{t.lauAudit.annualUpdate}</label>
                    <select
                      id="lau-update"
                      value={input.annualRentUpdateMethod}
                      onChange={(e) => setInput({ ...input, annualRentUpdateMethod: e.target.value as any })}
                      className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs"
                    >
                      <option value="irav_statutory_cap">{t.lauAudit.iravCap}</option>
                      <option value="ipc_uncapped">{t.lauAudit.ipcUncapped}</option>
                      <option value="none">{t.lauAudit.noIncrease}</option>
                    </select>
                  </div>
                </div>

                {/* Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <label className="min-h-[44px] flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <span className="text-xs text-stone-800 font-medium">
                      {t.lauAudit.tenantRepairs}
                    </span>
                    <input
                      type="checkbox"
                      checked={input.tenantRepairsAllMaintenance}
                      onChange={(e) => setInput({ ...input, tenantRepairsAllMaintenance: e.target.checked })}
                      className="w-4 h-4 text-amber-800 rounded border-stone-300"
                    />
                  </label>

                  <label className="min-h-[44px] flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-200 cursor-pointer">
                    <span className="text-xs text-stone-800 font-medium">
                      {t.lauAudit.communityIbi}
                    </span>
                    <input
                      type="checkbox"
                      checked={input.communityIbiPassThroughSpecified}
                      onChange={(e) => setInput({ ...input, communityIbiPassThroughSpecified: e.target.checked })}
                      className="w-4 h-4 text-amber-800 rounded border-stone-300"
                    />
                  </label>
                </div>
              </div>

              {/* Evaluated Clauses List */}
              <div className="space-y-3">
                <h4 className="text-xs font-serif font-bold uppercase tracking-wider text-stone-900">
                  {t.lauAudit.clausesHeading}
                </h4>

                <div className="space-y-2.5">
                  {auditResult.clauses.map((c) => (
                    <div
                      key={c.clauseId}
                      className={`p-4 rounded-2xl border text-xs ${
                        c.isCompliant
                          ? "bg-white border-stone-200"
                          : c.severity === "critical"
                          ? "bg-rose-50/70 border-rose-200 text-rose-950"
                          : "bg-amber-50/70 border-amber-200 text-amber-950"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold">
                          {c.isCompliant ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <span>{clauseTitle(c.clauseId)}</span>
                        </div>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200 font-bold">
                          {c.legalArticle}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{isPl ? c.explanationPl : c.explanationEn}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "clauses" && (
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-xs text-amber-950">
                <Info className="w-5 h-5 text-amber-700 shrink-0" />
                <span>
                  {t.lauAudit.repliesHelp}
                </span>
              </div>

              <div className="space-y-3">
                {auditResult.clauses.map((c) => (
                  <div key={c.clauseId} className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <strong className="text-xs text-stone-900 font-serif">{clauseTitle(c.clauseId)}</strong>
                        <span className="text-[10px] font-mono text-stone-500">({c.legalArticle})</span>
                      </div>
                      <button
                        onClick={() => handleCopyText(c.clauseId, c.renegotiationTextEs)}
                        className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedIndex === c.clauseId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedIndex === c.clauseId ? t.lauAudit.copied : t.lauAudit.copyCounterText}
                      </button>
                    </div>

                    <p hidden={copyFailedId !== c.clauseId} role="alert" className="text-rose-700 text-xs">{t.housing.copyFailed}</p>
                    <div lang="es" className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800 font-serif italic">
                      "{c.renegotiationTextEs}"
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "print" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white p-3.5 rounded-2xl border border-stone-200">
                <span className="text-xs text-stone-600">
                  {t.lauAudit.sheetHelp}
                </span>
                <button
                  onClick={() => window.print()}
                  className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> {t.lauAudit.printDossier}
                </button>
              </div>

              <div className="border border-stone-300 rounded-xl overflow-hidden shadow-sm">
                <LauContractAuditPrintView auditResult={auditResult} input={input} propertyAddress={propertyTitle} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
