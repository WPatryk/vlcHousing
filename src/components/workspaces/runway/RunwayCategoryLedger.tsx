"use client";

import React from "react";
import { RelocationExpense } from "@/db/schema";
import { convertEurToPln } from "@/lib/calculators/currency_converter";
import { formatMoney } from "@/lib/i18n/trip_format";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { PieChart, Pencil, Trash2 } from "lucide-react";

export interface RunwayCategoryLedgerProps {
  expenses: RelocationExpense[];
  selectedPartner: string;
  showPlnValues: boolean;
  exchangeRate: number;
  onEditExpense: (expense: RelocationExpense) => void;
  onDeleteExpense: (id: number, name: string) => void;
  onStatusChange: (id: number, status: string) => void;
  isPending?: boolean;
}

export function RunwayCategoryLedger({
  expenses,
  selectedPartner,
  showPlnValues,
  exchangeRate,
  onEditExpense,
  onDeleteExpense,
  onStatusChange,
  isPending = false,
}: RunwayCategoryLedgerProps) {
  const { t, language } = useLanguage();
  const euros = (amount: number) => formatMoney(amount, language, { fractionDigits: 0 });
  const zloty = (amount: number) => formatMoney(convertEurToPln(amount, exchangeRate), language, { currency: "PLN", fractionDigits: 0 });

  const filteredExpenses = expenses.filter((e) => {
    if (selectedPartner === "all") return true;
    const payer = (e.payer || "Both").toLowerCase();
    const target = selectedPartner.toLowerCase();
    return payer === target || payer === "both";
  });

  const totalSpent = filteredExpenses.reduce((acc, e) => acc + e.amountEur, 0);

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

  return (
    <div className="space-y-6" data-testid="runway-category-ledger">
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
                {euros(amount)}
              </div>
              {showPlnValues && (
                <div className="text-[10px] text-stone-500 font-mono">
                  ≈ {zloty(amount)}
                </div>
              )}
              <div className="text-[10px] text-stone-400">
                {t.runway.shareOfTotal.replace("{percent}", String(Math.round((amount / (totalSpent || 1)) * 100)))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Itemized Expenses Table */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="ledger-table w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-3">{t.runway.colItem}</th>
                <th className="py-2.5 px-3">{t.runway.colCategory}</th>
                <th className="py-2.5 px-3">{t.runway.colAmount}</th>
                {showPlnValues && <th className="py-2.5 px-3">{t.runway.colAmountPln}</th>}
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
                  <td data-label={t.runway.colCategory} className="py-3 px-3 whitespace-nowrap text-stone-600">
                    {getCategoryName(exp.category)}
                  </td>
                  <td data-label={t.runway.colAmount} className="py-3 px-3 whitespace-nowrap font-mono font-bold text-sm text-stone-900">
                    {euros(exp.amountEur)}
                  </td>
                  {showPlnValues && (
                    <td data-label={t.runway.colAmountPln} className="py-3 px-3 whitespace-nowrap font-mono text-stone-500 text-xs">
                      {zloty(exp.amountEur)}
                    </td>
                  )}
                  <td data-label={t.runway.colPayer} className="py-3 px-3 whitespace-nowrap">
                    {getPartnerBadge(exp.payer)}
                  </td>
                  <td data-label={t.runway.colStatus} className="py-3 px-3 whitespace-nowrap">
                    <select
                      aria-label={t.runway.paymentFor.replace("{name}", () => exp.name)}
                      value={exp.paymentStatus || "estimated"}
                      onChange={(e) => onStatusChange(exp.id, e.target.value)}
                      disabled={isPending}
                      className={`text-[11px] font-bold rounded-full px-2.5 py-1 min-h-[44px] border cursor-pointer font-mono ${
                        exp.paymentStatus === "paid"
                          ? "bg-sage-100 text-sage-800 border-sage-200"
                          : exp.paymentStatus === "booked"
                          ? "bg-sky-100 text-sky-800 border-sky-200"
                          : "bg-stone-100 text-stone-600 border-stone-200"
                      }`}
                    >
                      <option value="estimated">{t.runway.statusEstimated}</option>
                      <option value="booked">{t.runway.statusBooked}</option>
                      <option value="paid">{t.runway.statusPaid}</option>
                    </select>
                  </td>
                  <td className="py-2 px-2 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onEditExpense(exp)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-800 p-2 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
                        title={t.common.edit}
                        aria-label={t.common.edit}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteExpense(exp.id, exp.name)}
                        disabled={isPending}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                        title={t.common.delete}
                        aria-label={t.common.delete}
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
    </div>
  );
}
