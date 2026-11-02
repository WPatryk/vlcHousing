"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Landmark, PiggyBank, Clock } from "lucide-react";
import { DualCurrencyInput, CurrencyCode } from "@/components/ui/DualCurrencyInput";
import { HouseholdBudgetResult } from "@/lib/calculators/currency_converter";
import { formatMoney } from "@/lib/i18n/trip_format";

export interface LiquidReservesPotsCardProps {
  budget: HouseholdBudgetResult;
  patrykReserves: number;
  onPatrykReservesChange: (val: number) => void;
  patrykReservesCurrency: CurrencyCode;
  onPatrykReservesCurrencyChange: (cur: CurrencyCode) => void;
  marlenaReserves: number;
  onMarlenaReservesChange: (val: number) => void;
  marlenaReservesCurrency: CurrencyCode;
  onMarlenaReservesCurrencyChange: (cur: CurrencyCode) => void;
  jointReserves: number;
  onJointReservesChange: (val: number) => void;
  jointReservesCurrency: CurrencyCode;
  onJointReservesCurrencyChange: (cur: CurrencyCode) => void;
  exchangeRate: number;
}

export function LiquidReservesPotsCard({
  budget,
  patrykReserves,
  onPatrykReservesChange,
  patrykReservesCurrency,
  onPatrykReservesCurrencyChange,
  marlenaReserves,
  onMarlenaReservesChange,
  marlenaReservesCurrency,
  onMarlenaReservesCurrencyChange,
  jointReserves,
  onJointReservesChange,
  jointReservesCurrency,
  onJointReservesCurrencyChange,
  exchangeRate,
}: LiquidReservesPotsCardProps) {
  const { t, language } = useLanguage();

  return (
    <div
      className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5"
      data-testid="liquid-reserves-pots-card"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center text-sky-900 border border-sky-200 font-bold">
            <PiggyBank className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif font-bold text-stone-900">
              {t.runway.reservesPotsTitle}
            </h3>
            <p className="text-[10px] text-stone-500 font-mono">
              {t.runway.reservesPotsSubtitle}
            </p>
          </div>
        </div>

        {/* Total Months of Runway Badge */}
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-2xl min-h-[40px]">
          <Clock className="w-4 h-4 text-amber-700" />
          <span className="text-xs font-bold text-amber-900">
            {t.runway.monthsRunway.replace("{months}", budget.monthsOfRunwayCoverage.toLocaleString(language === "pl" ? "pl-PL" : "en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}
          </span>
        </div>
      </div>

      {/* 3 Savings Pots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Pot 1: Patryk */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 space-y-2">
          <DualCurrencyInput
            label={t.runway.patrykPot}
            value={patrykReserves}
            currency={patrykReservesCurrency}
            exchangeRate={exchangeRate}
            onValueChange={onPatrykReservesChange}
            onCurrencyChange={onPatrykReservesCurrencyChange}
            required
          />
        </div>

        {/* Pot 2: Marlena */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 space-y-2">
          <DualCurrencyInput
            label={t.runway.marlenaPot}
            value={marlenaReserves}
            currency={marlenaReservesCurrency}
            exchangeRate={exchangeRate}
            onValueChange={onMarlenaReservesChange}
            onCurrencyChange={onMarlenaReservesCurrencyChange}
            required
          />
        </div>

        {/* Pot 3: Joint Household */}
        <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-4 space-y-2">
          <DualCurrencyInput
            label={t.runway.jointPot}
            value={jointReserves}
            currency={jointReservesCurrency}
            exchangeRate={exchangeRate}
            onValueChange={onJointReservesChange}
            onCurrencyChange={onJointReservesCurrencyChange}
            required
          />
        </div>
      </div>

      {/* Total Liquid Summary Banner */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-sky-800 flex-shrink-0" />
          <div className="text-sky-950 font-semibold">
            {t.runway.totalReserves}:{" "}
            <span className="font-serif font-bold text-sm text-sky-900 font-mono">
              {formatMoney(budget.totalLiquidReservesEur, language)}
            </span>{" "}
            <span className="text-sky-700 font-normal font-mono">
              (≈ {formatMoney(budget.totalLiquidReservesPln, language, { currency: "PLN", fractionDigits: 0 })})
            </span>
          </div>
        </div>
        <div className="text-[11px] font-mono text-sky-800 font-medium">
          {t.runway.coverage.replace("{amount}", formatMoney(budget.valenciaMonthlyBurnEur, language, { fractionDigits: 0 }))}
        </div>
      </div>
    </div>
  );
}
