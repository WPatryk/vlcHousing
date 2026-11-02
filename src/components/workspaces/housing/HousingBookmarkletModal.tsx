"use client";

import React, { useState } from "react";
import { generateBookmarkletSnippet } from "@/lib/parsers/listing_url_parser";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Bookmark, Copy, Check, X } from "lucide-react";

interface HousingBookmarkletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HousingBookmarkletModal({ isOpen, onClose }: HousingBookmarkletModalProps) {
  const { t } = useLanguage();
  const [isCopied, setIsCopied] = useState(false);
  const [hasCopyFailed, setHasCopyFailed] = useState(false);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const bookmarkletCode = generateBookmarkletSnippet(
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(bookmarkletCode).then(
      () => {
        setHasCopyFailed(false);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2500);
      },
      () => setHasCopyFailed(true)
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div role="dialog" aria-modal="true" aria-label={t.housing.bookmarkletModalTitle} className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-amber-600" /> {t.housing.bookmarkletModalTitle}
          </h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-stone-600">
          <p>{t.housing.bookmarkletModalSub}</p>

          <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 font-mono text-[11px] text-stone-700 break-all max-h-28 overflow-y-auto shadow-inner">
            {bookmarkletCode}
          </div>

          {hasCopyFailed && <p role="alert" className="text-rose-700">{t.housing.copyFailed}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={handleCopy}
              className="px-4 py-2 min-h-[44px] rounded-full bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
            >
              {isCopied ? <Check className="w-4 h-4 text-sage-400" /> : <Copy className="w-4 h-4" />}
              {isCopied ? t.housing.copied : t.housing.copySnippet}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
