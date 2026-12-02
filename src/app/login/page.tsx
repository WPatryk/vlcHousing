"use client";

import React, { useState, useActionState } from "react";
import { loginAction, LoginState } from "./actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { AzulejoTiles } from "@/components/casita/AzulejoTiles";
import { Partner } from "@/lib/auth";
import { ShieldCheck, Delete, ArrowRight, Lock } from "lucide-react";
import { CasitaIcon } from "@/components/casita/CasitaIcon";

const PARTNERS: Array<{ id: Partner; name: string; avatarBg: string }> = [
  {
    id: "Patryk",
    name: "Patryk",
    avatarBg: "bg-cobalt-deep",
  },
  {
    id: "Marlena",
    name: "Marlena",
    avatarBg: "bg-clay",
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
    <main className="plaster min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 text-text">
      <div className="w-full max-w-md space-y-5">
        <div role="group" aria-label={t.shared.language} className="flex justify-end gap-2">
          <button type="button" aria-pressed={language === "pl"} onClick={() => setLanguage("pl")} className="min-h-[44px] min-w-[44px] px-3 rounded-control border border-line bg-paper text-fs-sm font-semibold aria-pressed:bg-cobalt-deep aria-pressed:border-cobalt-deep aria-pressed:text-on-cobalt">Polski</button>
          <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className="min-h-[44px] min-w-[44px] px-3 rounded-control border border-line bg-paper text-fs-sm font-semibold aria-pressed:bg-cobalt-deep aria-pressed:border-cobalt-deep aria-pressed:text-on-cobalt">English</button>
        </div>

        <div className="shadow-[0_6px_18px_var(--shadow)]">
          <header className="relative isolate overflow-hidden rounded-t-card flex justify-center px-4 py-9">
            <AzulejoTiles />
            <div className="plaque">
              <h1 className="font-serif text-fs-2xl text-cobalt leading-none">La Casita</h1>
            </div>
          </header>
          <div className="cenefa" aria-hidden="true" />
        </div>

        <div className="bg-paper border border-line rounded-card p-5 sm:p-8 shadow-[0_1px_2px_var(--shadow)] space-y-6">
          <p className="text-fs-sm text-muted text-center">{t.shared.loginHelp}</p>

          <div>
            <label className="block text-fs-xs font-bold uppercase tracking-[.09em] text-muted mb-3 text-center">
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
                    className={`flex flex-col items-center p-3.5 rounded-control border transition-colors duration-200 text-center cursor-pointer min-h-[44px] ${
                      isSelected
                        ? "bg-soft-cobalt border-cobalt shadow-[inset_0_0_0_1px_var(--cobalt)]"
                        : "bg-paper border-line hover:bg-raised"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-tile ${p.avatarBg} flex items-center justify-center text-on-cobalt mb-2`}>
                      <CasitaIcon name="person" className="!w-5 !h-5" />
                    </div>
                    <span className="font-bold text-fs-base text-text">{p.name}</span>
                    <span className="text-fs-xs text-muted leading-tight mt-0.5">{p.id === "Patryk" ? t.shared.patrykRole : t.shared.marlenaRole}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <form action={formAction} onSubmit={() => window.scrollTo(0, 0)} className="space-y-6">
            <input type="hidden" name="partner" value={selectedPartner} />
            <input type="hidden" name="pin" value={pin} />

            <div className="flex flex-col items-center space-y-2">
              <div className="flex items-center gap-3">
                {[0, 1, 2, 3].map((index) => {
                  const filled = pin.length > index;
                  return (
                    <div
                      key={index}
                      className={`w-12 h-14 rounded-control border flex items-center justify-center text-fs-md font-bold transition-colors duration-150 ${
                        filled
                          ? "bg-soft-cobalt border-cobalt text-cobalt"
                          : "bg-paper border-control text-control"
                      }`}
                    >
                      {filled ? "●" : "—"}
                    </div>
                  );
                })}
              </div>

              {state?.error && (
                <p role="alert" className="text-fs-sm text-bad font-medium bg-paper border border-bad px-3 py-1.5 rounded-control text-center mt-2 animate-shake">
                  {state.retryAfterSeconds !== undefined ? fillTemplate(t.shared.loginLocked, { seconds: state.retryAfterSeconds }) : state.remainingAttempts !== undefined ? fillTemplate(t.shared.loginIncorrect, { count: state.remainingAttempts }) : t.shared.loginRequired}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-w-xs mx-auto">
              {KEYPAD_KEYS.map((key) => {
                const isControl = key === "C" || key === "DEL";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeypadPress(key)}
                    aria-label={key === "DEL" ? t.shared.deleteDigit : key === "C" ? t.shared.clearPin : key}
                    className={`h-12 min-h-[44px] rounded-control border font-bold transition-colors active:translate-y-px flex items-center justify-center cursor-pointer ${
                      isControl
                        ? "bg-raised border-line text-muted text-fs-xs uppercase hover:border-control"
                        : "bg-paper border-line text-text text-fs-md hover:bg-raised shadow-[0_1px_2px_var(--shadow)]"
                    }`}
                  >
                    {key === "DEL" ? <Delete className="w-5 h-5" /> : key === "C" ? t.shared.clearPin : key}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={pin.length < 4 || isPending}
              className={`w-full py-3.5 px-4 min-h-[44px] rounded-control font-bold text-fs-base flex items-center justify-center gap-2 transition-colors duration-200 ${
                pin.length === 4 && !isPending
                  ? "bg-cobalt-deep hover:bg-cobalt text-on-cobalt active:translate-y-px cursor-pointer"
                  : "bg-raised text-muted cursor-not-allowed"
              }`}
            >
              {isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-control border-t-text rounded-full animate-spin" />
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

        <div className="flex items-center justify-center gap-2 text-muted text-fs-xs">
          <ShieldCheck className="w-4 h-4 text-good" />
          <span>{t.shared.secureSession}</span>
        </div>
      </div>
    </main>
  );
}
