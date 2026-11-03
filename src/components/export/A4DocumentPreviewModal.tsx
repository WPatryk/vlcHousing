"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  calculateA4Scale,
  getNextZoomIn,
  getNextZoomOut,
  formatZoomLabel,
  validateDocumentPreflight,
  DocumentPreflightResult,
  PreflightCheckItem,
  A4_PAGE_WIDTH_PX,
  A4_PAGE_HEIGHT_PX,
} from "@/lib/export/document_preview_helpers";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Printer,
  X,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  FileText,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Info,
} from "lucide-react";

export type ZoomLevel = number | "fit";

export interface A4DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  dossierType?: string;
  data?: any;
  title?: string;
  subtitle?: string;
  authority?: string;
  children?: React.ReactNode;
}

interface PreflightBadgeProps {
  result: DocumentPreflightResult;
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  t: any;
}

function PreflightBadge({
  result,
  isDrawerOpen,
  onToggleDrawer,
  t,
}: PreflightBadgeProps) {
  const isReady = result.isReady;
  const issueCount = result.errors.length + result.warnings.length;

  return (
    <button
      type="button"
      onClick={onToggleDrawer}
      className={`min-h-[44px] px-3.5 py-1.5 rounded-2xl flex items-center gap-2 text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
        isReady
          ? "bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100"
          : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
      }`}
      aria-expanded={isDrawerOpen}
      title={t.documentPreview.toggleChecks}
    >
      {isReady ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
      )}
      <span className="font-mono">
        {isReady
          ? t.documentPreview.preflightReady
          : t.documentPreview.preflightIssues.replace("{count}", String(issueCount))}
      </span>
      {isDrawerOpen ? (
        <ChevronUp className="w-3.5 h-3.5 opacity-60" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 opacity-60" />
      )}
    </button>
  );
}

interface PreflightDrawerProps {
  result: DocumentPreflightResult;
  t: any;
  onClose?: () => void;
}

