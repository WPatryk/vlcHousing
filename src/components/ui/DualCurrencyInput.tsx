"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { convertEurToPln, convertPlnToEur, formatNumber, DEFAULT_EUR_PLN_RATE } from "@/lib/calculators/currency_converter";

export type CurrencyCode = "EUR" | "PLN";

export interface DualCurrencyInputProps {
  value: number;
  currency: CurrencyCode;
  onValueChange: (val: number) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  exchangeRate?: number;
  label?: string;
  id?: string;
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  min?: number;
  step?: number | string;
  className?: string;
  helperText?: string;
}

export function DualCurrencyInput({
  value,
  currency,
  onValueChange,
  onCurrencyChange,
  exchangeRate = DEFAULT_EUR_PLN_RATE,
  label,
  id,
  name,
  placeholder = "0",
  disabled = false,
  required = false,
  error,
  min = 0,
  step = "any",
  className = "",
  helperText,
}: DualCurrencyInputProps) {
  const { t, language } = useLanguage();
  const inputId = id || (name ? `input-${name}` : undefined);
  const rate = exchangeRate > 0 ? exchangeRate : DEFAULT_EUR_PLN_RATE;

  const counterpartValue = currency === "EUR"
    ? convertEurToPln(value, rate)
    : convertPlnToEur(value, rate);

  const counterpartText = currency === "EUR"
    ? `≈ ${formatNumber(counterpartValue, 2, language)} zł`
    : `≈ €${formatNumber(counterpartValue, 2, language)}`;

  return (
    <div className={`space-y-1.5 ${className}`} data-testid="dual-currency-input">
      {label && (
        <div className="flex items-center justify-between">
          <label htmlFor={inputId} className="block text-stone-700 font-semibold text-xs">
            {label} {required && <span className="text-terracotta-600">*</span>}
          </label>
          <span className="text-[10px] text-stone-600 font-mono">
            1 EUR = {formatNumber(rate, 2, language)} PLN
          </span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            id={inputId}
            name={name}
            type="number"
            min={min}
            step={step}
            disabled={disabled}
            required={required}
            value={value === 0 ? "" : value}
            onChange={(e) => onValueChange(Number(e.target.value) || 0)}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            className={`w-full bg-stone-50 border ${
              error ? "border-rose-500 focus:ring-rose-200" : "border-stone-200 focus:border-terracotta-500 focus:ring-amber-200"
            } rounded-2xl px-3.5 py-2.5 text-stone-900 font-mono text-sm font-bold shadow-2xs focus:outline-hidden focus:ring-2 transition-all min-h-[44px]`}
          />
        </div>

        {/* Currency Segmented Pill Switch */}
        <div
          role="radiogroup"
          aria-label={label ? `${label}: ${t.shared.currency}` : t.shared.currency}
          className="flex items-center bg-stone-100 p-1 rounded-2xl border border-stone-200/90 shadow-inner min-h-[44px]"
        >
          <button
            type="button"
            role="radio"
            aria-checked={currency === "EUR"}
            onClick={() => onCurrencyChange("EUR")}
            disabled={disabled}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 font-mono select-none ${
              currency === "EUR"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-700 hover:text-stone-900 hover:bg-stone-200/60"
            }`}
          >
            <span>€</span> EUR
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={currency === "PLN"}
            onClick={() => onCurrencyChange("PLN")}
            disabled={disabled}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 font-mono select-none ${
              currency === "PLN"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-700 hover:text-stone-900 hover:bg-stone-200/60"
            }`}
          >
            <span>zł</span> PLN
          </button>
        </div>
      </div>

      {/* Subtext with live counterpart and helper info */}
      <div className="flex items-center justify-between text-[11px] px-1 font-mono">
        <span className="text-stone-700 font-semibold">
          {counterpartText}
        </span>
        {helperText && <span className="text-stone-600">{helperText}</span>}
      </div>

      {error && <p className="text-rose-600 text-xs font-medium px-1">{error}</p>}
    </div>
  );
}
