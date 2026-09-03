"use client";

import React, { useState } from "react";
import { Property } from "@/db/schema";
import {
  generateLandlordInquiry,
  generateWhatsAppInquiryUrl,
  InquiryTone,
} from "@/lib/calculators/landlord_inquiry";
import {
  MessageSquareQuote,
  Copy,
  Check,
  ExternalLink,
  X,
  Send,
  ShieldCheck,
  Calendar,
  Sparkles,
} from "lucide-react";

interface InquiryGeneratorModalProps {
  property: Property | null;
  isOpen: boolean;
  onClose: () => void;
  onMarkContacted?: (id: number) => void;
}

export function InquiryGeneratorModal({
  property,
  isOpen,
  onClose,
  onMarkContacted,
}: InquiryGeneratorModalProps) {
  const [tone, setTone] = useState<InquiryTone>("warm_professional");
  const [includePet, setIncludePet] = useState(true);
  const [includeSolvencyDossier, setIncludeSolvencyDossier] = useState(true);
  const [targetMoveInDate, setTargetMoveInDate] = useState("Noviembre 2026");
  const [senderName, setSenderName] = useState<"Patryk" | "Marlena" | "Patryk y Marlena">("Patryk y Marlena");
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (!isOpen || !property) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, property, onClose]);

  if (!isOpen || !property) return null;

  const inquiry = generateLandlordInquiry(
    {
      title: property.title,
      price: property.price,
      neighborhood: property.neighborhood || undefined,
      address: property.address || undefined,
      sourceUrl: property.sourceUrl || undefined,
      agentName: property.agentName || undefined,
      agentPhone: property.agentPhone || undefined,
    },
    {
      tone,
      includePet,
      includeSolvencyDossier,
      targetMoveInDate,
      senderName,
    }
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(inquiry.fullMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleMarkContactedAndClose = () => {
    if (onMarkContacted && property.id) {
      onMarkContacted(property.id);
    }
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-5 my-8">
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <MessageSquareQuote className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-stone-900">
                Spanish Landlord Inquiry Template Generator
              </h3>
              <p className="text-xs text-stone-500 truncate max-w-md font-mono">
                {property.title} • €{property.price}/mo ({property.neighborhood || "Valencia"})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tone Switcher Tabs */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-stone-500 uppercase font-mono tracking-wider">
            Inquiry Tone & Channel
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setTone("warm_professional")}
              className={`py-2 px-3 min-h-[44px] rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                tone === "warm_professional"
                  ? "bg-amber-100 border-amber-300 text-terracotta-800 shadow-xs"
                  : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
              }`}
            >
              🌟 Warm (Idealista / Landlord)
            </button>
            <button
              type="button"
              onClick={() => setTone("formal")}
              className={`py-2 px-3 min-h-[44px] rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                tone === "formal"
                  ? "bg-amber-100 border-amber-300 text-terracotta-800 shadow-xs"
                  : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
              }`}
            >
              🏢 Formal (Real Estate Agency)
            </button>
            <button
              type="button"
              onClick={() => setTone("whatsapp_quick")}
              className={`py-2 px-3 min-h-[44px] rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                tone === "whatsapp_quick"
                  ? "bg-emerald-100 border-emerald-300 text-emerald-800 shadow-xs"
                  : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
              }`}
            >
              💬 WhatsApp Fast Inquiry
            </button>
          </div>
        </div>

        {/* Profile & Customization Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 bg-stone-50/90 rounded-2xl border border-stone-200 text-xs">
          <label className="flex items-center gap-2 font-medium text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSolvencyDossier}
              onChange={(e) => setIncludeSolvencyDossier(e.target.checked)}
              className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500 accent-terracotta-600 w-4 h-4"
            />
            <span>🛡️ Solvency Badges</span>
          </label>

          <label className="flex items-center gap-2 font-medium text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includePet}
              onChange={(e) => setIncludePet(e.target.checked)}
              className="rounded border-stone-300 text-terracotta-600 focus:ring-amber-500 accent-terracotta-600 w-4 h-4"
            />
            <span>🐾 Cat Guarantee</span>
          </label>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-stone-500 font-mono">Move-In:</span>
            <input
              type="text"
              value={targetMoveInDate}
              onChange={(e) => setTargetMoveInDate(e.target.value)}
              className="w-full bg-white border border-stone-300 rounded-xl px-2 py-1 text-xs text-stone-900 font-mono"
            />
          </div>
        </div>

        {/* Generated Spanish Text Output Area */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-[11px] font-mono text-stone-500">
            <span>Subject: <strong className="text-stone-800">{inquiry.subject}</strong></span>
            <span>{inquiry.fullMessage.length} chars • {inquiry.fullMessage.split(/\s+/).length} words</span>
          </div>

          <textarea
            readOnly
            rows={10}
            value={inquiry.fullMessage}
            className="w-full bg-stone-900 text-amber-50 font-mono text-xs rounded-2xl p-4 leading-relaxed focus:outline-hidden border border-stone-800 shadow-inner select-all"
          />
        </div>

        {/* Modal Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-xs transition-colors cursor-pointer border border-amber-300"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Spanish Message</span>
                </>
              )}
            </button>

            <a
              href={inquiry.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Open in WhatsApp</span>
              <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
            </a>
          </div>

          <div className="flex items-center gap-2">
            {onMarkContacted && property.status !== "contacted" && (
              <button
                type="button"
                onClick={handleMarkContactedAndClose}
                className="px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs cursor-pointer"
              >
                Mark as Contacted
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs cursor-pointer shadow-sm"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
