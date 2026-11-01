"use client";

import React, { useState } from "react";
import { WarsawApartmentItem } from "@/db/schema";
import {
  HandoverProtocolDetails,
  generateHandoverProtocolText,
} from "@/lib/calculators/warsaw_inventory";
import { ProtokolZdawczoOdbiorczyPrintView } from "@/components/handover/ProtokolZdawczoOdbiorczyPrintView";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { Printer, Copy, Check, Edit2, X } from "lucide-react";

export interface HandoverProtocolModalProps {
  isOpen: boolean;
  onClose: () => void;
  details: HandoverProtocolDetails;
  onChangeDetails: (details: HandoverProtocolDetails) => void;
  items: WarsawApartmentItem[];
}

export function HandoverProtocolModal({
  isOpen,
  onClose,
  details,
  onChangeDetails,
  items,
}: HandoverProtocolModalProps) {
  const { t, language } = useLanguage();
  const [protocolTab, setProtocolTab] = useState<"preview" | "config">("preview");
  const [hasCopyError, setHasCopyError] = useState(false);
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (!isOpen) { setHasCopyError(false); return; }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const protocolText = generateHandoverProtocolText(details, items);

  const handleCopy = async () => {
    setHasCopyError(false);
    try {
      await navigator.clipboard.writeText(protocolText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { setHasCopyError(true); }
  };

  const updateField = (field: keyof HandoverProtocolDetails, value: any) => {
    onChangeDetails({ ...details, [field]: value });
  };

  return (
    <div
      data-testid="handover-protocol-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={t.handoverUI.document}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150 print:p-0 print:bg-white print:static"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-4xl w-full p-4 sm:p-7 shadow-2xl space-y-4 my-4 max-h-[92vh] overflow-y-auto print:border-none print:shadow-none print:p-0 print:m-0 print:max-h-none">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-stone-900">{t.warsawHandover.protocolModalTitle}</h3>
              <p className="text-[11px] text-stone-500">{t.warsawHandover.protocolModalSub}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-stone-100 p-1 rounded-xl flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setProtocolTab("preview")}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${protocolTab === "preview" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600 hover:text-stone-900"}`}
              >
                {t.warsawHandover.tabPreview}
              </button>
              <button
                type="button"
                onClick={() => setProtocolTab("config")}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${protocolTab === "config" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600 hover:text-stone-900"}`}
              >
                {t.warsawHandover.tabConfig}
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all shadow-2xs min-h-[44px]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-sage-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? t.common.copied : t.warsawHandover.copyProtocolText}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="bg-amber-800 hover:bg-amber-900 text-white px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all min-h-[44px]"
            >
              <Printer className="w-4 h-4" /> {t.warsawHandover.printProtocol}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {hasCopyError && <p role="alert" className="text-xs text-rose-700 print:hidden">{t.handoverUI.copyFailed}</p>}
        {/* Tab 1: Configuration Form */}
        {protocolTab === "config" && (
          <div className="space-y-4 bg-stone-50 p-5 rounded-2xl border border-stone-200 text-xs print:hidden shadow-inner">
            <div className="font-serif font-bold text-stone-900 flex items-center gap-1.5 text-sm border-b border-stone-200 pb-2">
              <Edit2 className="w-4 h-4 text-amber-800" />
              {t.handoverUI.config}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {t.handoverUI.type}
                </label>
                <select
                  value={details.protocolType || "handover_to_tenant"}
                  onChange={(e) => updateField("protocolType", e.target.value)}
                  className="min-h-[44px] w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs font-medium"
                >
                  <option value="handover_to_tenant">{t.handoverUI.toTenant}</option>
                  <option value="return_from_tenant">{t.handoverUI.fromTenant}</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-stone-700 font-semibold mb-1">
                  {t.handoverUI.address}
                </label>
                <input
                  type="text"
                  value={details.propertyAddress}
                  onChange={(e) => updateField("propertyAddress", e.target.value)}
                  className="min-h-[44px] w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
              {/* Landlord Card */}
              <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-2 shadow-2xs">
                <div className="font-bold text-stone-900">{t.warsawHandover.landlordDetails}</div>
                <input
                  type="text"
                  aria-label={t.handoverUI.name}
                  placeholder={t.handoverUI.name}
                  value={details.landlordName}
                  onChange={(e) => updateField("landlordName", e.target.value)}
                  className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    aria-label={t.handoverUI.identity}
                  placeholder={t.handoverUI.identity}
                    value={details.landlordId || ""}
                    onChange={(e) => updateField("landlordId", e.target.value)}
                    className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                  <input
                    type="text"
                    aria-label={t.handoverUI.phone}
                  placeholder={t.handoverUI.phone}
                    value={details.landlordPhone || ""}
                    onChange={(e) => updateField("landlordPhone", e.target.value)}
                    className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                </div>
              </div>

              {/* Tenant Card */}
              <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-2 shadow-2xs">
                <div className="font-bold text-stone-900">{t.warsawHandover.tenantDetails}</div>
                <input
                  type="text"
                  aria-label={t.handoverUI.name}
                  placeholder={t.handoverUI.name}
                  value={details.tenantName}
                  onChange={(e) => updateField("tenantName", e.target.value)}
                  className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    aria-label={t.handoverUI.identity}
                  placeholder={t.handoverUI.identity}
                    value={details.tenantId || ""}
                    onChange={(e) => updateField("tenantId", e.target.value)}
                    className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                  <input
                    type="text"
                    aria-label={t.handoverUI.phone}
                  placeholder={t.handoverUI.phone}
                    value={details.tenantPhone || ""}
                    onChange={(e) => updateField("tenantPhone", e.target.value)}
                    className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                {t.handoverUI.remarks}
              </label>
              <textarea
                rows={2}
                value={details.generalNotes || ""}
                onChange={(e) => updateField("generalNotes", e.target.value)}
                className="min-h-[44px] w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs"
              />
            </div>
          </div>
        )}

        {/* Tab 2: Document View */}
        <div className={`${protocolTab !== "preview" ? "hidden print:block" : "block"}`}>
          <ProtokolZdawczoOdbiorczyPrintView details={details} items={items} />
        </div>
      </div>
    </div>
  );
}
