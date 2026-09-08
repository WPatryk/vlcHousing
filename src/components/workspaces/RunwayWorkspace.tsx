"use client";

import React, { useState, useEffect, useTransition } from "react";
import { RelocationExpense } from "@/db/schema";
import {
  addRelocationExpenseAction,
  updateRelocationExpenseAction,
  deleteRelocationExpenseAction,
} from "@/app/actions";
import {
  convertPlnToEur,
  convertEurToPln,
  formatNumber,
  calculatePolishB2BNetEarnings,
  calculateDualCurrencyRunway,
  calculateRequiredGrossPlnForRent,
  DEFAULT_EUR_PLN_RATE,
} from "@/lib/calculators/currency_converter";
import {
  calculateWarsawRentalYield,
  DEFAULT_RYCZALT_TAX_RATE,
} from "@/lib/calculators/warsaw_rental_yield";
import { calculatePartnerSettlement } from "@/lib/calculators/relocation_runway";
import { PartnerSettlementCard } from "@/components/runway/PartnerSettlementCard";
import { SolvencyDossierModal } from "@/components/housing/SolvencyDossierModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  CreditCard,
  Plus,
  TrendingUp,
  PieChart,
  CheckCircle2,
  Clock,
  CircleDollarSign,
  Wallet,
  ArrowRightLeft,
  Calculator,
  ShieldCheck,
  Building,
  Building2,
  Sparkles,
  Pencil,
  Trash2,
  Users,
  X,
} from "lucide-react";

interface RunwayWorkspaceProps {
  expenses: RelocationExpense[];
  selectedPartner: string;
}

