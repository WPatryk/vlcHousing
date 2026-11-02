"use client";

import React, { useEffect, useState } from "react";
import { RelocationExpense } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { CreditCard, Pencil, X, Loader2 } from "lucide-react";
import { validateRunwayExpenseForm } from "@/lib/validation/form_validators";
import { showToast } from "@/lib/ui/toast_store";
import { DualCurrencyInput, CurrencyCode } from "@/components/ui/DualCurrencyInput";
import { convertPlnToEur, DEFAULT_EUR_PLN_RATE } from "@/lib/calculators/currency_converter";
import { translations } from "@/lib/i18n/translations";
import { formatMoney } from "@/lib/i18n/trip_format";

const FIELD_ERROR_KEYS = { name: "errorName", amountEur: "errorAmountEur" } as const;

export interface RunwayExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  expense?: RelocationExpense | null;
  exchangeRate?: number;
  onSave: (expenseData: {
    name: string;
    category: string;
    amountEur: number;
    amountOriginal?: number;
    currencyOriginal?: string;
    exchangeRateUsed?: number;
    paymentStatus: string;
    payer: string;
    notes?: string;
  }) => Promise<void>;
  isPending?: boolean;
}

export function RunwayExpenseModal({
  isOpen,
  onClose,
  expense,
  exchangeRate = DEFAULT_EUR_PLN_RATE,
  onSave,
  isPending = false,
}: RunwayExpenseModalProps) {
  const { t } = useLanguage();
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fieldError = (field: keyof typeof FIELD_ERROR_KEYS) => (errors[field] ? t.runway[FIELD_ERROR_KEYS[field]] : undefined);
  const [amount, setAmount] = useState<number>(250);
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");

  useEffect(() => {
    if (!isOpen) {
      setErrors({});
      setHasSaveFailed(false);
      return;
    }
    setAmount(expense?.amountOriginal ?? expense?.amountEur ?? 250);
    setCurrency((expense?.currencyOriginal as CurrencyCode) || "EUR");
  }, [isOpen, expense]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const isEditing = Boolean(expense);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const rate = exchangeRate > 0 ? exchangeRate : DEFAULT_EUR_PLN_RATE;
    const computedEur = currency === "EUR" ? amount : convertPlnToEur(amount, rate);
    const data = {
      name: ((fd.get("name") as string) || "").trim(),
      category: (fd.get("category") as string) || "rental_deposit",
      amountEur: computedEur,
      amountOriginal: amount,
      currencyOriginal: currency,
      exchangeRateUsed: rate,
      paymentStatus: (fd.get("paymentStatus") as string) || "estimated",
      payer: (fd.get("payer") as string) || "Both",
      notes: (fd.get("notes") as string)?.trim() || undefined,
    };
    const validation = validateRunwayExpenseForm(data);
    if (!validation.isValid) {
      setErrors(Object.fromEntries(Object.keys(validation.errors).map((field) => [field, true])));
      return;
    }
    setErrors({});
    setHasSaveFailed(false);
    setIsSaving(true);
    onSave(data).then(() => confirmSaved(data.name, data.amountEur), () => setHasSaveFailed(true)).finally(() => setIsSaving(false));
  };

  const confirmSaved = (name: string, amountEur: number) => {
    showToast({
      type: "success",
      message: (language) => {
        const copy = translations[language].runway;
        const message = isEditing ? copy.expenseUpdated : copy.expenseAdded.replace("{amount}", formatMoney(amountEur, language));
        return message.replace("{name}", () => name);
      },
    });
    onClose();
  };

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
      data-testid="runway-expense-modal"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            {isEditing ? (
              <><Pencil className="w-4 h-4 text-terracotta-600" /> {t.runway.editExpense.replace("{name}", () => expense?.name ?? "")}</>
            ) : (
              <><CreditCard className="w-4 h-4 text-terracotta-600" /> {t.runway.addExpenseBtn}</>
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

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5 text-xs">
          {hasSaveFailed && <p role="alert" className="text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">{t.shared.saveFailed}</p>}
          <div>
            <label htmlFor="expense-name" className="block text-stone-700 font-semibold mb-1">
              {t.runway.expenseName}
            </label>
            <input
              id="expense-name"
              name="name"
              required
              defaultValue={expense?.name || ""}
              placeholder={t.runway.expenseNamePlaceholder}
              className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3.5 py-2 text-stone-900 min-h-[44px]"
            />
            {errors.name && <p className="text-rose-600 text-xs mt-1 font-medium">{fieldError("name")}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-category" className="block text-stone-700 font-semibold mb-1">{t.runway.colCategory}</label>
              <select
                id="expense-category"
                name="category"
                defaultValue={expense?.category || "rental_deposit"}
                className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3 py-2 text-stone-900 min-h-[44px]"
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
            <DualCurrencyInput
              label={t.runway.colAmount}
              id="amountEur"
              name="amountEur"
              value={amount}
              currency={currency}
              exchangeRate={exchangeRate}
              onValueChange={setAmount}
              onCurrencyChange={setCurrency}
              required
              error={fieldError("amountEur")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-payer" className="block text-stone-700 font-semibold mb-1">{t.runway.colPayer}</label>
              <select
                id="expense-payer"
                name="payer"
                defaultValue={expense?.payer || "Both"}
                className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3 py-2 text-stone-900 min-h-[44px]"
              >
                <option value="Both">{t.common.jointBoth}</option>
                <option value="Patryk">Patryk</option>
                <option value="Marlena">Marlena</option>
              </select>
            </div>
            <div>
              <label htmlFor="expense-payment" className="block text-stone-700 font-semibold mb-1">{t.runway.colStatus}</label>
              <select
                id="expense-payment"
                name="paymentStatus"
                defaultValue={expense?.paymentStatus || "estimated"}
                className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3 py-2 text-stone-900 min-h-[44px]"
              >
                <option value="estimated">{t.runway.statusEstimated}</option>
                <option value="booked">{t.runway.statusBooked}</option>
                <option value="paid">{t.runway.statusPaid}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="expense-notes" className="block text-stone-700 font-semibold mb-1">{t.common.notes}</label>
            <textarea
              id="expense-notes"
              name="notes"
              rows={2}
              defaultValue={expense?.notes || ""}
              placeholder={t.runway.notesPlaceholder}
              className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3.5 py-2 text-stone-900 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[44px] rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isPending || isSaving}
              className="px-5 py-2 min-h-[44px] rounded-full bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer shadow-sm flex items-center gap-1.5"
            >
              {(isPending || isSaving) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isPending || isSaving ? t.shared.saving : t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
