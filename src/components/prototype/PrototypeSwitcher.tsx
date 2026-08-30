"use client";

import React, { useEffect, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export interface VariantOption {
  key: string;
  name: string;
  badge: string;
}

export const PROTOTYPE_VARIANTS: VariantOption[] = [
  { key: "A", name: "Executive Hub", badge: "Dark Split-Pane Workbench" },
  { key: "B", name: "Editorial Atelier", badge: "Warm Linen Light Mode" },
  { key: "C", name: "Journey Canvas", badge: "Map-First Kanban Flow" },
];

interface PrototypeSwitcherProps {
  currentVariant: string;
  onVariantChange?: (variant: string) => void;
}

export function PrototypeSwitcher({ currentVariant, onVariantChange }: PrototypeSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentIndex = PROTOTYPE_VARIANTS.findIndex(
    (v) => v.key.toUpperCase() === currentVariant.toUpperCase()
  );
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const activeVariant = PROTOTYPE_VARIANTS[safeIndex];

  const setVariant = (newKey: string) => {
    if (onVariantChange) {
      onVariantChange(newKey);
    }
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("variant", newKey);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const cyclePrev = () => {
    const prevIndex = (safeIndex - 1 + PROTOTYPE_VARIANTS.length) % PROTOTYPE_VARIANTS.length;
    setVariant(PROTOTYPE_VARIANTS[prevIndex].key);
  };

  const cycleNext = () => {
    const nextIndex = (safeIndex + 1) % PROTOTYPE_VARIANTS.length;
    setVariant(PROTOTYPE_VARIANTS[nextIndex].key);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowLeft" && e.altKey) {
        e.preventDefault();
        cyclePrev();
      } else if (e.key === "ArrowRight" && e.altKey) {
        e.preventDefault();
        cycleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [safeIndex]);

  return (
    <aside
      aria-label="UI Prototype Switcher"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 p-1.5 rounded-full bg-stone-950/95 border border-stone-700/80 shadow-2xl backdrop-blur-2xl text-stone-100 ring-1 ring-white/10"
    >
      <div className="flex items-center gap-2 pl-3 pr-2 py-1 text-xs font-semibold text-stone-400 border-r border-stone-800">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
        <span className="text-[11px] uppercase tracking-wider text-stone-300 font-bold font-mono">UI Archetypes</span>
      </div>

      <button
        onClick={cyclePrev}
        title="Previous Option (Alt + Left Arrow)"
        aria-label="Previous Option"
        className="p-1.5 rounded-full hover:bg-stone-800 text-stone-400 hover:text-white transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-1 px-1">
        {PROTOTYPE_VARIANTS.map((v) => {
          const isActive = v.key === activeVariant.key;
          return (
            <button
              key={v.key}
              onClick={() => setVariant(v.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? "bg-amber-600 text-white shadow-md shadow-amber-600/40 font-semibold"
                  : "text-stone-400 hover:text-stone-200 hover:bg-stone-900"
              }`}
            >
              <span className="font-mono text-[11px] opacity-80 font-bold">{v.key}</span>
              <span>{v.name}</span>
            </button>
          );
        })}
      </div>

      <button
        onClick={cycleNext}
        title="Next Option (Alt + Right Arrow)"
        aria-label="Next Option"
        className="p-1.5 rounded-full hover:bg-stone-800 text-stone-400 hover:text-white transition-colors cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <div className="hidden sm:flex items-center pl-2 pr-3 text-[10px] text-stone-500 font-mono border-l border-stone-800">
        Alt + ← / →
      </div>
    </aside>
  );
}
