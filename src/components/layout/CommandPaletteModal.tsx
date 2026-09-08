"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Search,
  X,
  LayoutGrid,
  Zap,
  Home,
  Package,
  Calendar,
  Building,
  HeartHandshake,
  FileText,
  User,
  Users,
  CornerDownLeft,
  ArrowUpDown,
  FileCheck2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  buildSearchIndex,
  searchIndex,
  groupSearchResults,
  SearchItem,
  SearchResult,
  SearchResultCategory,
  SearchIndexData,
} from "@/lib/search/command_palette_index";

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: SearchIndexData;
  activePartner: string;
  onSelectPartner: (partner: string) => void;
  onNavigateTab: (tabId: string) => void;
  onOpenSettings?: () => void;
  onOpenDiagnostics?: () => void;
  onOpenMasterDossier?: () => void;
}

const CATEGORY_ORDER: SearchResultCategory[] = [
  "workspaces",
  "actions",
  "properties",
  "cargo",
  "timeline",
  "handover",
  "pet",
  "dossiers",
];

export function CommandPaletteModal({
  isOpen,
  onClose,
  data,
  activePartner,
  onSelectPartner,
  onNavigateTab,
  onOpenSettings,
  onOpenDiagnostics,
  onOpenMasterDossier,
}: CommandPaletteModalProps) {
  const { t, language, setLanguage } = useLanguage();
  const [query, setQuery] = useState("");
  const [partnerFilter, setPartnerFilter] = useState<string>(activePartner || "all");
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  // Synchronize partner filter with prop when modal opens
  useEffect(() => {
    if (isOpen) {
      setPartnerFilter(activePartner || "all");
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, activePartner]);

  // Build searchable index from dataset
  const fullIndex = useMemo(() => {
    return buildSearchIndex(data);
  }, [data]);

  // Execute search scoring and filtering
  const searchResults = useMemo(() => {
    return searchIndex(fullIndex, query, {
      partner: partnerFilter,
      language,
      limit: 35,
    });
  }, [fullIndex, query, partnerFilter, language]);

  // Flattened active results for arrow key navigation
  const flatItems = useMemo(() => {
    return searchResults.map((r) => r.item);
  }, [searchResults]);

  // Grouped results for categorized display
  const groupedResults = useMemo(() => {
    return groupSearchResults(searchResults);
  }, [searchResults]);

  // Ensure selectedIndex is within valid range
  useEffect(() => {
    if (selectedIndex >= flatItems.length) {
      setSelectedIndex(Math.max(0, flatItems.length - 1));
    }
  }, [flatItems.length, selectedIndex]);

  // Scroll active item into view
  useEffect(() => {
    if (itemsRef.current[selectedIndex]) {
      itemsRef.current[selectedIndex]?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedIndex]);

  // Action dispatcher
  const handleSelectItem = useCallback(
    (item: SearchItem) => {
      onClose();

      // Action items
      if (item.category === "actions" && item.actionId) {
        if (item.actionId === "switch_lang_pl") setLanguage("pl");
        else if (item.actionId === "switch_lang_en") setLanguage("en");
        else if (item.actionId === "filter_partner_all") onSelectPartner("all");
        else if (item.actionId === "filter_partner_patryk") onSelectPartner("Patryk");
        else if (item.actionId === "filter_partner_marlena") onSelectPartner("Marlena");
        else if (item.actionId === "open_settings" && onOpenSettings) onOpenSettings();
        else if (item.actionId === "open_diagnostics" && onOpenDiagnostics) onOpenDiagnostics();
        else if (item.actionId === "open_master_dossier" && onOpenMasterDossier) onOpenMasterDossier();
        return;
      }

      // Dossiers
      if (item.category === "dossiers") {
        if (onOpenMasterDossier) {
          onOpenMasterDossier();
        } else {
          onNavigateTab("valencia-landing");
        }
        return;
      }

      // Workspaces & Domain items with target routes
      if (item.routeTab) {
        onNavigateTab(item.routeTab);
      }
    },
    [
      onClose,
      setLanguage,
      onSelectPartner,
      onOpenSettings,
      onOpenDiagnostics,
      onOpenMasterDossier,
      onNavigateTab,
    ]
  );

  // Global keydown within modal (Escape, ArrowUp, ArrowDown, Enter)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (flatItems.length === 0 ? 0 : (prev + 1) % flatItems.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          flatItems.length === 0 ? 0 : (prev - 1 + flatItems.length) % flatItems.length
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (flatItems[selectedIndex]) {
          handleSelectItem(flatItems[selectedIndex]);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, flatItems, selectedIndex, handleSelectItem, onClose]);

  if (!isOpen) return null;

  const getCategoryLabel = (category: SearchResultCategory): string => {
    switch (category) {
      case "workspaces":
        return t.commandPalette.categoryWorkspaces;
      case "actions":
        return t.commandPalette.categoryActions;
      case "properties":
        return t.commandPalette.categoryProperties;
      case "cargo":
        return t.commandPalette.categoryCargo;
      case "timeline":
        return t.commandPalette.categoryTimeline;
      case "handover":
        return t.commandPalette.categoryHandover;
      case "pet":
        return t.commandPalette.categoryPet;
      case "dossiers":
        return t.commandPalette.categoryDossiers;
      default:
        return category;
    }
  };

  const getCategoryIcon = (category: SearchResultCategory) => {
    switch (category) {
      case "workspaces":
        return <LayoutGrid className="w-3.5 h-3.5 text-amber-700" />;
      case "actions":
        return <Zap className="w-3.5 h-3.5 text-yellow-700" />;
      case "properties":
        return <Home className="w-3.5 h-3.5 text-sky-700" />;
      case "cargo":
        return <Package className="w-3.5 h-3.5 text-emerald-700" />;
      case "timeline":
        return <Calendar className="w-3.5 h-3.5 text-purple-700" />;
      case "handover":
        return <Building className="w-3.5 h-3.5 text-rose-700" />;
      case "pet":
        return <HeartHandshake className="w-3.5 h-3.5 text-teal-700" />;
      case "dossiers":
        return <FileText className="w-3.5 h-3.5 text-terracotta-700" />;
      default:
        return <FileCheck2 className="w-3.5 h-3.5 text-stone-600" />;
    }
  };

  let globalItemCounter = 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.commandPalette.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-20 bg-stone-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <div className="bg-[#FAF8F5] border border-stone-300 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-stone-900">
        {/* Search Header Bar */}
        <div className="p-3 sm:p-4 bg-white border-b border-stone-200/90 flex items-center gap-3">
          <div className="text-amber-700 pl-2">
            <Search className="w-5 h-5" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={t.commandPalette.placeholder}
            aria-label={t.commandPalette.placeholder}
            className="w-full bg-transparent text-sm sm:text-base font-medium placeholder-stone-400 text-stone-900 focus:outline-hidden py-1 min-h-[44px]"
          />
          {query.length > 0 && (
            <button
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              title="Clear input"
              className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            title={t.commandPalette.close}
            className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-full hover:bg-stone-100 cursor-pointer transition-colors border border-stone-200"
          >
            <span className="text-[11px] font-mono font-bold">ESC</span>
          </button>
        </div>

        {/* Partner Filter Pills & Shortcut Legend */}
        <div className="px-4 py-2 bg-stone-100/80 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter partner">
            <span className="text-[10px] font-mono font-bold uppercase text-stone-400 mr-1 hidden sm:inline-block">
              {t.commandPalette.hintPartner}:
            </span>
            <button
              onClick={() => {
                setPartnerFilter("all");
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 min-h-[32px] rounded-full text-xs font-medium cursor-pointer transition-colors ${
                partnerFilter === "all"
                  ? "bg-stone-900 text-white shadow-xs font-semibold"
                  : "bg-white text-stone-600 hover:bg-stone-200"
              }`}
            >
              {t.commandPalette.filterAll}
            </button>
            <button
              onClick={() => {
                setPartnerFilter("Patryk");
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 min-h-[32px] rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                partnerFilter === "Patryk"
                  ? "bg-sky-700 text-white shadow-xs font-semibold"
                  : "bg-white text-stone-600 hover:bg-stone-200"
              }`}
            >
              <User className="w-3 h-3" /> Patryk
            </button>
            <button
              onClick={() => {
                setPartnerFilter("Marlena");
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 min-h-[32px] rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                partnerFilter === "Marlena"
                  ? "bg-pink-700 text-white shadow-xs font-semibold"
                  : "bg-white text-stone-600 hover:bg-stone-200"
              }`}
            >
              <User className="w-3 h-3" /> Marlena
            </button>
            <button
              onClick={() => {
                setPartnerFilter("Both");
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 min-h-[32px] rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                partnerFilter === "Both"
                  ? "bg-terracotta-700 text-white shadow-xs font-semibold"
                  : "bg-white text-stone-600 hover:bg-stone-200"
              }`}
            >
              <Users className="w-3 h-3" /> {t.commandPalette.filterBoth}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-[11px] text-stone-400 font-mono">
            <span className="flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3" /> {t.commandPalette.hintNavigate}
            </span>
            <span className="flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3" /> {t.commandPalette.hintSelect}
            </span>
          </div>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="overflow-y-auto p-2 sm:p-3 space-y-4 max-h-[55vh] focus:outline-hidden"
          role="listbox"
          aria-label="Search results"
        >
          {flatItems.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-12 h-12 rounded-full bg-stone-200/80 flex items-center justify-center text-stone-500 mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-stone-800 font-serif">
                {t.commandPalette.noResultsTitle.replace("{query}", query)}
              </h4>
              <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
                {t.commandPalette.noResultsSub}
              </p>
            </div>
          ) : (
            CATEGORY_ORDER.map((category) => {
              const itemsInCat = groupedResults[category] || [];
              if (itemsInCat.length === 0) return null;

              return (
                <div key={category} className="space-y-1">
                  <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-bold text-stone-500 uppercase tracking-wider font-mono">
                    <span className="flex items-center gap-1.5">
                      {getCategoryIcon(category)}
                      {getCategoryLabel(category)}
                    </span>
                    <span className="bg-stone-200/70 text-stone-600 px-1.5 py-0.2 rounded-full text-[10px]">
                      {itemsInCat.length}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {itemsInCat.map((result: SearchResult) => {
                      const currentIndex = globalItemCounter++;
                      const isSelected = currentIndex === selectedIndex;
                      const item = result.item;
                      const title = language === "pl" ? item.titlePl : item.titleEn;
                      const subtitle = language === "pl" ? item.subtitlePl : item.subtitleEn;

                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemsRef.current[currentIndex] = el;
                          }}
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelectItem(item)}
                          onMouseEnter={() => setSelectedIndex(currentIndex)}
                          className={`w-full text-left p-3 rounded-2xl min-h-[48px] flex items-center justify-between gap-3 transition-all cursor-pointer border ${
                            isSelected
                              ? "bg-amber-100/90 border-amber-300 text-stone-900 shadow-sm"
                              : "bg-white/80 border-stone-200/60 text-stone-700 hover:bg-stone-100/90 hover:border-stone-300"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? "bg-amber-200 text-amber-900"
                                  : "bg-stone-100 text-stone-600"
                              }`}
                            >
                              {getCategoryIcon(item.category)}
                            </div>
                            <div className="min-w-0 truncate">
                              <div className="text-xs sm:text-sm font-semibold truncate text-stone-900">
                                {title}
                              </div>
                              {subtitle && (
                                <div className="text-[11px] text-stone-500 truncate mt-0.5">
                                  {subtitle}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.badge && (
                              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200/80 text-stone-600 hidden sm:inline-block">
                                {item.badge}
                              </span>
                            )}
                            {item.shortcut && (
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                  isSelected
                                    ? "bg-amber-800 text-amber-100 font-bold"
                                    : "bg-stone-200 text-stone-700"
                                }`}
                              >
                                [{item.shortcut}]
                              </span>
                            )}
                            {isSelected && (
                              <CornerDownLeft className="w-3.5 h-3.5 text-amber-800 shrink-0 hidden sm:inline-block" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info bar */}
        <div className="p-3 bg-white border-t border-stone-200 text-[11px] text-stone-500 flex items-center justify-between">
          <span className="font-serif italic">
            Valencia Housing & Relocation Universal Command Palette
          </span>
          <span className="font-mono text-[10px] text-stone-400">
            {searchResults.length} {searchResults.length === 1 ? "result" : "results"}
          </span>
        </div>
      </div>
    </div>
  );
}