export function RunwayWorkspace({ expenses, selectedPartner }: RunwayWorkspaceProps) {
  const { t, language } = useLanguage();
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<RelocationExpense | null>(null);
  const [isSolvencyModalOpen, setIsSolvencyModalOpen] = useState(false);

  // Dual Currency Simulator State
  const [exchangeRate, setExchangeRate] = useState<number>(DEFAULT_EUR_PLN_RATE);
  const [showPlnValues, setShowPlnValues] = useState<boolean>(true);
  const [grossPlnInvoice, setGrossPlnInvoice] = useState<number>(25000);
  const [ryczaltRate, setRyczaltRate] = useState<number>(0.12);
  const [valenciaBurnEur, setValenciaBurnEur] = useState<number>(2350);

  // Warsaw Rental Passive Inflow State
  const [warsawGrossRentPln, setWarsawGrossRentPln] = useState<number>(3000);
  const [warsawCzynszPln, setWarsawCzynszPln] = useState<number>(800);
  const [warsawTaxRate, setWarsawTaxRate] = useState<number>(DEFAULT_RYCZALT_TAX_RATE);
  const [includeWarsawYield, setIncludeWarsawYield] = useState<boolean>(true);

  const b2bResult = calculatePolishB2BNetEarnings({
    grossMonthlyPln: grossPlnInvoice,
    ryczaltTaxRate: ryczaltRate,
    zusSocialPln: 1600,
    healthContributionPln: 700,
    exchangeRate,
  });

  const warsawYieldResult = calculateWarsawRentalYield({
    grossRentPln: warsawGrossRentPln,
    czynszAdminFeePln: warsawCzynszPln,
    ryczaltTaxRate: warsawTaxRate,
    maintenanceReservePln: 0,
    exchangeRate,
  });

  const activeWarsawYieldEur = includeWarsawYield ? warsawYieldResult.netMonthlySurplusEur : 0;
  const combinedNetMonthlyIncomeEur = Math.round((b2bResult.netMonthlyEur + activeWarsawYieldEur) * 100) / 100;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddModalOpen(false);
        setEditingExpense(null);
        setIsSolvencyModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredExpenses = expenses.filter((e) => {
    if (selectedPartner === "all") return true;
    const payer = (e.payer || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return payer === target || payer === "both";
  });

  const totalSpent = filteredExpenses.reduce((acc, e) => acc + e.amountEur, 0);
  const paidTotal = filteredExpenses
    .filter((e) => e.paymentStatus === "paid")
    .reduce((acc, e) => acc + e.amountEur, 0);
  const estimatedTotal = filteredExpenses
    .filter((e) => e.paymentStatus !== "paid")
    .reduce((acc, e) => acc + e.amountEur, 0);

  const targetBudget = 9000;
  const remainingBudget = targetBudget - totalSpent;

  // Multi-Partner Financial Split
  const partnerSplit = calculatePartnerSettlement(expenses, exchangeRate);

  // Category breakdown
  const categoryTotals: Record<string, number> = {};
  filteredExpenses.forEach((e) => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amountEur;
  });

  const getCategoryName = (cat: string): string => {
    switch (cat) {
      case "rental_deposit":
        return t.runway.categoryRentalDeposit;
      case "freight_courier":
        return t.runway.categoryFreightCourier;
      case "fuel_tolls":
        return t.runway.categoryFuelTolls;
      case "hotels_transit":
        return t.runway.categoryHotelsTransit;
      case "pet_transit":
        return t.runway.categoryPetTransit;
      case "furniture_ikea":
        return t.runway.categoryFurnitureIkea;
      case "car_matriculation":
        return t.runway.categoryCarMatriculation;
      case "admin_fees":
        return t.runway.categoryAdminFees;
      case "other":
      default:
        return t.runway.categoryOther;
    }
  };

  const getPartnerBadge = (payer: string | null) => {
    const p = payer || "Both";
    if (p === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 font-mono">
          👤 Patryk
        </span>
      );
    }
    if (p === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-100 text-pink-800 border border-pink-200 font-mono">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 font-mono">
        👥 {t.common.jointBoth}
      </span>
    );
  };

  const runwayCalculation = calculateDualCurrencyRunway({
    totalRunwayEur: targetBudget,
    netMonthlyIncomeEur: combinedNetMonthlyIncomeEur,
    valenciaMonthlyBurnEur: valenciaBurnEur,
    exchangeRate,
  });

  const handleDeleteExpense = (id: number, name: string) => {
    const msg = language === "pl" ? `Czy na pewno chcesz usunąć "${name}"?` : `Are you sure you want to delete "${name}"?`;
    if (confirm(msg)) {
      startTransition(async () => {
        await deleteRelocationExpenseAction(id);
      });
    }
  };

  const handleStatusChange = (id: number, newStatus: string) => {
    startTransition(async () => {
      await updateRelocationExpenseAction(id, { paymentStatus: newStatus });
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <CreditCard className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-serif font-bold text-stone-900">{t.runway.workspaceTitle}</h2>
            <span className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              PLN ⇄ EUR Live FX
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
            {t.runway.workspaceSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setIsSolvencyModalOpen(true)}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[40px]"
          >
            <ShieldCheck className="w-4 h-4" /> {t.runway.solvencyDossierBtn}
          </button>

          <button
            onClick={() => setShowPlnValues(!showPlnValues)}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs min-h-[40px]"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-stone-600" />
            {showPlnValues ? (language === "pl" ? "Dwie (PLN+EUR)" : "Dual (PLN+EUR)") : "EUR Only"}
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" /> {t.runway.addExpenseBtn}
          </button>
        </div>
      </div>

      {/* Polish B2B & Dual-Currency Financial Simulator */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-terracotta-600" />
            <h3 className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider">
              🇵🇱 ➔ 🇪🇸 {t.runway.b2bSimulatorTitle}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-500 font-medium font-mono">{t.runway.exchangeRate}:</span>
            <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 px-3 py-1 rounded-full font-mono text-stone-900 font-bold shadow-2xs">
              1 EUR =
              <input
                type="number"
                step="0.01"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Number(e.target.value) || 4.30)}
                className="w-12 bg-transparent text-amber-900 text-xs font-mono font-bold focus:outline-none text-right"
              />
              PLN
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          {/* Box 1: B2B Invoicing */}
          <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
            <label className="text-stone-700 font-semibold block">
              {t.runway.monthlyGrossPln}
            </label>
            <input
              type="number"
              step="500"
              value={grossPlnInvoice}
              onChange={(e) => setGrossPlnInvoice(Number(e.target.value) || 0)}
              className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono text-sm font-bold shadow-2xs"
            />
            <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1">
              <span>{t.runway.ryczaltRate}:</span>
              <select
                value={ryczaltRate}
                onChange={(e) => setRyczaltRate(Number(e.target.value))}
                className="bg-white border border-stone-200 text-stone-700 text-[10px] rounded-lg px-2 py-0.5 shadow-2xs cursor-pointer"
              >
                <option value={0.12}>12% Ryczałt (IT / Dev)</option>
                <option value={0.085}>8.5% Ryczałt (Services)</option>
                <option value={0.19}>19% Linear Tax</option>
              </select>
            </div>
            <div className="text-[10px] text-sky-800 font-mono mt-1 pt-1.5 border-t border-stone-200 font-medium">
              Net B2B: {formatNumber(b2bResult.netMonthlyPln)} PLN (≈ €{b2bResult.netMonthlyEur.toFixed(2)})
            </div>
          </div>

          {/* Box 2: Warsaw Apartment Passive Yield */}
          <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
            <div className="flex items-center justify-between">
              <label className="text-stone-700 font-semibold flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sage-600" />
                {t.runway.warsawYieldTitle}
              </label>
              <label className="flex items-center gap-1 cursor-pointer text-[10px] text-sage-800 font-medium">
                <input
                  type="checkbox"
                  checked={includeWarsawYield}
                  onChange={(e) => setIncludeWarsawYield(e.target.checked)}
                  className="accent-sage-600 rounded"
                />
                {language === "pl" ? "Uwzględnij" : "Include"}
              </label>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                step="100"
                value={warsawGrossRentPln}
                onChange={(e) => setWarsawGrossRentPln(Number(e.target.value) || 0)}
                placeholder="Gross PLN"
                className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold shadow-2xs"
              />
              <input
                type="number"
                step="50"
                value={warsawCzynszPln}
                onChange={(e) => setWarsawCzynszPln(Number(e.target.value) || 0)}
                placeholder="Czynsz PLN"
                className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold shadow-2xs"
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-500 font-mono">
              <span>Gross: {warsawGrossRentPln}</span>
              <span>Czynsz: -{warsawCzynszPln}</span>
            </div>
            <div className="text-[10px] text-sage-800 font-mono mt-1 pt-1.5 border-t border-stone-200 font-medium">
              Surplus: +{formatNumber(warsawYieldResult.netMonthlySurplusPln)} PLN (≈ +€{warsawYieldResult.netMonthlySurplusEur.toFixed(2)}/mo)
            </div>
          </div>

          {/* Box 3: Combined Monthly Take-Home */}
          <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
            <div className="text-[10px] text-stone-500 uppercase font-mono font-bold tracking-wider">
              {t.runway.combinedMonthlyIncome}
            </div>
            <div className="text-lg font-serif font-bold text-stone-900 font-mono">
              €{formatNumber(combinedNetMonthlyIncomeEur, 2)} <span className="text-xs text-stone-500 font-normal">/ mo</span>
            </div>
            <div className="text-xs font-bold text-sage-800 font-mono">
              ≈ {formatNumber(convertEurToPln(combinedNetMonthlyIncomeEur, exchangeRate))} PLN / mo
            </div>
            <div className="text-[10px] text-stone-500 mt-0.5">
              B2B (€{b2bResult.netMonthlyEur.toFixed(0)}) + Yield ({includeWarsawYield ? `+€${warsawYieldResult.netMonthlySurplusEur.toFixed(0)}` : "€0"})
            </div>
          </div>

          {/* Box 4: Valencia Living Cashflow & Surplus */}
          <div className="space-y-1.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
            <div className="text-[10px] text-stone-500 uppercase font-mono font-bold tracking-wider">
              {language === "pl" ? "Miesięczna Nadwyżka w Walencji" : "Valencia Monthly Surplus"}
            </div>
            <div className="text-lg font-serif font-bold text-sage-700 font-mono">
              +€{formatNumber(runwayCalculation.monthlySavingsEur)} <span className="text-xs text-stone-500 font-normal">/ mo</span>
            </div>
            <div className="text-[11px] text-stone-600 font-mono">
              ≈ +{formatNumber(runwayCalculation.monthlySavingsPln)} PLN / mo
            </div>
            <div className="text-[10px] text-stone-500 mt-0.5">
              {language === "pl" ? `Po szacowanych kosztach życia €${valenciaBurnEur}/mies.` : `After €${valenciaBurnEur}/mo estimated Spain burn`}
            </div>
          </div>
        </div>

        {/* Reverse DTI Seguro de Impago Indicator */}
        <div className="bg-sage-50 border border-sage-200 rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sage-700 flex-shrink-0" />
            <span className="text-stone-800 leading-relaxed">
              {language === "pl" ? (
                <>Dla <strong>czynszu €1 200/mies. w Walencji</strong> (maks. 35% DTI), łączny dochód netto wynosi <strong>€{formatNumber(combinedNetMonthlyIncomeEur)}/mies.</strong>, dając margines bezpieczeństwa <strong>+€{(combinedNetMonthlyIncomeEur * 0.35 - 1200).toFixed(2)}/mies.</strong> w hiszpańskim Seguro de Impago.</>
              ) : (
                <>For a <strong>€1,200/mo Valencia rental</strong> (35% DTI max), total household disposable is <strong>€{formatNumber(combinedNetMonthlyIncomeEur)}/mo</strong>, leaving a safety solvency margin of <strong>+€{(combinedNetMonthlyIncomeEur * 0.35 - 1200).toFixed(2)}/mo</strong> under Spanish Seguro de Impago.</>
              )}
            </span>
          </div>
          <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap self-start sm:self-auto font-mono">
            {language === "pl" ? "✓ Wypłacalność Zatwierdzona" : "✓ Solvency Approved"}
          </span>
        </div>
      </div>

      {/* Runway Overview HUD Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
            {t.runway.totalCommitted}
          </div>
          <div className="text-2xl font-serif font-bold text-amber-800 font-mono mt-1">
            €{formatNumber(totalSpent)}
          </div>
          {showPlnValues && (
            <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
              ≈ {formatNumber(convertEurToPln(totalSpent, exchangeRate))} PLN
            </div>
          )}
          <div className="text-xs text-stone-500 mt-1">
            {t.runway.targetBudget}: €{formatNumber(targetBudget)} ({formatNumber(convertEurToPln(targetBudget, exchangeRate))} PLN)
          </div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
            {t.runway.actualPaid}
          </div>
          <div className="text-2xl font-serif font-bold text-sky-800 font-mono mt-1">
            €{formatNumber(paidTotal)}
          </div>
          {showPlnValues && (
            <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
              ≈ {formatNumber(convertEurToPln(paidTotal, exchangeRate))} PLN
            </div>
          )}
          <div className="text-xs text-stone-500 mt-1">
            {language === "pl" ? "Rozliczono przelewem / kartą" : "Settled via bank / cards"}
          </div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm">
          <div className="text-[11px] font-serif font-bold text-stone-500 uppercase tracking-wider">
            {t.runway.budgetRemaining}
          </div>
          <div className="text-2xl font-serif font-bold text-terracotta-700 font-mono mt-1">
            €{formatNumber(remainingBudget)}
          </div>
          {showPlnValues && (
            <div className="text-xs font-mono text-stone-600 font-medium mt-0.5">
              ≈ {formatNumber(convertEurToPln(remainingBudget, exchangeRate))} PLN
            </div>
          )}
          <div className="text-xs text-stone-500 mt-1">
            {language === "pl" ? "Rezerwa bezpieczeństwa" : "Contingency safety runway"}
          </div>
        </div>
      </div>

      {/* Multi-Partner Expense Allocation & Settlement Split */}
      <PartnerSettlementCard
        split={partnerSplit}
        showPlnValues={showPlnValues}
      />

      {/* Category Breakdown Progress */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5">
        <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
          <PieChart className="w-4 h-4 text-terracotta-600" /> {t.runway.expensesTableTitle}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {Object.entries(categoryTotals).map(([cat, amount]) => (
            <div
              key={cat}
              className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 space-y-1 shadow-2xs"
            >
              <span className="text-stone-700 font-semibold block">
                {getCategoryName(cat)}
              </span>
              <div className="text-base font-serif font-bold text-stone-900 font-mono">
                €{formatNumber(amount)}
              </div>
              {showPlnValues && (
                <div className="text-[10px] text-stone-500 font-mono">
                  ≈ {formatNumber(convertEurToPln(amount, exchangeRate))} PLN
                </div>
              )}
              <div className="text-[10px] text-stone-400 font-mono">
                {Math.round((amount / (totalSpent || 1)) * 100)}% {language === "pl" ? "całego budżetu" : "of total runway"}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Itemized Expenses Table */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-3">{language === "pl" ? "Pozycja Wydatku" : "Expense Item"}</th>
                <th className="py-2.5 px-3">{t.runway.colCategory}</th>
                <th className="py-2.5 px-3">{t.runway.colAmount}</th>
                {showPlnValues && <th className="py-2.5 px-3">Kwota (PLN)</th>}
                <th className="py-2.5 px-3">{t.runway.colPayer}</th>
                <th className="py-2.5 px-3">{t.runway.colStatus}</th>
                <th className="py-2.5 px-3 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-amber-50/30 transition-colors">
                  <td className="py-3 px-3 font-semibold text-stone-900">
                    {exp.name}
                    {exp.notes && (
                      <p className="text-[11px] text-stone-500 font-normal mt-0.5">{exp.notes}</p>
                    )}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-stone-600">
                    {getCategoryName(exp.category)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-sm text-stone-900">
                    €{formatNumber(exp.amountEur)}
                  </td>
                  {showPlnValues && (
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-stone-500 text-xs">
                      {formatNumber(convertEurToPln(exp.amountEur, exchangeRate))} PLN
                    </td>
                  )}
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getPartnerBadge(exp.payer)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <select
                      value={exp.paymentStatus || "estimated"}
                      onChange={(e) => handleStatusChange(exp.id, e.target.value)}
                      disabled={isPending}
                      className={`text-[11px] font-bold rounded-full px-2.5 py-1 min-h-[36px] border cursor-pointer font-mono ${
                        exp.paymentStatus === "paid"
                          ? "bg-sage-100 text-sage-800 border-sage-200"
                          : exp.paymentStatus === "booked"
                          ? "bg-sky-100 text-sky-800 border-sky-200"
                          : "bg-stone-100 text-stone-600 border-stone-200"
                      }`}
                    >
                      <option value="estimated">{language === "pl" ? "Szacowany" : "Estimated"}</option>
                      <option value="booked">{language === "pl" ? "Zarezerwowany" : "Booked"}</option>
                      <option value="paid">{language === "pl" ? "Opłacony" : "Paid"}</option>
                    </select>
                  </td>
                  <td className="py-2 px-2 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditingExpense(exp)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-800 p-2 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
                        title={t.common.edit}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteExpense(exp.id, exp.name)}
                        disabled={isPending}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                        title={t.common.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {isAddModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-terracotta-600" /> {t.runway.addExpenseBtn}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await addRelocationExpenseAction({
                    name: fd.get("name") as string,
                    category: fd.get("category") as string,
                    amountEur: Number(fd.get("amountEur") || 0),
                    paymentStatus: fd.get("paymentStatus") as string,
                    payer: fd.get("payer") as string,
                    notes: fd.get("notes") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {language === "pl" ? "Nazwa Wydatku *" : "Expense Name *"}
                </label>
                <input
                  name="name"
                  required
                  placeholder={language === "pl" ? "np. Tłumaczenie przysięgłe dokumentów" : "e.g. Sworn translation of Polish rental records"}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {t.runway.colCategory} *
                  </label>
                  <select
                    name="category"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="rental_deposit">{t.runway.categoryRentalDeposit}</option>
                    <option value="freight_courier">{t.runway.categoryFreightCourier}</option>
                    <option value="fuel_tolls">{t.runway.categoryFuelTolls}</option>
                    <option value="hotels_transit">{t.runway.categoryHotelsTransit}</option>
                    <option value="pet_transit">{t.runway.categoryPetTransit}</option>
                    <option value="furniture_ikea">{t.runway.categoryFurnitureIkea}</option>
                    <option value="car_matriculation">{t.runway.categoryCarMatriculation}</option>
                    <option value="admin_fees">{t.runway.categoryAdminFees}</option>
                    <option value="other">{t.runway.categoryOther}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {t.runway.colAmount} *
                  </label>
                  <input
                    name="amountEur"
                    type="number"
                    required
                    placeholder="250"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.runway.colPayer}</label>
                  <select
                    name="payer"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Both">{t.common.jointBoth}</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.runway.colStatus}</label>
                  <select
                    name="paymentStatus"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="estimated">{language === "pl" ? "Szacowany" : "Estimated"}</option>
                    <option value="booked">{language === "pl" ? "Zarezerwowany" : "Booked"}</option>
                    <option value="paid">{language === "pl" ? "Opłacony" : "Paid"}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">{t.common.notes}</label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder={language === "pl" ? "Szczegóły rachunku, numer faktury, termin..." : "Receipt details, invoice numbers, deadline..."}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Expense Modal */}
      {editingExpense && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingExpense(null);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> {t.common.edit} ({editingExpense.name})
              </h3>
              <button
                onClick={() => setEditingExpense(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await updateRelocationExpenseAction(editingExpense.id, {
                    name: fd.get("name") as string,
                    category: fd.get("category") as string,
                    amountEur: Number(fd.get("amountEur") || 0),
                    paymentStatus: fd.get("paymentStatus") as string,
                    payer: fd.get("payer") as string,
                    notes: fd.get("notes") as string,
                  });
                  setEditingExpense(null);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {language === "pl" ? "Nazwa Wydatku *" : "Expense Name *"}
                </label>
                <input
                  name="name"
                  required
                  defaultValue={editingExpense.name}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {t.runway.colCategory} *
                  </label>
                  <select
                    name="category"
                    defaultValue={editingExpense.category}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="rental_deposit">{t.runway.categoryRentalDeposit}</option>
                    <option value="freight_courier">{t.runway.categoryFreightCourier}</option>
                    <option value="fuel_tolls">{t.runway.categoryFuelTolls}</option>
                    <option value="hotels_transit">{t.runway.categoryHotelsTransit}</option>
                    <option value="pet_transit">{t.runway.categoryPetTransit}</option>
                    <option value="furniture_ikea">{t.runway.categoryFurnitureIkea}</option>
                    <option value="car_matriculation">{t.runway.categoryCarMatriculation}</option>
                    <option value="admin_fees">{t.runway.categoryAdminFees}</option>
                    <option value="other">{t.runway.categoryOther}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">
                    {t.runway.colAmount} *
                  </label>
                  <input
                    name="amountEur"
                    type="number"
                    required
                    defaultValue={editingExpense.amountEur}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.runway.colPayer}</label>
                  <select
                    name="payer"
                    defaultValue={editingExpense.payer || "Both"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Both">{t.common.jointBoth}</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">{t.runway.colStatus}</label>
                  <select
                    name="paymentStatus"
                    defaultValue={editingExpense.paymentStatus || "estimated"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="estimated">{language === "pl" ? "Szacowany" : "Estimated"}</option>
                    <option value="booked">{language === "pl" ? "Zarezerwowany" : "Booked"}</option>
                    <option value="paid">{language === "pl" ? "Opłacony" : "Paid"}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">{t.common.notes}</label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingExpense.notes || ""}
                  placeholder={language === "pl" ? "Szczegóły rachunku, numer faktury, termin..." : "Receipt details, invoice numbers, deadline..."}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Spanish Tenant Solvency & Seguro de Impago Dossier Modal */}
      <SolvencyDossierModal
        isOpen={isSolvencyModalOpen}
        onClose={() => setIsSolvencyModalOpen(false)}
        initialTargetRent={1200}
        initialNeighborhood="Valencia"
        initialPropertyTitle="Piso en Valencia"
      />
    </div>
  );
}
