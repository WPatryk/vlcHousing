"use client";

import React, { useState, useMemo } from "react";
import {
  simulateSpanishTaxScenarios,
  SpanishTaxSimulatorInput,
} from "@/lib/calculators/spanish_tax_simulator";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { convertPlnToEur } from "@/lib/calculators/currency_converter";
import { formatMoney } from "@/lib/i18n/trip_format";
import { SpanishTaxDossierPrintView } from "./SpanishTaxDossierPrintView";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  BadgePercent,
  Landmark,
  ShieldCheck,
  Building,
  Euro,
  Scale,
  Printer,
  X,
  CheckCircle2,
  TrendingDown,
  Info,
  Layers,
  Sparkles,
  CreditCard,
  Settings,
  ArrowUpRight,
} from "lucide-react";

export interface SpanishTaxSimulatorCardProps {
  initialGrossMonthly?: number;
  profile?: RelocationProfileData;
  polishRyczaltRatePercent?: number;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function SpanishTaxSimulatorCard({
  initialGrossMonthly,
  profile,
  polishRyczaltRatePercent,
  onNavigateTab,
  onOpenSettings,
}: SpanishTaxSimulatorCardProps) {
  const { t, language } = useLanguage();
  const euros = (amount: number) => formatMoney(amount || 0, language, { fractionDigits: 0 });
  const percent = (value: number) => `${value.toLocaleString(language === "pl" ? "pl-PL" : "en-GB")}%`;

  // Derive default gross revenue and tax rate from unified relocation profile
  const defaultGross = useMemo(() => {
    if (initialGrossMonthly !== undefined) return initialGrossMonthly;
    if (profile) {
      const rate = profile.exchangeRateEurPln > 0 ? profile.exchangeRateEurPln : 4.30;
      if (profile.patrykIncomeCurrency === "EUR" && profile.patrykGrossIncome) {
        return Math.round(profile.patrykGrossIncome);
      }
      const plnGross = profile.patrykGrossIncome || profile.patrykMonthlyIncomePln || 25000;
      return Math.round(convertPlnToEur(plnGross, rate));
    }
    return 3500;
  }, [initialGrossMonthly, profile]);

  const defaultRyczaltRate = useMemo(() => {
    if (polishRyczaltRatePercent !== undefined) return polishRyczaltRatePercent;
    if (profile?.patrykRyczaltRate) return Math.round(profile.patrykRyczaltRate * 1000) / 10;
    return 12.0;
  }, [polishRyczaltRatePercent, profile]);

  const [grossMonthly, setGrossMonthly] = useState<number>(defaultGross);
  const [isTarifaPlana, setIsTarifaPlana] = useState<boolean>(true);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // Sync if defaultGross updates from profile
  React.useEffect(() => {
    if (initialGrossMonthly === undefined && profile) {
      setGrossMonthly(defaultGross);
    }
  }, [defaultGross, initialGrossMonthly, profile]);

  const simulationInput: SpanishTaxSimulatorInput = {
    monthlyGrossRevenueEur: grossMonthly,
    polishRyczaltRatePercent: defaultRyczaltRate,
    autonomoExpenseRatioPercent: 10,
    autonomoIsTarifaPlana: isTarifaPlana,
  };

  const simulation = simulateSpanishTaxScenarios(simulationInput);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPrintModalOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleNavigateRunway = () => {
    if (onNavigateTab) {
      onNavigateTab("runway");
    } else if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "runway");
      window.location.href = url.toString();
    }
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
      {/* Top Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
            <BadgePercent className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-serif font-bold text-stone-900">
                {t.spanishTax.cardTitle}
              </h3>
              <span
                data-testid="tax-simulator-sync-badge"
                className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold px-2 py-0.5 rounded-full"
              >
                <Sparkles className="w-3 h-3 text-emerald-600" />
                {t.spanishTax.synced.replace("{rate}", percent(defaultRyczaltRate))}
              </span>
            </div>
            <p className="text-xs text-stone-500">{t.spanishTax.cardSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            type="button"
            onClick={handleNavigateRunway}
            className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold px-3.5 py-2 rounded-full flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-700" />
            <span>{t.nav.runway}</span>
            <ArrowUpRight className="w-3 h-3 opacity-60" />
          </button>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold px-3.5 py-2 rounded-full flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            >
              <Settings className="w-3.5 h-3.5 text-stone-600" />
              <span>{t.housing.taxSettings}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            className="min-h-[44px] bg-stone-900 hover:bg-black text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" /> {t.spanishTax.exportDossier}
          </button>
        </div>
      </div>

      {/* Inputs Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50 p-4 rounded-2xl border border-stone-200 text-xs">
        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="spanish-tax-revenue" className="block font-semibold text-stone-700">
              {t.spanishTax.monthlyRevenue}
            </label>
            <span className="text-[11px] text-stone-500 font-mono">
              {t.spanishTax.revenueOwner}
            </span>
          </div>
          <input
            id="spanish-tax-revenue"
            type="number"
            step="100"
            value={grossMonthly}
            onChange={(e) => setGrossMonthly(Number(e.target.value) || 0)}
            className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono shadow-2xs min-h-[44px]"
          />
        </div>

        <div className="flex items-end">
          <label className="min-h-[44px] w-full flex items-center justify-between p-2.5 rounded-xl bg-white border border-stone-200 cursor-pointer">
            <span className="font-semibold text-stone-800">
              {t.spanishTax.tarifaPlanaToggle}
            </span>
            <input
              type="checkbox"
              checked={isTarifaPlana}
              onChange={(e) => setIsTarifaPlana(e.target.checked)}
              className="w-4 h-4 text-amber-800 rounded border-stone-300 cursor-pointer min-h-[20px] min-w-[20px]"
            />
          </label>
        </div>
      </div>

      {/* 3 Comparative Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Polish Ryczałt */}
        <div className="p-4 bg-stone-50/70 border border-stone-200 rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-serif font-bold text-stone-900">
              🇵🇱 {language === "pl" ? simulation.polishRyczalt.titlePl : simulation.polishRyczalt.titleEn}
            </span>
            <span className="text-[10px] font-mono bg-stone-200 px-2 py-0.5 rounded-full font-bold">
              {percent(simulation.polishRyczalt.effectiveTaxRatePercent)}
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-stone-700">
            <div className="flex justify-between">
              <span>{t.spanishTax.zusNfz}:</span>
              <span className="font-mono text-rose-700">{euros(-simulation.polishRyczalt.monthlySocialSecurityEur)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t.spanishTax.taxAmount}:</span>
              <span className="font-mono text-rose-700">{euros(-simulation.polishRyczalt.monthlyIncomeTaxEur)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-stone-200 font-bold text-sm text-stone-950">
              <span>{t.spanishTax.netTakeHome}:</span>
              <span className="font-mono text-emerald-800">{euros(simulation.polishRyczalt.monthlyNetTakeHomeEur)}</span>
            </div>
          </div>
        </div>

        {/* Spanish Autónomo */}
        <div className="p-4 bg-amber-50/50 border border-amber-300 rounded-2xl space-y-3 relative shadow-xs">
          <div className="flex justify-between items-center">
            <span className="text-xs font-serif font-bold text-amber-950">
              🇪🇸 {language === "pl" ? simulation.spanishAutonomo.titlePl : simulation.spanishAutonomo.titleEn}
            </span>
            <span className="text-[10px] font-mono bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">
              {percent(simulation.spanishAutonomo.effectiveTaxRatePercent)}
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-stone-700">
            <div className="flex justify-between">
              <span>{t.spanishTax.cuotaReta}:</span>
              <span className="font-mono text-rose-700">{euros(-simulation.spanishAutonomo.monthlySocialSecurityEur)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t.spanishTax.irpf}:</span>
              <span className="font-mono text-rose-700">{euros(-simulation.spanishAutonomo.monthlyIncomeTaxEur)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-amber-200 font-bold text-sm text-stone-950">
              <span>{t.spanishTax.netTakeHome}:</span>
              <span className="font-mono text-emerald-800">{euros(simulation.spanishAutonomo.monthlyNetTakeHomeEur)}</span>
            </div>
          </div>
        </div>

        {/* Beckham Law */}
        <div className="p-4 bg-stone-50/70 border border-stone-200 rounded-2xl space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-serif font-bold text-stone-900">
              🇪🇸 {language === "pl" ? simulation.beckhamLaw.titlePl : simulation.beckhamLaw.titleEn}
            </span>
            <span className="text-[10px] font-mono bg-stone-200 px-2 py-0.5 rounded-full font-bold">
              {percent(simulation.beckhamLaw.effectiveTaxRatePercent)}
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-stone-700">
            <div className="flex justify-between">
              <span>{t.spanishTax.seguridadSocial}:</span>
              <span className="font-mono text-rose-700">{euros(-simulation.beckhamLaw.monthlySocialSecurityEur)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t.spanishTax.flatTax}:</span>
              <span className="font-mono text-rose-700">{euros(-simulation.beckhamLaw.monthlyIncomeTaxEur)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-stone-200 font-bold text-sm text-stone-950">
              <span>{t.spanishTax.netTakeHome}:</span>
              <span className="font-mono text-emerald-800">{euros(simulation.beckhamLaw.monthlyNetTakeHomeEur)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 183 Days Note */}
      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-start gap-2.5 text-xs text-amber-950">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {language === "pl" ? simulation.taxResidency183DaysAlertPl : simulation.taxResidency183DaysAlertEn}
        </p>
      </div>

      {/* Printable Modal */}
      {isPrintModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPrintModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-white border-b border-stone-200 flex justify-between items-center">
              <span className="font-serif font-bold text-sm text-stone-900">
                {t.spanishTax.printTitle}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> {t.spanishTax.print}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors"
                  aria-label={t.common.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <SpanishTaxDossierPrintView simulation={simulation} input={simulationInput} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}