"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useToasts, dismissToast, Toast, ToastType } from "@/lib/ui/toast_store";
import { CheckCircle2, Info, AlertTriangle, AlertCircle, X } from "lucide-react";

const ICONS: Record<ToastType, React.ElementType> = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: AlertCircle,
};

const ICON_STYLES: Record<ToastType, string> = {
  success:
    "text-emerald-600 bg-emerald-50 border-emerald-200/60",
  info: "text-stone-700 bg-stone-100 border-stone-200",
  warning:
    "text-amber-600 bg-amber-50 border-amber-200/60",
  error:
    "text-rose-600 bg-rose-50 border-rose-200/60",
};

export function ToastContainer() {
  const { t } = useLanguage();
  const toasts = useToasts();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label={t.shared.notifications}
      aria-live="polite"
      className="fixed bottom-[calc(156px+env(safe-area-inset-bottom))] min-[900px]:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2.5 max-w-[calc(100vw-2rem)] w-full pointer-events-none sm:max-w-md"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const { t, language } = useLanguage();
  const Icon = ICONS[toast.type] || Info;
  const iconStyle = ICON_STYLES[toast.type] || ICON_STYLES.info;

  const handleActionClick = async () => {
    if (toast.action?.onClick) {
      try {
        await toast.action.onClick();
      } catch (err) {
        console.error("Toast action execution failed:", err);
      }
    }
    dismissToast(toast.id);
  };

  return (
    <div
      role="status"
      className="pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-xl bg-paper/95 backdrop-blur-md border border-stone-200/80 shadow-xl shadow-stone-900/10 text-stone-900 animate-in fade-in slide-in-from-bottom-3 duration-200 transition-all"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${iconStyle}`}
        >
          <Icon className="w-4 h-4" />
        </div>
        <p className="text-xs sm:text-sm font-medium leading-snug break-words text-stone-800">
          {typeof toast.message === "function" ? toast.message(language) : toast.message}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {toast.action && (
          <button
            type="button"
            onClick={handleActionClick}
            className="min-h-[44px] px-3 py-1.5 text-xs font-semibold rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200/60 transition-colors inline-flex items-center justify-center cursor-pointer shadow-sm"
          >
            {typeof toast.action.label === "function" ? toast.action.label(language) : toast.action.label}
          </button>
        )}
        <button
          type="button"
          onClick={() => dismissToast(toast.id)}
          aria-label={t.shared.dismissNotification}
          className="min-h-[44px] min-w-[44px] p-2 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