function PreflightDrawer({ result, t }: PreflightDrawerProps) {
  return (
    <div className="p-4 sm:p-5 bg-white border-b border-stone-200 animate-in slide-in-from-top-2 duration-150 text-xs text-stone-900 space-y-3 print:hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-800" />
          <strong className="font-serif text-sm font-bold text-stone-900">
            {t.documentPreview.preflightDetails}
          </strong>
        </div>
        <div className="flex items-center gap-3 text-stone-500 text-[11px] font-mono">
          <span>
            {t.documentPreview.authority}: <strong className="text-stone-700">{result.statutoryAuthority}</strong>
          </span>
          <span>•</span>
          <span>
            {t.documentPreview.pages}: <strong className="text-stone-700">{result.pagesEstimate}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
        {result.checks.map((c: PreflightCheckItem) => (
          <div
            key={c.id}
            className={`p-3 rounded-xl border flex items-start gap-2.5 ${
              c.passed
                ? "bg-emerald-50/40 border-emerald-200/80 text-emerald-950"
                : c.critical
                ? "bg-rose-50/50 border-rose-200 text-rose-950"
                : "bg-amber-50/50 border-amber-200 text-amber-950"
            }`}
          >
            {c.passed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : c.critical ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-[11px] leading-tight">{c.label}</span>
                <span
                  className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded font-bold ${
                    c.critical
                      ? "bg-rose-100 text-rose-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {c.critical
                    ? t.documentPreview.criticalRequired
                    : t.documentPreview.recommendation}
                </span>
              </div>
              <p className="text-[11px] text-stone-600 mt-1 leading-snug font-sans">
                {c.hint}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ZoomToolbarProps {
  zoom: ZoomLevel;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleFit: () => void;
  onReset100: () => void;
  scalePercentLabel: string;
  t: any;
}

function ZoomToolbar({
  zoom,
  onZoomIn,
  onZoomOut,
  onToggleFit,
  onReset100,
  scalePercentLabel,
  t,
}: ZoomToolbarProps) {
  const isFit = zoom === "fit";

  return (
    <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-2xl border border-stone-200 shrink-0">
      <button
        type="button"
        onClick={onZoomOut}
        title={t.documentPreview.zoomOut}
        aria-label={t.documentPreview.zoomOut}
        className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-stone-200 flex items-center justify-center text-stone-700 active:scale-95 transition-all cursor-pointer"
      >
        <ZoomOut className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={onReset100}
        title={t.documentPreview.actualSize}
        className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl hover:bg-stone-200 text-xs font-mono font-bold text-stone-800 flex items-center justify-center transition-all cursor-pointer"
      >
        {scalePercentLabel}
      </button>

      <button
        type="button"
        onClick={onZoomIn}
        title={t.documentPreview.zoomIn}
        aria-label={t.documentPreview.zoomIn}
        className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-stone-200 flex items-center justify-center text-stone-700 active:scale-95 transition-all cursor-pointer"
      >
        <ZoomIn className="w-4 h-4" />
      </button>

      <div className="h-4 w-px bg-stone-300 mx-0.5" />

      <button
        type="button"
        onClick={onToggleFit}
        title={t.documentPreview.fitWidth}
        aria-label={t.documentPreview.fitWidth}
        className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
          isFit
            ? "bg-amber-800 text-white shadow-2xs"
            : "hover:bg-stone-200 text-stone-700"
        }`}
      >
        <Maximize2 className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t.documentPreview.fitWidth}</span>
      </button>
    </div>
  );
}

export function A4DocumentPreviewModal({
  isOpen,
  onClose,
  dossierType = "solvency",
  data,
  title,
  subtitle,
  children,
}: A4DocumentPreviewModalProps) {
  const { t, language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [zoom, setZoom] = useState<ZoomLevel>("fit");
  const [containerWidth, setContainerWidth] = useState<number>(850);
  const [isPreflightDrawerOpen, setIsPreflightDrawerOpen] = useState<boolean>(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const updateContainerWidth = useCallback(() => {
    if (scrollContainerRef.current) {
      setContainerWidth(scrollContainerRef.current.clientWidth);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updateContainerWidth();
    const handleResize = () => updateContainerWidth();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen, updateContainerWidth]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const preflightResult: DocumentPreflightResult = validateDocumentPreflight(
    dossierType,
    data,
    language
  );

  const displayTitle = title || preflightResult.dossierTitle;
  const displaySubtitle = subtitle || t.documentPreview.modalSubtitle;
  const scale = calculateA4Scale(containerWidth, zoom);
  const zoomLabel = zoom === "fit" ? t.documentPreview.fitShort : formatZoomLabel(zoom);

  const handleZoomIn = () => setZoom(getNextZoomIn(zoom));
  const handleZoomOut = () => setZoom(getNextZoomOut(zoom));
  const handleToggleFit = () => setZoom((curr: ZoomLevel) => (curr === "fit" ? 1.0 : "fit"));
  const handleReset100 = () => setZoom(1.0);

  const scaledWidth = Math.round(A4_PAGE_WIDTH_PX * scale);
  const scaledHeight = Math.round(A4_PAGE_HEIGHT_PX * scale);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.documentPreview.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="trip-document-dialog fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-stone-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150 print:p-0 print:bg-white print:static"
    >
      <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col h-[94vh] max-h-[96vh] text-stone-900 print:border-none print:shadow-none print:p-0 print:m-0 print:h-auto print:max-h-none print:w-full">
        {/* Header Toolbar */}
        <div className="p-3 sm:p-4 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          {/* Title & Document Badge */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-900 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-serif font-bold text-stone-900">
                  {displayTitle}
                </h3>
                <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
                  {t.documentPreview.paperSize}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                {displaySubtitle}
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {/* Pre-flight status badge */}
            <PreflightBadge
              result={preflightResult}
              isDrawerOpen={isPreflightDrawerOpen}
              onToggleDrawer={() => setIsPreflightDrawerOpen(!isPreflightDrawerOpen)}
              t={t}
            />

            {/* Zoom Controls */}
            <ZoomToolbar
              zoom={zoom}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onToggleFit={handleToggleFit}
              onReset100={handleReset100}
              scalePercentLabel={zoomLabel}
              t={t}
            />

            {/* Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-2xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden md:inline">{t.documentPreview.printNow}</span>
              <span className="md:hidden">{t.documentPreview.printShort}</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 cursor-pointer shadow-2xs transition-colors shrink-0"
              aria-label={t.documentPreview.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Collapsible Pre-flight Verification Drawer */}
        {isPreflightDrawerOpen && (
          <PreflightDrawer
            result={preflightResult}
            t={t}
            onClose={() => setIsPreflightDrawerOpen(false)}
          />
        )}

        {/* Scaled Sheet Canvas Viewport */}
        <div
          ref={scrollContainerRef}
          className="flex-1 bg-stone-200/70 p-4 sm:p-8 overflow-auto flex items-start justify-center print:p-0 print:bg-white print:overflow-visible"
        >
          <div
            className="print:w-full print:m-0 print:p-0 transition-transform duration-100 ease-out origin-top flex flex-col items-center justify-start"
            style={{
              width: `${scaledWidth}px`,
              minHeight: `${scaledHeight}px`,
            }}
          >
            {/* The A4 Sheet Simulator with 794px width */}
            <div
              className="a4-sheet bg-white rounded-xl shadow-2xl border border-stone-300 text-stone-900 origin-top overflow-hidden print:shadow-none print:border-none print:rounded-none print:w-full print:p-0"
              style={{
                width: `${A4_PAGE_WIDTH_PX}px`,
                minHeight: `${A4_PAGE_HEIGHT_PX}px`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
