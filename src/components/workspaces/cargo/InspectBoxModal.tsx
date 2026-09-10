"use client";

import React from "react";
import { CargoBox } from "@/db/schema";
import { evaluateBoxDispatchReadiness } from "@/lib/calculators/cargo_budget";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { CheckSquare, CheckCircle2, AlertTriangle, X } from "lucide-react";

export interface InspectBoxModalProps {
  box: CargoBox | null;
  onClose: () => void;
}

export function InspectBoxModal({ box, onClose }: InspectBoxModalProps) {
  const { t, language } = useLanguage();

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && box) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [box, onClose]);

  if (!box) return null;

  const readiness = evaluateBoxDispatchReadiness(box);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 space-y-4 my-8 shadow-2xl">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-900">
                {language === "pl" ? "Gotowość Kartonu do Zamknięcia i Wysyłki" : "Box Sealing & Dispatch Readiness"}
              </h3>
              <p className="text-[11px] font-mono text-stone-500">
                {box.boxNumber} • {box.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Readiness Score Bar */}
        <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80 space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-stone-700">{language === "pl" ? "Wskaźnik Gotowości:" : "Readiness Score:"}</span>
            <span className="font-mono text-stone-900 font-bold">{readiness.readinessScorePercent}%</span>
          </div>
          <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                readiness.readinessScorePercent === 100
                  ? "bg-sage-600"
                  : readiness.readinessScorePercent >= 60
                  ? "bg-amber-500"
                  : "bg-stone-400"
              }`}
              style={{ width: `${readiness.readinessScorePercent}%` }}
            />
          </div>
        </div>

        {/* Warnings List */}
        {readiness.warnings.length > 0 && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl space-y-1">
            {readiness.warnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-1.5 text-xs text-rose-700">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* 5-Step Checklist */}
        <div className="space-y-2 text-xs">
          {readiness.checks.map((check) => (
            <div
              key={check.id}
              className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
                check.isCompleted
                  ? "bg-sage-50/50 border-sage-200 text-stone-800"
                  : "bg-white border-stone-200 text-stone-600"
              }`}
            >
              <div className="mt-0.5">
                {check.isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-sage-600" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-stone-300" />
                )}
              </div>
              <div>
                <div className="font-semibold text-stone-900">{check.label}</div>
                <div className="text-[11px] text-stone-500 mt-0.5">{check.description}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-3 border-t border-stone-200">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-stone-900 text-white font-semibold text-xs cursor-pointer min-h-[44px] hover:bg-stone-800"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
