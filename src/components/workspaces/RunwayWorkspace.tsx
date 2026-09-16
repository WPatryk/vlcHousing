"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RelocationExpense } from "@/db/schema";
import {
  addRelocationExpenseAction,
  updateRelocationExpenseAction,
  deleteRelocationExpenseAction,
} from "@/app/actions";
import { DEFAULT_EUR_PLN_RATE } from "@/lib/calculators/currency_converter";
import { DEFAULT_RYCZALT_TAX_RATE } from "@/lib/calculators/warsaw_rental_yield";
import { calculatePartnerSettlement } from "@/lib/calculators/relocation_runway";
import { SolvencyDossierModal } from "@/components/housing/SolvencyDossierModal";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  RunwaySummaryHUD,
  RunwaySettlementCard,
  RunwayCategoryLedger,
  RunwayB2BSimulator,
  RunwayExpenseModal,
} from "./runway";
import { CreditCard, Plus, ArrowRightLeft, ShieldCheck } from "lucide-react";

export interface RunwayWorkspaceProps {
  expenses: RelocationExpense[];
  selectedPartner: string;
}

export function RunwayWorkspace({ expenses, selectedPartner }: RunwayWorkspaceProps) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<RelocationExpense | null>(null);
  const [isSolvencyModalOpen, setIsSolvencyModalOpen] = useState(false);

  // Dual Currency & Invoicing State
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

  const targetBudget = 9000;
  const filtered = expenses.filter((e) => {
    if (selectedPartner === "all") return true;
    const payer = (e.payer || "Both").toLowerCase();
    return payer === selectedPartner.toLowerCase() || payer === "both";
  });

  const totalSpent = filtered.reduce((acc, e) => acc + e.amountEur, 0);
  const paidTotal = filtered.filter((e) => e.paymentStatus === "paid").reduce((acc, e) => acc + e.amountEur, 0);
  const remainingBudget = targetBudget - totalSpent;
  const partnerSplit = calculatePartnerSettlement(expenses, exchangeRate);

  const handleDeleteExpense = (id: number, name: string) => {
    const msg = language === "pl" ? `Czy na pewno chcesz usunąć "${name}"?` : `Are you sure you want to delete "${name}"?`;
    if (confirm(msg)) startTransition(async () => { await deleteRelocationExpenseAction(id); router.refresh(); });
  };

  const handleStatusChange = (id: number, status: string) => {
    startTransition(async () => { await updateRelocationExpenseAction(id, { paymentStatus: status }); router.refresh(); });
  };

  const handleSaveExpense = async (data: {
    name: string;
    category: string;
    amountEur: number;
    amountOriginal?: number;
    currencyOriginal?: string;
    exchangeRateUsed?: number;
    paymentStatus: string;
    payer: string;
    notes?: string;
  }) => {
    startTransition(async () => {
      if (editingExpense) {
        await updateRelocationExpenseAction(editingExpense.id, data);
        setEditingExpense(null);
      } else {
        await addRelocationExpenseAction(data);
        setIsAddModalOpen(false);
      }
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
          <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{t.runway.workspaceSubtitle}</p>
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
            onClick={() => { setEditingExpense(null); setIsAddModalOpen(true); }}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" /> {t.runway.addExpenseBtn}
          </button>
        </div>
      </div>

      <RunwayB2BSimulator
        exchangeRate={exchangeRate}
        onExchangeRateChange={setExchangeRate}
        grossPlnInvoice={grossPlnInvoice}
        onGrossPlnInvoiceChange={setGrossPlnInvoice}
        ryczaltRate={ryczaltRate}
        onRyczaltRateChange={setRyczaltRate}
        valenciaBurnEur={valenciaBurnEur}
        onValenciaBurnEurChange={setValenciaBurnEur}
        warsawGrossRentPln={warsawGrossRentPln}
        onWarsawGrossRentPlnChange={setWarsawGrossRentPln}
        warsawCzynszPln={warsawCzynszPln}
        onWarsawCzynszPlnChange={setWarsawCzynszPln}
        warsawTaxRate={warsawTaxRate}
        includeWarsawYield={includeWarsawYield}
        onIncludeWarsawYieldChange={setIncludeWarsawYield}
        targetBudget={targetBudget}
      />

      <RunwaySummaryHUD
        totalSpent={totalSpent}
        targetBudget={targetBudget}
        paidTotal={paidTotal}
        remainingBudget={remainingBudget}
        showPlnValues={showPlnValues}
        exchangeRate={exchangeRate}
      />

      <RunwaySettlementCard split={partnerSplit} showPlnValues={showPlnValues} exchangeRate={exchangeRate} />

      <RunwayCategoryLedger
        expenses={expenses}
        selectedPartner={selectedPartner}
        showPlnValues={showPlnValues}
        exchangeRate={exchangeRate}
        onEditExpense={(exp) => setEditingExpense(exp)}
        onDeleteExpense={handleDeleteExpense}
        onStatusChange={handleStatusChange}
        isPending={isPending}
      />

      <RunwayExpenseModal
        isOpen={isAddModalOpen || Boolean(editingExpense)}
        onClose={() => { setIsAddModalOpen(false); setEditingExpense(null); }}
        expense={editingExpense}
        exchangeRate={exchangeRate}
        onSave={handleSaveExpense}
        isPending={isPending}
      />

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
