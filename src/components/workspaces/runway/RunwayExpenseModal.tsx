"use client";

import React, { useEffect } from "react";
import { RelocationExpense } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { CreditCard, Pencil, X } from "lucide-react";

export interface RunwayExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  expense?: RelocationExpense | null;
  onSave: (expenseData: {
    name: string;
    category: string;
    amountEur: number;
    paymentStatus: string;
    payer: string;
    notes?: string;
  }) => Promise<void> | void;
  isPending?: boolean;
}

export function RunwayExpenseModal({
  isOpen,
  onClose,
  expense,
  onSave,
  isPending = false,
}: RunwayExpenseModalProps) {
  const { t, language } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(expense);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
      data-testid="runway-expense-modal"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            {isEditing ? (
              <>
                <Pencil className="w-4 h-4 text-terracotta-600" /> {t.common.edit} ({expense?.name})
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4 text-terracotta-600" /> {t.runway.addExpenseBtn}
              </>
            )}
          </h3>
          <button
            type="button"
            onClick={onClose}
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
            onSave({
              name: fd.get("name") as string,
              category: fd.get("category") as string,
              amountEur: Number(fd.get("amountEur") || 0),
              paymentStatus: fd.get("paymentStatus") as string,
              payer: fd.get("payer") as string,
              notes: (fd.get("notes") as string) || undefined,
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
              defaultValue={expense?.name || ""}
              placeholder={
                language === "pl"
                  ? "np. Tłumaczenie przysięgłe dokumentów"
                  : "e.g. Sworn translation of Polish rental records"
              }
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
                defaultValue={expense?.category || "rental_deposit"}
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
                defaultValue={expense?.amountEur ?? 250}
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
                defaultValue={expense?.payer || "Both"}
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
                defaultValue={expense?.paymentStatus || "estimated"}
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
              defaultValue={expense?.notes || ""}
              placeholder={
                language === "pl"
                  ? "Szczegóły rachunku, numer faktury, termin..."
                  : "Receipt details, invoice numbers, deadline..."
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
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
  );
}
