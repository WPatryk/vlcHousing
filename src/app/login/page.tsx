"use client";

import React, { useState, useActionState } from "react";
import { loginAction, LoginState } from "./actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Partner } from "@/lib/auth";
import { User, ShieldCheck, Delete, ArrowRight, Lock } from "lucide-react";

const PARTNERS: Array<{ id: Partner; name: string; avatarBg: string }> = [
  {
    id: "Patryk",
    name: "Patryk",
    avatarBg: "from-blue-600 to-indigo-700",
  },
  {
    id: "Marlena",
    name: "Marlena",
    avatarBg: "from-amber-500 to-rose-600",
  },
];

const KEYPAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "DEL"];

export default function LoginPage() {
  const { t, language, setLanguage } = useLanguage();
  const [selectedPartner, setSelectedPartner] = useState<Partner>("Patryk");
  const [pin, setPin] = useState("");
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(
    loginAction,
    {}
  );

  const handleKeypadPress = (key: string) => {
    if (key === "C") {
      setPin("");
      return;
    }
    if (key === "DEL") {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (pin.length < 4) {
      setPin((prev) => prev + key);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-4 sm:p-6 text-stone-900 selection:bg-amber-200">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-200/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-terracotta-200/15 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md z-10 space-y-6">
        <div role="group" aria-label={t.shared.language} className="flex justify-center gap-2">
          <button type="button" aria-pressed={language === "pl"} onClick={() => setLanguage("pl")} className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-stone-300">Polski</button>
          <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-stone-300">English</button>
        </div>
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo />
          <p className="text-xs text-stone-600 font-medium">
            {t.shared.loginHelp}
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-white border border-stone-200/90 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          {/* Partner Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3 text-center font-mono">
              {t.shared.choosePartner}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {PARTNERS.map((p) => {
                const isSelected = selectedPartner === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPartner(p.id);
                      setPin("");
                    }}
                    className={`flex flex-col items-center p-3.5 rounded-2xl border transition-all duration-200 text-center cursor-pointer min-h-[44px] ${
                      isSelected
                        ? "bg-amber-100/90 border-amber-400 text-stone-900 shadow-sm scale-[1.02] font-semibold"
                        : "bg-stone-50 border-stone-200/80 text-stone-500 hover:border-stone-300 hover:text-stone-800"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${p.avatarBg} flex items-center justify-center text-white font-bold mb-2 shadow-inner`}
                    >
                      <User className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-sm tracking-tight text-stone-900">{p.name}</span>
                    <span className="text-[10px] text-stone-500 leading-tight mt-0.5">{p.id === "Patryk" ? t.shared.patrykRole : t.shared.marlenaRole}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form */}
          <form action={formAction} className="space-y-6">
            <input type="hidden" name="partner" value={selectedPartner} />
            <input type="hidden" name="pin" value={pin} />

            {/* PIN Code Visual Display */}
            <div className="flex flex-col items-center space-y-2">
              <div className="flex items-center gap-3">
                {[0, 1, 2, 3].map((index) => {
                  const filled = pin.length > index;
                  return (
                    <div
                      key={index}
                      className={`w-12 h-14 rounded-2xl border flex items-center justify-center text-xl font-bold transition-all duration-150 ${
                        filled
                          ? "bg-amber-100 border-amber-400 text-terracotta-700 shadow-xs scale-105"
                          : "bg-stone-50 border-stone-200 text-stone-300"
                      }`}
                    >
                      {filled ? "●" : "—"}
                    </div>
                  );
                })}
              </div>

              {/* Error Message */}
              {state?.error && (
                <p role="alert" className="text-xs text-rose-700 font-medium bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg text-center mt-2 animate-shake">
                  {state.retryAfterSeconds !== undefined ? fillTemplate(t.shared.loginLocked, { seconds: state.retryAfterSeconds }) : state.remainingAttempts !== undefined ? fillTemplate(t.shared.loginIncorrect, { count: state.remainingAttempts }) : t.shared.loginRequired}
                </p>
              )}
            </div>

            {/* Numeric Keypad for Ergonomic Mobile Touch */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-w-xs mx-auto">
              {KEYPAD_KEYS.map((key) => {
                const isControl = key === "C" || key === "DEL";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeypadPress(key)}
                    aria-label={key === "DEL" ? t.shared.deleteDigit : key === "C" ? t.shared.clearPin : key}
                    className={`h-12 min-h-[44px] rounded-xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
                      isControl
                        ? "bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-500 text-xs uppercase"
                        : "bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-900 shadow-2xs"
                    }`}
                  >
                    {key === "DEL" ? <Delete className="w-5 h-5 text-stone-500" /> : key === "C" ? t.shared.clearPin : key}
                  </button>
                );
              })}
            </div>

            {/* Unlock Button */}
            <button
              type="submit"
              disabled={pin.length < 4 || isPending}
              className={`w-full py-3.5 px-4 min-h-[44px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 shadow-md ${
                pin.length === 4 && !isPending
                  ? "bg-stone-900 hover:bg-stone-800 text-white shadow-stone-900/10 active:scale-[0.99] cursor-pointer"
                  : "bg-stone-200 border border-stone-200 text-stone-400 cursor-not-allowed"
              }`}
            >
              {isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-stone-300 border-t-stone-800 rounded-full animate-spin" />
                  <span>{t.shared.signingIn}</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>{t.shared.signIn}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Security Badge */}
        <div className="flex items-center justify-center gap-2 text-stone-500 text-xs font-mono">
          <ShieldCheck className="w-4 h-4 text-sage-600" />
          <span>{t.shared.secureSession}</span>
        </div>
      </div>
    </main>
  );
}
