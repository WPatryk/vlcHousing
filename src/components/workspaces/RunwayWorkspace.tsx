"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RelocationExpense } from "@/db/schema";
import { addRelocationExpenseAction, updateRelocationExpenseAction, deleteRelocationExpenseAction } from "@/app/actions";
import { DEFAULT_EUR_PLN_RATE, PartnerIncomeConfig, calculateHouseholdBudget, IncomeRegime, PolishTaxForm, ZusOption } from "@/lib/calculators/currency_converter";
import { CurrencyCode } from "@/components/ui/DualCurrencyInput";
import { calculatePartnerSettlement } from "@/lib/calculators/relocation_runway";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { SolvencyDossierModal } from "@/components/housing/SolvencyDossierModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
import { showToast } from "@/lib/ui/toast_store";
import { RunwaySummaryHUD, RunwaySettlementCard, RunwayCategoryLedger, RunwayExpenseModal, PartnerIncomeCard, WarsawRentalCard, HouseholdCommandCard, LiquidReservesPotsCard } from "./runway";
import { CreditCard, Plus, ArrowRightLeft, ShieldCheck } from "lucide-react";

export interface RunwayWorkspaceProps {
  expenses: RelocationExpense[];
  selectedPartner: string;
  profile?: RelocationProfileData;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function RunwayWorkspace({
  expenses,
  selectedPartner,
  profile,
  onNavigateTab,
  onOpenSettings,
}: RunwayWorkspaceProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<RelocationExpense | null>(null);
  const [isSolvencyModalOpen, setIsSolvencyModalOpen] = useState(false);
  const [exchangeRate, setExchangeRate] = useState<number>(profile?.exchangeRateEurPln ?? DEFAULT_EUR_PLN_RATE);
  const [showPlnValues, setShowPlnValues] = useState<boolean>(true);
  const [splitRatio, setSplitRatio] = useState<number>(profile?.splitRatioPatrykPercent ?? 50.0);

  // Patryk State
  const [patrykRegime, setPatrykRegime] = useState<IncomeRegime>(profile?.patrykIncomeRegime ?? "b2b_ryczalt");
  const [patrykTaxForm, setPatrykTaxForm] = useState<PolishTaxForm>(profile?.patrykTaxForm ?? "ryczalt");
  const [patrykCurrency, setPatrykCurrency] = useState<CurrencyCode>(profile?.patrykIncomeCurrency ?? "PLN");
  const [patrykAmount, setPatrykAmount] = useState<number>(profile?.patrykGrossIncome ?? 25000);
  const [patrykRyczaltRate, setPatrykRyczaltRate] = useState<number>(profile?.patrykRyczaltRate ?? 0.12);
  const [patrykDeductibleCosts, setPatrykDeductibleCosts] = useState<number>(profile?.patrykDeductibleCostsPln ?? 0);
  const [patrykZusType, setPatrykZusType] = useState<ZusOption>(profile?.patrykZusType ?? "standard");
  const [patrykZusSocialPln, setPatrykZusSocialPln] = useState<number>(profile?.patrykZusSocialPln ?? 1600);
  const [patrykHealthPln, setPatrykHealthPln] = useState<number>(profile?.patrykHealthPln ?? 700);
  const [patrykReserves, setPatrykReserves] = useState<number>(profile?.patrykReserves ?? 5000);
  const [patrykReservesCurrency, setPatrykReservesCurrency] = useState<CurrencyCode>(profile?.patrykReservesCurrency ?? "EUR");

  // Marlena State
  const [marlenaRegime, setMarlenaRegime] = useState<IncomeRegime>(profile?.marlenaIncomeRegime ?? "flat_net");
  const [marlenaTaxForm, setMarlenaTaxForm] = useState<PolishTaxForm>(profile?.marlenaTaxForm ?? "ryczalt");
  const [marlenaCurrency, setMarlenaCurrency] = useState<CurrencyCode>(profile?.marlenaIncomeCurrency ?? "EUR");
  const [marlenaAmount, setMarlenaAmount] = useState<number>(profile?.marlenaNetIncome ?? 1700);
  const [marlenaRyczaltRate, setMarlenaRyczaltRate] = useState<number>(profile?.marlenaRyczaltRate ?? 0.12);
  const [marlenaDeductibleCosts, setMarlenaDeductibleCosts] = useState<number>(profile?.marlenaDeductibleCostsPln ?? 0);
  const [marlenaZusType, setMarlenaZusType] = useState<ZusOption>(profile?.marlenaZusType ?? "standard");
  const [marlenaZusSocialPln, setMarlenaZusSocialPln] = useState<number>(profile?.marlenaZusSocialPln ?? 1600);
  const [marlenaHealthPln, setMarlenaHealthPln] = useState<number>(profile?.marlenaHealthPln ?? 700);
  const [marlenaReserves, setMarlenaReserves] = useState<number>(profile?.marlenaReserves ?? 5000);
  const [marlenaReservesCurrency, setMarlenaReservesCurrency] = useState<CurrencyCode>(profile?.marlenaReservesCurrency ?? "EUR");

  // Shared Living & Warsaw State
  const [jointReserves, setJointReserves] = useState<number>(profile?.jointReserves ?? 5000);
  const [jointReservesCurrency, setJointReservesCurrency] = useState<CurrencyCode>(profile?.jointReservesCurrency ?? "EUR");
  const [valenciaBurnAmount, setValenciaBurnAmount] = useState<number>(profile?.valenciaBurnAmount ?? 2350);
  const [valenciaBurnCurrency, setValenciaBurnCurrency] = useState<CurrencyCode>(profile?.valenciaBurnCurrency ?? "EUR");
  const [warsawGrossRent, setWarsawGrossRent] = useState<number>(profile?.warsawApartmentRentPln ?? 3000);
  const [warsawGrossRentCurrency, setWarsawGrossRentCurrency] = useState<CurrencyCode>(profile?.warsawApartmentRentCurrency ?? "PLN");
  const [warsawCzynsz, setWarsawCzynsz] = useState<number>(profile?.warsawApartmentAdminFeePln ?? 800);
  const [warsawCzynszCurrency, setWarsawCzynszCurrency] = useState<CurrencyCode>(profile?.warsawApartmentAdminFeeCurrency ?? "PLN");
  const [warsawTaxRate, setWarsawTaxRate] = useState<number>(profile?.warsawRyczaltTaxRate ?? 0.085);
  const [includeWarsawYield, setIncludeWarsawYield] = useState<boolean>(profile?.housingIncludeWarsawInSolvency ?? true);

  const targetBudget = 9000;
  const filtered = expenses.filter((e) => {
    if (selectedPartner === "all") return true;
    const payer = (e.payer || "Both").toLowerCase();
    return payer === selectedPartner.toLowerCase() || payer === "both";
  });
  const totalSpent = filtered.reduce((acc, e) => acc + e.amountEur, 0);
  const paidTotal = filtered.filter((e) => e.paymentStatus === "paid").reduce((acc, e) => acc + e.amountEur, 0);
  const remainingBudget = targetBudget - totalSpent;
  const partnerSplit = calculatePartnerSettlement(expenses, exchangeRate, splitRatio);

  const householdBudget = calculateHouseholdBudget({
    patryk: (patrykRegime === "flat_net"
      ? { partner: "Patryk", regime: "flat_net", currency: patrykCurrency, netAmount: patrykAmount }
      : { partner: "Patryk", regime: patrykRegime, currency: patrykCurrency, grossAmount: patrykAmount, ryczaltTaxRate: patrykRyczaltRate, deductibleCostsPln: patrykDeductibleCosts, zusType: patrykZusType, zusSocialPln: patrykZusSocialPln, healthContributionPln: patrykHealthPln }) as PartnerIncomeConfig,
    marlena: (marlenaRegime === "flat_net"
      ? { partner: "Marlena", regime: "flat_net", currency: marlenaCurrency, netAmount: marlenaAmount }
      : { partner: "Marlena", regime: marlenaRegime, currency: marlenaCurrency, grossAmount: marlenaAmount, ryczaltTaxRate: marlenaRyczaltRate, deductibleCostsPln: marlenaDeductibleCosts, zusType: marlenaZusType, zusSocialPln: marlenaZusSocialPln, healthContributionPln: marlenaHealthPln }) as PartnerIncomeConfig,
    warsawRental: { grossRent: warsawGrossRent, grossRentCurrency: warsawGrossRentCurrency, czynszAdminFee: warsawCzynsz, czynszAdminFeeCurrency: warsawCzynszCurrency, ryczaltTaxRate: warsawTaxRate, includeInSolvency: includeWarsawYield },
    valenciaMonthlyBurnAmount: valenciaBurnAmount,
    valenciaMonthlyBurnCurrency: valenciaBurnCurrency,
    patrykReservesAmount: patrykReserves,
    patrykReservesCurrency: patrykReservesCurrency,
    marlenaReservesAmount: marlenaReserves,
    marlenaReservesCurrency: marlenaReservesCurrency,
    jointReservesAmount: jointReserves,
    jointReservesCurrency: jointReservesCurrency,
    exchangeRate,
  });

  const showSaveFailed = () => showToast({ type: "error", message: (language) => translations[language].shared.saveFailed });

  const handleDeleteExpense = (id: number, name: string) => {
    if (confirm(t.runway.confirmDelete.replace("{name}", () => name))) startTransition(async () => {
      await deleteRelocationExpenseAction(id).then(() => router.refresh(), showSaveFailed);
    });
  };

  const handleStatusChange = (id: number, status: string) => {
    startTransition(async () => {
      await updateRelocationExpenseAction(id, { paymentStatus: status }).then(() => router.refresh(), showSaveFailed);
    });
  };

  const handleSaveExpense = async (data: Parameters<typeof addRelocationExpenseAction>[0]) => {
    if (editingExpense) await updateRelocationExpenseAction(editingExpense.id, data);
    else await addRelocationExpenseAction(data);
    router.refresh();
    setEditingExpense(null);
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800"><CreditCard className="w-4 h-4" /></div>
            <h2 className="text-lg font-serif font-bold text-stone-900">{t.runway.workspaceTitle}</h2>
          </div>
          <p className="text-xs text-stone-600 mt-1.5">{t.runway.workspaceSubtitle}</p>
          <p className="text-[11px] text-stone-500 mt-1">{t.runway.notSavedNote}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button type="button" onClick={() => setIsSolvencyModalOpen(true)} className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm min-h-[44px] cursor-pointer">
            <ShieldCheck className="w-4 h-4" /> {t.runway.solvencyDossierBtn}
          </button>
          <button type="button" onClick={() => setShowPlnValues(!showPlnValues)} className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-2xs min-h-[44px] cursor-pointer">
            <ArrowRightLeft className="w-3.5 h-3.5 text-stone-600" /> {showPlnValues ? t.runway.amountsBoth : t.runway.amountsEur}
          </button>
          <button type="button" onClick={() => { setEditingExpense(null); setIsAddModalOpen(true); }} className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm min-h-[44px] cursor-pointer">
            <Plus className="w-4 h-4" /> {t.runway.addExpenseBtn}
          </button>
        </div>
      </div>

      <HouseholdCommandCard budget={householdBudget} valenciaBurnAmount={valenciaBurnAmount} onValenciaBurnAmountChange={setValenciaBurnAmount} valenciaBurnCurrency={valenciaBurnCurrency} onValenciaBurnCurrencyChange={setValenciaBurnCurrency} exchangeRate={exchangeRate} onExchangeRateChange={setExchangeRate} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <PartnerIncomeCard partner="Patryk" regime={patrykRegime} onRegimeChange={setPatrykRegime} taxForm={patrykTaxForm} onTaxFormChange={setPatrykTaxForm} currency={patrykCurrency} onCurrencyChange={setPatrykCurrency} amount={patrykAmount} onAmountChange={setPatrykAmount} ryczaltRate={patrykRyczaltRate} onRyczaltRateChange={setPatrykRyczaltRate} deductibleCostsPln={patrykDeductibleCosts} onDeductibleCostsPlnChange={setPatrykDeductibleCosts} zusType={patrykZusType} onZusTypeChange={setPatrykZusType} zusSocialPln={patrykZusSocialPln} onZusSocialPlnChange={setPatrykZusSocialPln} healthPln={patrykHealthPln} onHealthPlnChange={setPatrykHealthPln} earnings={householdBudget.patrykEarnings} exchangeRate={exchangeRate} />
        <PartnerIncomeCard partner="Marlena" regime={marlenaRegime} onRegimeChange={setMarlenaRegime} taxForm={marlenaTaxForm} onTaxFormChange={setMarlenaTaxForm} currency={marlenaCurrency} onCurrencyChange={setMarlenaCurrency} amount={marlenaAmount} onAmountChange={setMarlenaAmount} ryczaltRate={marlenaRyczaltRate} onRyczaltRateChange={setMarlenaRyczaltRate} deductibleCostsPln={marlenaDeductibleCosts} onDeductibleCostsPlnChange={setMarlenaDeductibleCosts} zusType={marlenaZusType} onZusTypeChange={setMarlenaZusType} zusSocialPln={marlenaZusSocialPln} onZusSocialPlnChange={setMarlenaZusSocialPln} healthPln={marlenaHealthPln} onHealthPlnChange={setMarlenaHealthPln} earnings={householdBudget.marlenaEarnings} exchangeRate={exchangeRate} />
      </div>

      <WarsawRentalCard grossRent={warsawGrossRent} onGrossRentChange={setWarsawGrossRent} grossRentCurrency={warsawGrossRentCurrency} onGrossRentCurrencyChange={setWarsawGrossRentCurrency} czynszFee={warsawCzynsz} onCzynszFeeChange={setWarsawCzynsz} czynszCurrency={warsawCzynszCurrency} onCzynszCurrencyChange={setWarsawCzynszCurrency} taxRate={warsawTaxRate} onTaxRateChange={setWarsawTaxRate} includeInSolvency={includeWarsawYield} onIncludeInSolvencyChange={setIncludeWarsawYield} netSurplusEur={householdBudget.warsawYield.netMonthlySurplusEur} netSurplusPln={householdBudget.warsawYield.netMonthlySurplusPln} exchangeRate={exchangeRate} />

      <LiquidReservesPotsCard budget={householdBudget} patrykReserves={patrykReserves} onPatrykReservesChange={setPatrykReserves} patrykReservesCurrency={patrykReservesCurrency} onPatrykReservesCurrencyChange={setPatrykReservesCurrency} marlenaReserves={marlenaReserves} onMarlenaReservesChange={setMarlenaReserves} marlenaReservesCurrency={marlenaReservesCurrency} onMarlenaReservesCurrencyChange={setMarlenaReservesCurrency} jointReserves={jointReserves} onJointReservesChange={setJointReserves} jointReservesCurrency={jointReservesCurrency} onJointReservesCurrencyChange={setJointReservesCurrency} exchangeRate={exchangeRate} />

      <RunwaySummaryHUD totalSpent={totalSpent} targetBudget={targetBudget} paidTotal={paidTotal} remainingBudget={remainingBudget} showPlnValues={showPlnValues} exchangeRate={exchangeRate} />
      <RunwaySettlementCard split={partnerSplit} showPlnValues={showPlnValues} exchangeRate={exchangeRate} splitRatio={splitRatio} onSplitRatioChange={setSplitRatio} patrykNetIncomeEur={householdBudget.patrykEarnings.netMonthlyEur} marlenaNetIncomeEur={householdBudget.marlenaEarnings.netMonthlyEur} />
      <RunwayCategoryLedger expenses={expenses} selectedPartner={selectedPartner} showPlnValues={showPlnValues} exchangeRate={exchangeRate} onEditExpense={setEditingExpense} onDeleteExpense={handleDeleteExpense} onStatusChange={handleStatusChange} isPending={isPending} />

      <RunwayExpenseModal isOpen={isAddModalOpen || Boolean(editingExpense)} onClose={() => { setIsAddModalOpen(false); setEditingExpense(null); }} expense={editingExpense} exchangeRate={exchangeRate} onSave={handleSaveExpense} isPending={isPending} />
      <SolvencyDossierModal isOpen={isSolvencyModalOpen} onClose={() => setIsSolvencyModalOpen(false)} initialTargetRent={1200} initialNeighborhood="Valencia" initialPropertyTitle="Piso en Valencia" profile={profile} onNavigateTab={onNavigateTab} onOpenSettings={onOpenSettings} />
    </div>
  );
}
