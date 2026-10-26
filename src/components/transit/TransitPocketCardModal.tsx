"use client";

import { createPortal } from "react-dom";

import React, { useEffect } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useSavedTripDocuments } from "./useSavedTripDocuments";
import { TransitPocketCardPrintView } from "./TransitPocketCardPrintView";

export function TransitPocketCardModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { data, error } = useSavedTripDocuments({ isOpen });
  const { t } = useLanguage();
  const copy = t.tripDocument;
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return createPortal(<div role="dialog" aria-modal="true" aria-label={t.transitPocketCard.cardTitle} className="trip-document-dialog fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 p-3 sm:p-6 print:static print:bg-white print:p-0">
    <div className="mx-auto max-w-4xl rounded-2xl bg-white p-3 sm:p-6 space-y-3 print:p-0">
      <div className="flex flex-wrap justify-between gap-2 print:hidden">
        <h3 className="font-serif font-bold">{t.transitPocketCard.cardTitle}</h3>
        <div className="flex gap-2"><button type="button" disabled={!data} onClick={() => window.print()} className="min-h-[44px] min-w-[44px] border rounded-xl px-3">{t.transitPocketCard.printPocketCard}</button>
        <button type="button" onClick={onClose} className="min-h-[44px] min-w-[44px] border rounded-xl px-3">{copy.close}</button></div>
      </div>
      <p className="text-xs">{copy.snapshot}</p>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">{copy.loading}</p>}
      {data && <TransitPocketCardPrintView trip={data} />}
    </div>
  </div>, document.body);
}
