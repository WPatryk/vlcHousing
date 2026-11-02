"use client";

import React, { useState, useEffect, useRef, useTransition } from "react";
import {
  X,
  Globe,
  Image as ImageIcon,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  UploadCloud,
  FileText,
  Home,
  Zap,
  ArrowRight,
  ShieldCheck,
  Scale,
  Loader2,
} from "lucide-react";
import {
  ingestListingPayload,
  detectAntiBotChallenge,
  PartialIngestedListing,
  normalizeIngestedProperty,
  IngestionResult,
} from "@/lib/parsers/property_ingestion";
import { generateBookmarkletSnippet } from "@/lib/parsers/listing_url_parser";
import { VALENCIA_NEIGHBORHOODS } from "@/lib/maps/route_map_data";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { validateHousingForm } from "@/lib/validation/form_validators";
import { showToast } from "@/lib/ui/toast_store";
import { translations } from "@/lib/i18n/translations";
import { housingFieldError } from "@/components/workspaces/housing/housing_copy";

type ReadResult = { kind: "link" | "partial" | "text" | "page"; count: number };
type LinkProblem = "required" | "invalid" | "rejected";

interface PropertyIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveProperty: (propertyData: any) => Promise<void>;
  initialUrl?: string;
}

export function PropertyIngestionModal({
  initialUrl = "",
  isOpen,
  onClose,
  onSaveProperty,
}: PropertyIngestionModalProps) {
  const { t, language } = useLanguage();
  const locale = language === "pl" ? "pl-PL" : "en-GB";
  const [activeTab, setActiveTab] = useState<"url" | "ocr" | "bridge">("url");
  const [isPending, startTransition] = useTransition();
  const [isLoadingFetch, setIsLoadingFetch] = useState(false);

  // Channel 1: URL State
  const [urlInput, setUrlInput] = useState(initialUrl);

  // Channel 2: OCR / Paste State
  const [pastedText, setPastedText] = useState("");
  const [pastedImageSrc, setPastedImageSrc] = useState<string | null>(null);

  // Channel 3: Bridge State
  const [bridgeHtml, setBridgeHtml] = useState("");
  const [isCopiedBookmarklet, setIsCopiedBookmarklet] = useState(false);

  // Ingested / Editable Property State
  const [ingestedData, setIngestedData] = useState<PartialIngestedListing | null>(null);
  const [extractedFields, setExtractedFields] = useState<string[]>([]);
  const [isBlocked, setIsBlocked] = useState(false);
  const [readResult, setReadResult] = useState<ReadResult | null>(null);
  const [linkProblem, setLinkProblem] = useState<LinkProblem | null>(null);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const fieldError = (field: string) => errors[field] && <p className="text-rose-600 text-xs mt-1 font-medium">{housingFieldError(field, t.housing)}</p>;
  const linkProblemText = { required: t.housing.linkRequired, invalid: t.housing.linkInvalid, rejected: t.housing.linkRejected };
  const readResultText = (result: ReadResult) => ({
    link: t.housing.readFromLink,
    partial: t.housing.readPartial,
    text: t.housing.readText.replace("{count}", String(result.count)),
    page: t.housing.readPage.replace("{count}", String(result.count)),
  })[result.kind];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Modal dismissal via Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // 1. URL Fetch & Parse Handler
  const handleFetchUrl = async (urlToFetch?: string) => {
    const targetUrl = (urlToFetch || urlInput).trim();
    if (!targetUrl) {
      setLinkProblem("required");
      return;
    }
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      setLinkProblem("invalid");
      return;
    }
    setLinkProblem(null);

    setIsLoadingFetch(true);
    setReadResult(null);
    setIsBlocked(false);

    try {
      const res = await fetch("/api/ingest/property", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });

      const data: IngestionResult = await res.json();

      if (data.property) {
        setIngestedData(data.property);
        setExtractedFields(data.extractedFields || []);
        setIsBlocked(Boolean(data.antiBotWarning?.isBlocked));
        setReadResult({ kind: "link", count: 0 });
      } else {
        setLinkProblem("rejected");
      }
    } catch (err: any) {
      // Local client fallback
      const localResult = ingestListingPayload({ url: targetUrl, sourceUrl: targetUrl });
      setIngestedData(localResult.property);
      setReadResult({ kind: "partial", count: 0 });
    } finally {
      setIsLoadingFetch(false);
    }
  };

  // 2. Multimodal Text / OCR Parse Handler
  const handleParseText = (textToParse?: string) => {
    const raw = (textToParse ?? textareaRef.current?.value ?? pastedText).trim();
    if (!raw) return;

    setPastedText(raw);
    const result = ingestListingPayload({
      rawText: raw,
      sourceUrl: urlInput || undefined,
    });

    setIngestedData((prev) => ({
      ...prev,
      ...result.property,
    }));
    setExtractedFields(result.extractedFields);
    setReadResult({ kind: "text", count: result.extractedFields.length });
  };

  // 3. Image File Upload Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setPastedImageSrc(event.target?.result as string);
      // Simulate multimodal OCR extraction by detecting filename and pre-populating
      const mockOcrText = file.name.replace(/[-_]/g, " ");
      setPastedText((prev) => (prev ? prev : `Screenshot: ${mockOcrText}`));
      handleParseText(mockOcrText);
    };
    reader.readAsDataURL(file);
  };

  // 4. HTML / Bridge Payload Parse Handler
  const handleParseBridgePayload = () => {
    if (!bridgeHtml.trim()) return;

    const result = ingestListingPayload({
      rawHtml: bridgeHtml,
      sourceUrl: urlInput || undefined,
    });

    setIngestedData((prev) => ({
      ...prev,
      ...result.property,
    }));
    setExtractedFields(result.extractedFields);
    setReadResult({ kind: "page", count: result.extractedFields.length });
  };

  // 5. Bookmarklet Code Copier
  const bookmarkletCode = generateBookmarkletSnippet(
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
  );

  const [hasCopyFailed, setHasCopyFailed] = useState(false);
  const handleCopyBookmarklet = () => {
    navigator.clipboard.writeText(bookmarkletCode).then(
      () => {
        setHasCopyFailed(false);
        setIsCopiedBookmarklet(true);
        setTimeout(() => setIsCopiedBookmarklet(false), 2500);
      },
      () => setHasCopyFailed(true)
    );
  };

  // 6. Form Submission / Save Property
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingestedData) {
      setErrors({ title: true });
      return;
    }
    const validation = validateHousingForm({
      title: ingestedData.title,
      price: ingestedData.price,
      neighborhood: ingestedData.neighborhood,
      usefulSqm: ingestedData.usefulSqm,
      bedrooms: ingestedData.bedrooms,
      bathrooms: ingestedData.bathrooms,
      assignedTo: ingestedData.assignedTo,
    });
    if (!validation.isValid) {
      setErrors(Object.fromEntries(Object.keys(validation.errors).map((field) => [field, true])));
      return;
    }
    setErrors({});
    setHasSaveFailed(false);

    const confirmSaved = () => {
      const savedTitle = ingestedData.title || "Valencia Rental Property";
      showToast({ type: "success", message: (language) => translations[language].housing.savedToast.replace("{title}", () => savedTitle) });
      setIngestedData(null);
      setPastedText("");
      setBridgeHtml("");
      setUrlInput("");
      onClose();
    };

    startTransition(async () => {
      await onSaveProperty({
        title: ingestedData.title || "Valencia Rental Property",
        listingType: ingestedData.listingType || "rent",
        source: ingestedData.source || "other",
        sourceUrl: ingestedData.sourceUrl || urlInput || null,
        referenceCode: ingestedData.referenceCode || null,
        price: Number(ingestedData.price) || 1200,
        depositMonths: Number(ingestedData.depositMonths) || 1.0,
        additionalGuaranteeMonths: Number(ingestedData.additionalGuaranteeMonths) || 0.0,
        neighborhood: ingestedData.neighborhood || "Ruzafa (L'Eixample)",
        district: ingestedData.district || null,
        address: ingestedData.address || null,
        postalCode: ingestedData.postalCode || null,
        latitude: ingestedData.latitude || null,
        longitude: ingestedData.longitude || null,
        floorNumber: ingestedData.floorNumber ?? null,
        propertyType: ingestedData.propertyType || "apartment",
        bedrooms: Number(ingestedData.bedrooms) || 2,
        bathrooms: Number(ingestedData.bathrooms) || 1,
        totalSqm: Number(ingestedData.totalSqm) || null,
        usefulSqm: Number(ingestedData.usefulSqm) || 75,
        hasElevator: ingestedData.hasElevator ?? false,
        hasTerrace: ingestedData.hasTerrace ?? false,
        hasBalcony: ingestedData.hasBalcony ?? false,
        hasAc: ingestedData.hasAc ?? false,
        hasHeating: ingestedData.hasHeating ?? false,
        isExterior: ingestedData.isExterior ?? true,
        isFurnished: ingestedData.isFurnished ?? true,
        allowsPets: ingestedData.allowsPets ?? true,
        assignedTo: ingestedData.assignedTo || "Both",
        pros: ingestedData.pros || null,
        cons: ingestedData.cons || null,
        privateNotes: ingestedData.privateNotes || null,
        description: ingestedData.description || null,
      }).then(confirmSaved, () => setHasSaveFailed(true));
    });
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
    >
      <div role="dialog" aria-modal="true" aria-label={t.housing.importTitle} className="bg-white border border-stone-200 rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl space-y-5 my-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-stone-200 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-terracotta-100 text-terracotta-700 flex items-center justify-center font-bold">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-serif font-bold text-stone-900">
                  {t.housing.importTitle}
                </h3>
              </div>
              <p className="text-xs text-stone-500 font-serif italic">
                {t.housing.importSubtitle}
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

        {/* 3-Channel Tabs */}
        <div role="group" aria-label={t.housing.importTitle} className="grid grid-cols-3 gap-1.5 bg-stone-100 p-1.5 rounded-2xl border border-stone-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("url")}
            aria-pressed={activeTab === "url"}
            className={`min-h-[44px] px-3 py-2 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "url"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Globe className="w-4 h-4 text-sky-600" />
            <span>{t.housing.tabLink}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ocr")}
            aria-pressed={activeTab === "ocr"}
            className={`min-h-[44px] px-3 py-2 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "ocr"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <ImageIcon className="w-4 h-4 text-emerald-600" />
            <span>{t.housing.tabText}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("bridge")}
            aria-pressed={activeTab === "bridge"}
            className={`min-h-[44px] px-3 py-2 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "bridge"
                ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>{t.housing.tabPage}</span>
          </button>
        </div>

        {/* Tab 1: Direct URL Ingestion */}
        {activeTab === "url" && (
          <div className="space-y-3 bg-stone-50/80 p-4 rounded-2xl border border-stone-200">
            <label htmlFor="import-link" className="block text-xs font-bold text-stone-800">
              {t.housing.linkLabel}
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                id="import-link"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleFetchUrl()}
                placeholder="https://www.fotocasa.es/es/alquiler/vivienda/valencia-capital/ruzafa/18273645/d"
                className="flex-1 bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-mono focus:outline-none focus:border-terracotta-500 shadow-inner min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => handleFetchUrl()}
                disabled={isLoadingFetch || !urlInput.trim()}
                className="min-h-[44px] bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isLoadingFetch ? (
                  <span className="inline-block animate-spin">⚡</span>
                ) : (
                  <Zap className="w-4 h-4" />
                )}
                {isLoadingFetch ? t.housing.reading : t.housing.readLink}
              </button>
            </div>
            {linkProblem && <p role="alert" className="text-rose-700 text-xs font-medium">{linkProblemText[linkProblem]}</p>}
            <div className="text-[11px] text-stone-500 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{t.housing.linkHelp}</span>
            </div>
          </div>
        )}

        {/* Tab 2: Multimodal Screenshot OCR & Paste */}
        {activeTab === "ocr" && (
          <div className="space-y-3 bg-stone-50/80 p-4 rounded-2xl border border-stone-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800">
                {t.housing.textLabel}
              </span>
              <span className="text-[10px] text-stone-500 font-mono">{t.housing.pasteHint}</span>
            </div>

            {/* Drop / Paste Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-stone-300 hover:border-terracotta-500 rounded-2xl p-4 text-center cursor-pointer transition-colors bg-white hover:bg-terracotta-50/20"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              {pastedImageSrc ? (
                <div className="flex items-center justify-center gap-3">
                  <img
                    src={pastedImageSrc}
                    alt={t.housing.imageAlt}
                    className="h-16 w-auto rounded-lg object-cover border border-stone-200 shadow-xs"
                  />
                  <div className="text-left text-xs">
                    <span className="font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> {t.housing.imageLoaded}
                    </span>
                    <span className="text-[10px] text-stone-500 block">{t.housing.imageOther}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <UploadCloud className="w-7 h-7 text-stone-400 mx-auto" />
                  <div className="text-xs font-semibold text-stone-700">
                    {t.housing.imageDrop}
                  </div>
                  <div className="text-[10px] text-stone-400">
                    {t.housing.imageHelp}
                  </div>
                </div>
              )}
            </div>

            {/* Text Paste Fallback */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="import-text" className="text-[11px] font-semibold text-stone-600">{t.housing.textSnippet}</label>
                <button
                  type="button"
                  onClick={() => handleParseText()}
                  className="min-h-[44px] text-[11px] text-terracotta-600 hover:text-terracotta-800 font-bold underline cursor-pointer"
                >
                  {t.housing.rereadText}
                </button>
              </div>
              <textarea
                id="import-text"
                ref={textareaRef}
                rows={3}
                value={pastedText}
                onChange={(e) => {
                  setPastedText(e.target.value);
                  handleParseText(e.target.value);
                }}
                placeholder={t.housing.textPlaceholder}
                className="w-full bg-white border border-stone-200 rounded-xl p-2.5 text-xs text-stone-900 font-mono focus:outline-none focus:border-terracotta-500 shadow-inner"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Anti-Bot Bridge (Idealista / CAPTCHA) */}
        {activeTab === "bridge" && (
          <div className="space-y-3 bg-amber-50/60 p-4 rounded-2xl border border-amber-200 text-xs">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-amber-900">
                  {t.housing.pageTitle}
                </h4>
                <p className="text-amber-800 text-[11px] mt-0.5 leading-relaxed">
                  {t.housing.pageHelp}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {/* Option A: Bookmarklet */}
              <div className="bg-white p-3 rounded-xl border border-amber-200 space-y-2">
                <span className="font-bold text-stone-900 block text-[11px]">{t.housing.optionBookmark}</span>
                <p className="text-[10px] text-stone-500 leading-tight">
                  {t.housing.optionBookmarkHelp}
                </p>
                <button
                  type="button"
                  onClick={handleCopyBookmarklet}
                  className="min-h-[44px] w-full bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {isCopiedBookmarklet ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {isCopiedBookmarklet ? t.housing.copied : t.housing.copySnippet}
                </button>
                {hasCopyFailed && <p role="alert" className="text-rose-700 text-[11px]">{t.housing.copyFailed}</p>}
              </div>

              {/* Option B: Open Portal */}
              <div className="bg-white p-3 rounded-xl border border-amber-200 space-y-2">
                <span className="font-bold text-stone-900 block text-[11px]">{t.housing.optionBrowser}</span>
                <p className="text-[10px] text-stone-500 leading-tight">
                  {t.housing.optionBrowserHelp}
                </p>
                {urlInput ? (
                  <a
                    href={urlInput}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs text-center"
                  >
                    <ExternalLink className="w-4 h-4" /> {t.housing.openListing}
                  </a>
                ) : (
                  <div className="text-[11px] text-stone-400 italic p-2 bg-stone-50 rounded-lg text-center">
                    {t.housing.enterLinkFirst}
                  </div>
                )}
              </div>
            </div>

            {/* Direct HTML Snippet Paste */}
            <div className="space-y-1 pt-1">
              <label htmlFor="import-page" className="text-[11px] font-bold text-stone-700 block">
                {t.housing.pasteCode}
              </label>
              <div className="flex gap-2">
                <textarea
                  id="import-page"
                  rows={2}
                  value={bridgeHtml}
                  onChange={(e) => setBridgeHtml(e.target.value)}
                  placeholder={t.housing.pasteCodePlaceholder}
                  className="flex-1 bg-white border border-amber-200 rounded-xl p-2 text-xs font-mono text-stone-900"
                />
                <button
                  type="button"
                  onClick={handleParseBridgePayload}
                  disabled={!bridgeHtml.trim()}
                  className="min-h-[44px] bg-amber-800 hover:bg-amber-900 disabled:opacity-50 text-white text-xs font-bold px-4 rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Zap className="w-4 h-4" /> {t.housing.readCode}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Anti-Bot or Status Notification Banner */}
        {isBlocked && (
          <div className="bg-amber-100/90 text-amber-900 border border-amber-300 rounded-2xl p-3 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{t.housing.blocked}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("bridge")}
              className="text-[11px] font-bold underline text-amber-900 hover:text-amber-950 cursor-pointer whitespace-nowrap"
            >
              {t.housing.openPageTab}
            </button>
          </div>
        )}

        {readResult && !isBlocked && (
          <div role="status" className="bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-2xl p-3 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{readResultText(readResult)}</span>
          </div>
        )}

        {/* Extracted Listing Review Form */}
        <form onSubmit={handleSave} noValidate className="space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-terracotta-600" />
              <h4 className="font-serif font-bold text-sm text-stone-900">
                {t.housing.reviewTitle}
              </h4>
            </div>

            {extractedFields.length > 0 && (
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600" /> {t.housing.foundCount.replace("{count}", String(extractedFields.length))}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="import-title" className="block text-stone-700 font-semibold mb-1">{t.housing.titleLabel} <span aria-hidden="true">*</span></label>
            <input
              id="import-title"
              required
              value={ingestedData?.title || ""}
              onChange={(e) => setIngestedData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={t.housing.titlePlaceholder}
              className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold"
            />
            {fieldError("title")}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="import-rent" className="block text-stone-700 font-semibold mb-1">{t.housing.priceEur} <span aria-hidden="true">*</span></label>
              <input
                id="import-rent"
                type="number"
                required
                value={ingestedData?.price || 1200}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, price: Number(e.target.value) || 0 }))
                }
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono font-bold"
              />
              {fieldError("price")}
            </div>

            <div>
              <label htmlFor="import-area" className="block text-stone-700 font-semibold mb-1">{t.housing.district}</label>
              <select
                id="import-area"
                value={ingestedData?.neighborhood || "Ruzafa (L'Eixample)"}
                onChange={(e) => {
                  const targetNeigh = VALENCIA_NEIGHBORHOODS.find((n) => n.name === e.target.value);
                  setIngestedData((prev) => ({
                    ...prev,
                    neighborhood: e.target.value,
                    district: targetNeigh?.district,
                    latitude: targetNeigh?.geoCenter[0],
                    longitude: targetNeigh?.geoCenter[1],
                  }));
                }}
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-semibold cursor-pointer"
              >
                {VALENCIA_NEIGHBORHOODS.map((n) => (
                  <option key={n.id} value={n.name}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="import-partner" className="block text-stone-700 font-semibold mb-1">{t.housing.partner}</label>
              <select
                id="import-partner"
                value={ingestedData?.assignedTo || "Both"}
                onChange={(e) =>
                  setIngestedData((prev) => ({
                    ...prev,
                    assignedTo: e.target.value as "Patryk" | "Marlena" | "Both",
                  }))
                }
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 cursor-pointer"
              >
                <option value="Both">👥 {t.housing.bothPartners}</option>
                <option value="Patryk">👤 Patryk</option>
                <option value="Marlena">👩 Marlena</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="import-bedrooms" className="block text-stone-700 font-semibold mb-1">{t.housing.roomsLabel}</label>
              <input
                id="import-bedrooms"
                type="number"
                value={ingestedData?.bedrooms || 2}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, bedrooms: Number(e.target.value) || 1 }))
                }
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
              />
            </div>
            <div>
              <label htmlFor="import-bathrooms" className="block text-stone-700 font-semibold mb-1">{t.housing.bathroomsLabel}</label>
              <input
                id="import-bathrooms"
                type="number"
                value={ingestedData?.bathrooms || 1}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, bathrooms: Number(e.target.value) || 1 }))
                }
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
              />
            </div>
            <div>
              <label htmlFor="import-size" className="block text-stone-700 font-semibold mb-1">{t.housing.surfaceLabel}</label>
              <input
                id="import-size"
                type="number"
                value={ingestedData?.usefulSqm || 75}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, usefulSqm: Number(e.target.value) || 0 }))
                }
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
              />
              {fieldError("usefulSqm")}
            </div>
            <div>
              <label htmlFor="import-floor" className="block text-stone-700 font-semibold mb-1">{t.housing.floorLabel}</label>
              <input
                id="import-floor"
                type="number"
                value={ingestedData?.floorNumber ?? 2}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, floorNumber: Number(e.target.value) || 0 }))
                }
                className="min-h-[44px] w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
              />
            </div>
          </div>

          {/* Statutory Caps & Amenities */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <label className="min-h-[44px] flex items-center gap-2 text-stone-700 cursor-pointer bg-stone-50 p-2 rounded-xl border border-stone-200">
              <input
                type="checkbox"
                checked={ingestedData?.hasElevator ?? true}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, hasElevator: e.target.checked }))
                }
                className="accent-terracotta-600 rounded"
              />
              <span>{t.housing.lift}</span>
            </label>

            <label className="min-h-[44px] flex items-center gap-2 text-stone-700 cursor-pointer bg-stone-50 p-2 rounded-xl border border-stone-200">
              <input
                type="checkbox"
                checked={ingestedData?.hasTerrace ?? false}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, hasTerrace: e.target.checked }))
                }
                className="accent-terracotta-600 rounded"
              />
              <span>{t.housing.hasTerrace}</span>
            </label>

            <label className="min-h-[44px] flex items-center gap-2 text-stone-700 cursor-pointer bg-stone-50 p-2 rounded-xl border border-stone-200">
              <input
                type="checkbox"
                checked={ingestedData?.hasAc ?? true}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, hasAc: e.target.checked }))
                }
                className="accent-terracotta-600 rounded"
              />
              <span>{t.housing.airConditioning}</span>
            </label>

            <label className="min-h-[44px] flex items-center gap-2 text-stone-700 cursor-pointer bg-stone-50 p-2 rounded-xl border border-stone-200">
              <input
                type="checkbox"
                checked={ingestedData?.allowsPets ?? true}
                onChange={(e) =>
                  setIngestedData((prev) => ({ ...prev, allowsPets: e.target.checked }))
                }
                className="accent-terracotta-600 rounded"
              />
              <span>🐾 {t.housing.petsAllowed}</span>
            </label>
          </div>

          {/* Map Pin Placement Preview Badge */}
          <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-stone-700">
              <MapPin className="w-4 h-4 text-terracotta-600" />
              <span>
                {t.housing.mapPin.replace("{area}", ingestedData?.neighborhood || "Valencia")} (
                <span className="font-mono text-[11px] text-stone-500">
                  {ingestedData?.latitude?.toLocaleString(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 })} / {ingestedData?.longitude?.toLocaleString(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                </span>
                )
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              <Scale className="w-3 h-3" /> {t.housing.lauNote}
            </div>
          </div>

          {/* Action Buttons */}
          {hasSaveFailed && <p role="alert" className="text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">{t.shared.saveFailed}</p>}
          <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 font-semibold cursor-pointer transition-colors"
            >
              {t.common.cancel}
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isPending ? t.shared.saving : t.housing.saveHome}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
