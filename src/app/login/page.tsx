"use client";

import React, { useState, useActionState } from "react";
import { loginAction, LoginState } from "./actions";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Partner } from "@/lib/auth";
import { User, ShieldCheck, Delete, ArrowRight, Lock } from "lucide-react";

const PARTNERS: Array<{ id: Partner; name: string; role: string; avatarBg: string }> = [
  {
    id: "Patryk",
    name: "Patryk",
    role: "Financials & Logistics",
    avatarBg: "from-blue-600 to-indigo-700",
  },
  {
    id: "Marlena",
    name: "Marlena",
    role: "Pet Transit & Relocation",
    avatarBg: "from-amber-500 to-rose-600",
  },
];

const KEYPAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "DEL"];

export default function LoginPage() {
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
    <main className="min-h-screen bg-oceanic-950 flex flex-col items-center justify-center p-4 sm:p-6 text-slate-100 selection:bg-valencia-500/30">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-valencia-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-mediterranean-500/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo />
          <p className="text-xs text-slate-400 font-medium">
            Enter your 4-digit partner security PIN to access the command center.
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-oceanic-900/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/50 space-y-6">
          {/* Partner Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 text-center">
              Select Partner Profile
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
                    className={`flex flex-col items-center p-3.5 rounded-2xl border transition-all duration-200 text-center ${
                      isSelected
                        ? "bg-valencia-500/15 border-valencia-500 text-white shadow-md shadow-valencia-500/20 scale-[1.02]"
                        : "bg-oceanic-950/60 border-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${p.avatarBg} flex items-center justify-center text-white font-bold mb-2 shadow-inner`}
                    >
                      <User className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-sm tracking-tight text-white">{p.name}</span>
                    <span className="text-[10px] text-slate-400 leading-tight mt-0.5">{p.role}</span>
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
                          ? "bg-valencia-500/20 border-valencia-400 text-valencia-300 shadow-sm shadow-valencia-500/30 scale-105"
                          : "bg-oceanic-950/70 border-white/10 text-slate-600"
                      }`}
                    >
                      {filled ? "●" : "—"}
                    </div>
                  );
                })}
              </div>

              {/* Error Message */}
              {state?.error && (
                <p className="text-xs text-rose-400 font-medium bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg text-center mt-2 animate-shake">
                  {state.error}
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
                    className={`h-12 rounded-xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center ${
                      isControl
                        ? "bg-oceanic-950/50 hover:bg-oceanic-950 border border-white/5 text-slate-400 text-xs uppercase"
                        : "bg-oceanic-800/80 hover:bg-oceanic-700/90 border border-white/10 text-white shadow-sm"
                    }`}
                  >
                    {key === "DEL" ? <Delete className="w-5 h-5 text-slate-400" /> : key}
                  </button>
                );
              })}
            </div>

            {/* Unlock Button */}
            <button
              type="submit"
              disabled={pin.length < 4 || isPending}
              className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 shadow-lg ${
                pin.length === 4 && !isPending
                  ? "bg-gradient-to-r from-valencia-500 to-amber-500 text-white shadow-valencia-500/25 hover:brightness-110 active:scale-[0.99] cursor-pointer"
                  : "bg-slate-800/60 border border-white/5 text-slate-500 cursor-not-allowed"
              }`}
            >
              {isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifying Session...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Unlock Relocation Hub</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Security Badge */}
        <div className="flex items-center justify-center gap-2 text-slate-500 text-xs font-mono">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Web Crypto HMAC-SHA256 Encrypted Session</span>
        </div>
      </div>
    </main>
  );
}
