"use client";

import React, { useState, useEffect } from "react";
import {
  validateSpanishIban,
  formatIbanDisplay,
  getDefaultUtilityItems,
  calculateUtilityMigrationSummary,
  generateSepaMandate,
  localizeUtilityItem,
  UtilityItem,
  SepaSchemeType,
  SepaPaymentType,
} from "@/lib/calculators/sepa_migration";
import { SepaDirectDebitPrintView } from "@/components/landing/SepaDirectDebitPrintView";
import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMoney } from "@/lib/i18n/trip_format";
import {
  Eye,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  X,
  Building,
  Zap,
  Droplets,
  Wifi,
  Users,
  Home,
  Shield,
  Send,
  ExternalLink,
  ChevronRight,
  Landmark,
} from "lucide-react";

interface SepaMigrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  partner?: "Patryk" | "Marlena";
}

export function SepaMigrationModal({
  isOpen,
  onClose,
  partner = "Patryk",
}: SepaMigrationModalProps) {
  const { t, language } = useLanguage();
  const copy = t.sepaMigration;
  const [activeTab, setActiveTab] = useState<"iban" | "checklist" | "mandate">("iban");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // IBAN state
  const [ibanInput, setIbanInput] = useState("ES9121000418450200051332");
  const ibanValidation = validateSpanishIban(ibanInput, language);

  // Debtor Profile
  const [debtorName, setDebtorName] = useState(
    partner === "Patryk" ? "Patryk Wieczorek" : "Marlena Kowalska"
  );
  const [debtorDocNumber, setDebtorDocNumber] = useState(
    partner === "Patryk" ? "DL8392019" : "FP4928104"
  );
  const [debtorAddress, setDebtorAddress] = useState(
    "Gran Vía de les Germanies 15, pta 4, 46006 València, España"
  );

  // Utilities state
  const [utilities, setUtilities] = useState<UtilityItem[]>(getDefaultUtilityItems());
  const [selectedUtilityId, setSelectedUtilityId] = useState<string>("util-electric");
  const [schemeType, setSchemeType] = useState<SepaSchemeType>("CORE");
  const [paymentType, setPaymentType] = useState<SepaPaymentType>("RCUR");

  // Multi-channel dismissal (Escape key)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const summary = calculateUtilityMigrationSummary(utilities, ibanValidation);
  const shownUtilities = utilities.map((item) => localizeUtilityItem(item, language));
  const activeUtility = utilities.find((u) => u.id === selectedUtilityId) || utilities[0];

  const handleStatusChange = (id: string, newStatus: UtilityItem["migrationStatus"]) => {
    setUtilities((prev) =>
      prev.map((item) => (item.id === id ? { ...item, migrationStatus: newStatus } : item))
    );
  };

  const handleAmountChange = (id: string, newAmount: number) => {
    setUtilities((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, estimatedMonthlyEur: Math.max(0, newAmount) } : item
      )
    );
  };

  const handleSelectForMandate = (id: string) => {
    setSelectedUtilityId(id);
    setActiveTab("mandate");
  };

  const mandateRef = "VLC-SEPA-" + activeUtility.id.replace("util-", "").toUpperCase() + "-001";

  const mandateData = generateSepaMandate({
    mandateReference: mandateRef,
    schemeType,
    paymentType,
    creditorName: activeUtility.providerName,
    creditorId: activeUtility.creditorIdentifier,
    creditorAddress: activeUtility.creditorAddress || "València, España",
    debtorName,
    debtorDocNumber,
    debtorAddress,
    iban: ibanValidation.isValid ? ibanValidation.normalizedIban : "ES9121000418450200051332",
    bic: ibanValidation.bic,
    bankName: ibanValidation.bankName,
    signCity: "València",
    signDate: new Date().toISOString().split("T")[0],
  });

  const getCategoryIcon = (category: UtilityItem["category"]) => {
    switch (category) {
      case "electricity":
        return <Zap className="w-4 h-4 text-amber-600" />;
      case "water":
        return <Droplets className="w-4 h-4 text-sky-600" />;
      case "telecom":
        return <Wifi className="w-4 h-4 text-indigo-600" />;
      case "community":
        return <Users className="w-4 h-4 text-stone-600" />;
      case "rent":
        return <Home className="w-4 h-4 text-terracotta-700" />;
      case "insurance":
        return <Shield className="w-4 h-4 text-emerald-600" />;
      default:
        return <Building className="w-4 h-4 text-stone-600" />;
    }
  };

  return (
    <>
      <div
      role="dialog"
      aria-modal="true"
      aria-label={t.sepaMigration.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-stone-900">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-white border-b border-stone-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-900 shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900">
                {t.sepaMigration.modalTitle}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">{t.sepaMigration.modalSubtitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-stone-100/90 border-b border-stone-200 px-4 sm:px-6 pt-2 flex gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("iban")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-colors cursor-pointer min-h-[44px] flex items-center gap-1.5 ${
              activeTab === "iban"
                ? "bg-white text-terracotta-700 border-t-2 border-terracotta-600 shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>{t.sepaMigration.tabIban}</span>
            {ibanValidation.isValid && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline ml-1" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("checklist")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-colors cursor-pointer min-h-[44px] flex items-center gap-1.5 ${
              activeTab === "checklist"
                ? "bg-white text-terracotta-700 border-t-2 border-terracotta-600 shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{t.sepaMigration.tabChecklist}</span>
            <span className="bg-amber-100 text-amber-900 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
              {summary.migratedCount}/{summary.totalServices}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("mandate")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-colors cursor-pointer min-h-[44px] flex items-center gap-1.5 ${
              activeTab === "mandate"
                ? "bg-white text-terracotta-700 border-t-2 border-terracotta-600 shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.sepaMigration.tabMandate}</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* TAB 1: IBAN & Spanish Bank Setup */}
          {activeTab === "iban" && (
            <div className="space-y-6">
              {/* Top Overview HUD */}
              <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-2xs space-y-4">
                <div>
                  <label htmlFor="sepa-iban" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5 font-mono">
                    {t.sepaMigration.ibanLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="sepa-iban"
                      type="text"
                      value={ibanInput}
                      onChange={(e) => setIbanInput(e.target.value)}
                      placeholder={t.sepaMigration.ibanPlaceholder}
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-300 rounded-xl font-mono text-base font-bold text-stone-900 tracking-wider focus:outline-hidden focus:ring-2 focus:ring-amber-500 min-h-[44px]"
                    />
                  </div>
                </div>

                {/* Validation Feedback Status */}
                {ibanValidation.isValid ? (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-emerald-950 font-serif">
                        {t.sepaMigration.validIbanBadge}
                      </span>
                      <p className="text-[11px] text-emerald-800">
                        {formatIbanDisplay(ibanValidation.normalizedIban)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-rose-950 font-serif">
                        {t.sepaMigration.invalidIbanBadge}
                      </span>
                      <p className="text-[11px] text-rose-800">
                        {ibanValidation.errorMessage}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Bank Metadata Card */}
              {ibanValidation.isValid && (
                <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-2xs space-y-4">
                  <h4 className="text-xs font-serif font-bold uppercase tracking-wider text-stone-900">
                    {t.sepaMigration.detectedBank}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-[10px] uppercase font-mono text-stone-500 block">{copy.bankEntityLabel}</span>
                      <strong className="text-stone-950 text-sm">{ibanValidation.commercialBankName}</strong>
                      <span className="text-[10px] text-stone-500 block truncate">{ibanValidation.bankName}</span>
                    </div>

                    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-[10px] uppercase font-mono text-stone-500 block">{t.sepaMigration.bicLabel}</span>
                      <strong className="text-stone-950 font-mono text-sm">{ibanValidation.bic}</strong>
                      <span className="text-[10px] text-stone-500 block">{copy.swiftNote}</span>
                    </div>

                    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-[10px] uppercase font-mono text-stone-500 block">{copy.branchControlLabel}</span>
                      <strong className="text-stone-950 font-mono text-sm">
                        {ibanValidation.branchCode} • DC {ibanValidation.controlDigits}
                      </strong>
                      <span className="text-[10px] text-stone-500 block">
                        {fillTemplate(copy.accountEnding, { digits: ibanValidation.accountNumber?.slice(-4) ?? "" })}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Debtor Info Configuration */}
              <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-2xs space-y-3">
                <h4 className="text-xs font-serif font-bold uppercase tracking-wider text-stone-900">
                  {copy.debtorTitle}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold text-stone-600 mb-1">
                      {t.sepaMigration.debtorNameLabel}
                    </label>
                    <input
                      type="text"
                      value={debtorName}
                      onChange={(e) => setDebtorName(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold text-stone-600 mb-1">
                      {t.sepaMigration.debtorDocLabel}
                    </label>
                    <input
                      type="text"
                      value={debtorDocNumber}
                      onChange={(e) => setDebtorDocNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl font-mono text-stone-900 min-h-[44px]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-mono uppercase font-bold text-stone-600 mb-1">
                      {t.sepaMigration.debtorAddressLabel}
                    </label>
                    <input
                      type="text"
                      value={debtorAddress}
                      onChange={(e) => setDebtorAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 min-h-[44px]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Utility Migration Checklist */}
          {activeTab === "checklist" && (
            <div className="space-y-6">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
                  <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                    {t.sepaMigration.summaryProgress}
                  </span>
                  <div className="text-xl font-serif font-bold text-terracotta-700 mt-0.5">
                    {summary.progressPercentage}%
                  </div>
                  <span className="text-[10px] text-stone-400">
                    {fillTemplate(copy.migratedOfTotal, { migrated: summary.migratedCount, total: summary.totalServices })}
                  </span>
                </div>

                <div className="p-4 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
                  <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                    {t.sepaMigration.summaryTotalMonthly}
                  </span>
                  <div className="text-xl font-serif font-bold text-stone-900 mt-0.5">
                    {formatMoney(summary.totalMonthlyRecurringEur, language)}
                  </div>
                  <span className="text-[10px] text-stone-400">{copy.totalMonthlyNote}</span>
                </div>

                <div className="p-4 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
                  <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                    {t.sepaMigration.summaryMigrated}
                  </span>
                  <div className="text-xl font-serif font-bold text-emerald-800 mt-0.5">
                    {formatMoney(summary.migratedMonthlyEur, language)}
                  </div>
                  <span className="text-[10px] text-emerald-700 font-medium">{copy.migratedNote}</span>
                </div>

                <div className="p-4 bg-white border border-stone-200 rounded-2xl text-center shadow-2xs">
                  <span className="text-[10px] uppercase font-mono font-bold text-stone-500 block">
                    {t.sepaMigration.summaryPending}
                  </span>
                  <div className="text-xl font-serif font-bold text-amber-800 mt-0.5">
                    {formatMoney(summary.pendingMonthlyEur, language)}
                  </div>
                  <span className="text-[10px] text-amber-700 font-medium">{copy.pendingNote}</span>
                </div>
              </div>

              {/* Utility Items List */}
              <div className="space-y-3">
                {shownUtilities.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 bg-white border rounded-2xl shadow-2xs transition-all space-y-3 ${
                      item.migrationStatus === "migrated"
                        ? "border-emerald-300 bg-emerald-50/20"
                        : item.migrationStatus === "mandate_sent"
                        ? "border-amber-300 bg-amber-50/20"
                        : "border-stone-200"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center shrink-0 mt-0.5">
                          {getCategoryIcon(item.category)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-serif font-bold text-stone-900">
                              {item.serviceName}
                            </strong>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                              {fillTemplate(copy.creditorIdLabel, { id: `${item.creditorIdentifier.slice(0, 10)}...` })}
                            </span>
                          </div>
                          <p className="text-xs text-stone-600 mt-0.5">
                            {item.providerName} • {item.contractReference}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-mono text-stone-400 block">{copy.monthlyLabel}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-bold text-stone-700">€</span>
                            <input
                              type="number"
                              aria-label={fillTemplate(copy.monthlyAmountFor, { service: item.serviceName })}
                              value={item.estimatedMonthlyEur}
                              onChange={(e) => handleAmountChange(item.id, Number(e.target.value))}
                              className="min-h-[44px] w-20 px-1.5 py-0.5 text-xs font-bold text-stone-900 bg-stone-50 border border-stone-200 rounded text-right font-mono"
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => handleSelectForMandate(item.id)}
                          className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-stone-600" />
                          <span>{copy.mandateButton}</span>
                        </button>
                      </div>
                    </div>

                    {/* Status Action Buttons */}
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleStatusChange(item.id, "pending")}
                          className={`text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer min-h-[44px] ${
                            item.migrationStatus === "pending"
                              ? "bg-stone-900 text-white"
                              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                          }`}
                        >
                          {t.sepaMigration.statusPending}
                        </button>

                        <button
                          onClick={() => handleStatusChange(item.id, "mandate_sent")}
                          className={`text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer min-h-[44px] ${
                            item.migrationStatus === "mandate_sent"
                              ? "bg-amber-700 text-white"
                              : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                          }`}
                        >
                          {t.sepaMigration.statusSent}
                        </button>

                        <button
                          onClick={() => handleStatusChange(item.id, "migrated")}
                          className={`text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer min-h-[44px] ${
                            item.migrationStatus === "migrated"
                              ? "bg-emerald-700 text-white"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                          }`}
                        >
                          {t.sepaMigration.statusMigrated}
                        </button>
                      </div>

                      <span className="text-[10px] text-stone-500 italic">{item.notes}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SEPA Direct Debit Mandate & A4 Print View */}
          {activeTab === "mandate" && (
            <div className="space-y-6">
              {/* Controls bar */}
              <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <div>
                    <label htmlFor="sepa-creditor" className="block text-[10px] font-mono uppercase font-bold text-stone-500 mb-1">
                      {copy.creditorLabel}
                    </label>
                    <select
                      id="sepa-creditor"
                      value={selectedUtilityId}
                      onChange={(e) => setSelectedUtilityId(e.target.value)}
                      className="px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold text-stone-900 min-h-[44px]"
                    >
                      {shownUtilities.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.serviceName} ({u.providerName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold text-stone-500 mb-1">
                      {t.sepaMigration.schemeTypeLabel}
                    </label>
                    <select
                      value={schemeType}
                      onChange={(e) => setSchemeType(e.target.value as SepaSchemeType)}
                      className="px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold text-stone-900 min-h-[44px]"
                    >
                      <option value="CORE">{t.sepaMigration.schemeCore}</option>
                      <option value="B2B">{t.sepaMigration.schemeB2b}</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    className="min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer shrink-0"
                  >
                    <Eye className="w-4 h-4 text-amber-800" />
                    <span>{t.masterDossier.previewAction}</span>
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="min-h-[44px] bg-terracotta-700 hover:bg-terracotta-800 text-white text-xs font-semibold px-5 py-2.5 rounded-full flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
                  >
                    <Printer className="w-4 h-4 text-amber-300" />
                    <span>{t.sepaMigration.printMandate}</span>
                  </button>
                </div>
              </div>

              {/* Printable Mandate Preview */}
              <div className="border border-stone-300 rounded-2xl overflow-hidden shadow-sm">
                <SepaDirectDebitPrintView mandate={mandateData} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>

    {isPreviewOpen && (
      <A4DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        dossierType="sepa_mandate"
        data={mandateData}
      >
        <SepaDirectDebitPrintView mandate={mandateData} />
      </A4DocumentPreviewModal>
    )}
      </>
  );
}
