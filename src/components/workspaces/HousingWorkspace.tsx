"use client";

import React, { useState, useEffect, useTransition } from "react";
import { Property } from "@/db/schema";
import { calculateRentalCosts } from "@/lib/calculators/valencia_rental_costs";
import {
  calculateWarsawRentalYield,
  calculateEffectiveSpanishRent,
  calculateCombinedSolvencyWithRentalIncome,
  calculateHouseholdIncome,
  DEFAULT_RYCZALT_TAX_RATE,
  DEFAULT_EXCHANGE_RATE,
} from "@/lib/calculators/warsaw_rental_yield";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { parseListingUrl, generateBookmarkletSnippet } from "@/lib/parsers/listing_url_parser";
import {
  VALENCIA_NEIGHBORHOODS,
  isPropertyInNeighborhood,
} from "@/lib/maps/route_map_data";
import { ValenciaNeighborhoodMap } from "@/components/maps/ValenciaNeighborhoodMap";
import {
  addPropertyAction,
  updatePropertyStatusAction,
  updatePropertyAction,
  deletePropertyAction,
  deletePropertiesBulkAction,
  schedulePropertyViewingAction,
} from "@/app/actions";
import { InquiryGeneratorModal } from "@/components/housing/InquiryGeneratorModal";
import { ScheduleViewingModal } from "@/components/housing/ScheduleViewingModal";
import { SolvencyDossierModal } from "@/components/housing/SolvencyDossierModal";
import { LauContractAuditorModal } from "@/components/housing/LauContractAuditorModal";
import {
  Home,
  Plus,
  ShieldCheck,
  Scale,
  Calculator,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MapPin,
  Sparkles,
  Info,
  Link,
  Zap,
  Bookmark,
  Copy,
  Check,
  Building2,
  Coins,
  ArrowDownRight,
  TrendingUp,
  ArrowRightLeft,
  Pencil,
  Trash2,
  CheckSquare,
  Square,
  MessageSquareQuote,
  CalendarClock,
  X,
} from "lucide-react";

interface HousingWorkspaceProps {
  properties: Property[];
  selectedPartner: string;
}

export function HousingWorkspace({ properties, selectedPartner }: HousingWorkspaceProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<number[]>([]);
  const [isBookmarkletModalOpen, setIsBookmarkletModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [inquiryProperty, setInquiryProperty] = useState<Property | null>(null);
  const [viewingProperty, setViewingProperty] = useState<Property | null>(null);
  const [isSolvencyModalOpen, setIsSolvencyModalOpen] = useState(false);
  const [solvencyProperty, setSolvencyProperty] = useState<Property | null>(null);
  const [isLauModalOpen, setIsLauModalOpen] = useState(false);
  const [lauAuditProperty, setLauAuditProperty] = useState<Property | null>(null);

  // Currency Display Mode: "dual" (EUR + PLN), "eur" (EUR only), "pln" (PLN primary)
  const [currencyMode, setCurrencyMode] = useState<"dual" | "eur" | "pln">("dual");

  // Fast Ingestion State
  const [fastUrlInput, setFastUrlInput] = useState("");
  const [prefilledData, setPrefilledData] = useState<{
    title?: string;
    source?: string;
    sourceUrl?: string;
    neighborhood?: string;
    price?: number;
  }>({});

  // Neighborhood Map Filter
  const [selectedNeighborhoodFilter, setSelectedNeighborhoodFilter] = useState<string | null>(null);

  // Warsaw Rental Yield State (Polish najem prywatny)
  const [warsawGrossPln, setWarsawGrossPln] = useState<number>(3000);
  const [warsawCzynszPln, setWarsawCzynszPln] = useState<number>(800);
  const [warsawTaxRate, setWarsawTaxRate] = useState<number>(DEFAULT_RYCZALT_TAX_RATE);
  const [warsawReservePln, setWarsawReservePln] = useState<number>(0);
  const [exchangeRate, setExchangeRate] = useState<number>(DEFAULT_EXCHANGE_RATE);
  const [includeWarsawInSolvency, setIncludeWarsawInSolvency] = useState<boolean>(true);

  // Solvency Simulator State (Multi-Partner Incomes & Debts)
  const [patrykIncome, setPatrykIncome] = useState<number>(2500);
  const [patrykCurrency, setPatrykCurrency] = useState<"EUR" | "PLN">("EUR");
  const [marlenaIncome, setMarlenaIncome] = useState<number>(1700);
  const [marlenaCurrency, setMarlenaCurrency] = useState<"EUR" | "PLN">("EUR");
  const [simDebts, setSimDebts] = useState<number>(0);
  const [debtsCurrency, setDebtsCurrency] = useState<"EUR" | "PLN">("EUR");

  // Calculate live Warsaw Net Rental Yield
  const warsawYieldResult = calculateWarsawRentalYield({
    grossRentPln: warsawGrossPln,
    czynszAdminFeePln: warsawCzynszPln,
    ryczaltTaxRate: warsawTaxRate,
    maintenanceReservePln: warsawReservePln,
    exchangeRate,
  });

  // Calculate aggregated household income across Patryk & Marlena
  const householdIncomeResult = calculateHouseholdIncome({
    patrykIncome,
    patrykCurrency,
    marlenaIncome,
    marlenaCurrency,
    debtsAmount: simDebts,
    debtsCurrency,
    exchangeRate,
  });

  // Calculate Combined Solvency for benchmark €1,200/mo rental
  const solvencyResult = calculateCombinedSolvencyWithRentalIncome({
    monthlyRentEur: 1200,
    baseNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
    warsawRentalYieldEur: warsawYieldResult.netMonthlySurplusEur,
    includeWarsawYield: includeWarsawInSolvency,
    existingMonthlyDebtsEur: householdIncomeResult.debtsEur,
    dtiThreshold: 0.35,
  });

  const baselineSolvency = calculateCombinedSolvencyWithRentalIncome({
    monthlyRentEur: 1200,
    baseNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
    warsawRentalYieldEur: warsawYieldResult.netMonthlySurplusEur,
    includeWarsawYield: false,
    existingMonthlyDebtsEur: householdIncomeResult.debtsEur,
    dtiThreshold: 0.35,
  });

  // Filter properties by partner AND neighborhood if selected
  const filteredProperties = properties.filter((p) => {
    if (selectedPartner !== "all") {
      const assigned = (p.assignedTo || "Both").toLowerCase();
      const target = selectedPartner.toLowerCase();
      if (assigned !== target && assigned !== "both") return false;
    }
    if (selectedNeighborhoodFilter) {
      const targetNeighborhood = VALENCIA_NEIGHBORHOODS.find(
        (n) =>
          n.name.toLowerCase() === selectedNeighborhoodFilter.toLowerCase() ||
          (n.shortName && n.shortName.toLowerCase() === selectedNeighborhoodFilter.toLowerCase()) ||
          n.id === selectedNeighborhoodFilter.toLowerCase()
      );
      if (targetNeighborhood) {
        if (!isPropertyInNeighborhood(p.neighborhood, targetNeighborhood)) return false;
      } else {
        const pNeigh = (p.neighborhood || "").toLowerCase();
        const filterKey = selectedNeighborhoodFilter.toLowerCase();
        if (!pNeigh.includes(filterKey) && !filterKey.includes(pNeigh)) return false;
      }
    }
    return true;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddModalOpen(false);
        setIsEditModalOpen(false);
        setEditingProperty(null);
        setIsBookmarkletModalOpen(false);
        setIsSolvencyModalOpen(false);
        setSolvencyProperty(null);
        setInquiryProperty(null);
        setViewingProperty(null);
        setIsLauModalOpen(false);
        setLauAuditProperty(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleStatusChange = (id: number, newStatus: string) => {
    startTransition(async () => {
      await updatePropertyStatusAction(id, newStatus);
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedPropertyIds.length === filteredProperties.length && filteredProperties.length > 0) {
      setSelectedPropertyIds([]);
    } else {
      setSelectedPropertyIds(filteredProperties.map((p) => p.id));
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedPropertyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeleteProperty = (id: number) => {
    if (window.confirm("Are you sure you want to delete this property listing?")) {
      startTransition(async () => {
        await deletePropertyAction(id);
        setSelectedPropertyIds((prev) => prev.filter((item) => item !== id));
      });
    }
  };

  const handleDeleteBulk = () => {
    if (
      selectedPropertyIds.length > 0 &&
      window.confirm(`Are you sure you want to delete ${selectedPropertyIds.length} selected properties?`)
    ) {
      startTransition(async () => {
        await deletePropertiesBulkAction(selectedPropertyIds);
        setSelectedPropertyIds([]);
      });
    }
  };

  const handleOpenEditModal = (prop: Property) => {
    setEditingProperty(prop);
    setIsEditModalOpen(true);
  };

  const handleFastIngest = (urlToParse?: string) => {
    const targetUrl = urlToParse || fastUrlInput;
    if (!targetUrl.trim()) return;

    const parsed = parseListingUrl(targetUrl);
    setPrefilledData({
      title: parsed.suggestedTitle,
      source: parsed.source,
      sourceUrl: parsed.canonicalUrl,
      neighborhood: parsed.detectedNeighborhood || "Ruzafa (L'Eixample)",
      price: 1200,
    });
    setFastUrlInput("");
    setIsAddModalOpen(true);
  };

  const bookmarkletCode = generateBookmarkletSnippet(
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
  );

  const handleCopyBookmarklet = () => {
    navigator.clipboard.writeText(bookmarkletCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handleScheduleViewing = async (formData: {
    propertyId: number;
    viewingDate: string;
    viewingTime?: string;
    viewingType: "in_person" | "video";
    assignedTo?: string;
    location?: string;
    notes?: string;
    syncToTimeline?: boolean;
  }) => {
    startTransition(async () => {
      await schedulePropertyViewingAction(formData);
    });
  };

  const handleMarkPropertyContacted = (id: number) => {
    startTransition(async () => {
      await updatePropertyStatusAction(id, "contacted");
    });
  };

  const getPartnerBadge = (assignedTo: string | null) => {
    const partner = assignedTo || "Both";
    if (partner === "Patryk") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
          👤 Patryk
        </span>
      );
    }
    if (partner === "Marlena") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-pink-100 text-pink-800 border border-pink-200">
          👩 Marlena
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-200">
        👥 Both
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5 text-terracotta-600" />
            <h2 className="text-base font-serif font-bold text-stone-900">Valencia Apartment Hunter</h2>
            <span className="bg-amber-100/80 text-amber-900 border border-amber-300/60 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Dual-Mode: Rentals Primary
            </span>
          </div>
          <p className="text-xs text-stone-500 font-serif italic mt-1">
            Compliant with Spanish LAU (Art. 36 1m fianza + max 2m garantía cap) and Ley 12/2023 0€ tenant fees.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Currency Mode Selector */}
          <div className="flex items-center bg-stone-100 border border-stone-200 rounded-full p-0.5 text-xs">
            <button
              onClick={() => setCurrencyMode("dual")}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                currencyMode === "dual"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <ArrowRightLeft className="w-3 h-3 text-amber-400" />
              EUR+PLN
            </button>
            <button
              onClick={() => setCurrencyMode("eur")}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                currencyMode === "eur"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              EUR €
            </button>
            <button
              onClick={() => setCurrencyMode("pln")}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                currencyMode === "pln"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              PLN zł
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setSolvencyProperty(null);
              setIsSolvencyModalOpen(true);
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[36px]"
          >
            <ShieldCheck className="w-4 h-4" /> Dossier Solvencia
          </button>

          <button
            type="button"
            onClick={() => {
              setLauAuditProperty(null);
              setIsLauModalOpen(true);
            }}
            className="bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[36px]"
          >
            <Scale className="w-4 h-4" /> LAU Contract Audit
          </button>

          <button
            onClick={() => setIsBookmarkletModalOpen(true)}
            className="bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs min-h-[36px]"
          >
            <Bookmark className="w-4 h-4 text-amber-600" /> Bookmarklet
          </button>

          <button
            onClick={() => {
              setPrefilledData({});
              setIsAddModalOpen(true);
            }}
            className="bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs font-semibold px-4 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer min-h-[36px]"
          >
            <Plus className="w-4 h-4" /> Add Listing
          </button>
        </div>
      </div>

      {/* Fast URL Ingestion Bar */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="flex items-center gap-2 text-stone-900 font-serif font-bold text-xs whitespace-nowrap">
          <Zap className="w-4 h-4 text-amber-600" />
          <span>Fast URL Ingestion:</span>
        </div>
        <div className="flex-1 w-full flex items-center gap-2">
          <input
            type="url"
            value={fastUrlInput}
            onChange={(e) => setFastUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFastIngest()}
            placeholder="Paste Idealista, Fotocasa, or Habitaclia link (e.g. https://www.idealista.com/inmueble/98234123/)..."
            className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 placeholder-stone-400 font-mono focus:outline-none focus:border-amber-500 shadow-inner"
          />
          <button
            onClick={() => handleFastIngest()}
            className="bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs whitespace-nowrap cursor-pointer transition-all"
          >
            ⚡ Ingest Link
          </button>
        </div>
      </div>

      {/* Interactive Valencia Neighborhoods Map */}
      <ValenciaNeighborhoodMap
        properties={properties}
        selectedNeighborhoodId={
          selectedNeighborhoodFilter
            ? VALENCIA_NEIGHBORHOODS.find(
                (n) =>
                  n.name.toLowerCase() === selectedNeighborhoodFilter.toLowerCase() ||
                  (n.shortName && n.shortName.toLowerCase() === selectedNeighborhoodFilter.toLowerCase()) ||
                  n.id === selectedNeighborhoodFilter.toLowerCase()
              )?.id || null
            : null
        }
        onSelectNeighborhood={(name) => setSelectedNeighborhoodFilter(name)}
      />

      {/* Warsaw Rental Yield & Spain Offset HUD Card */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="text-xs font-serif font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                Warsaw Apartment Passive Net Rental Yield & Spain Offset
                <span className="bg-sage-100 text-sage-800 border border-sage-200 text-[10px] font-bold px-2 py-0.5 rounded-full normal-case font-sans">
                  🇵🇱 Polish najem prywatny (8.5% Ryczałt)
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-500 font-medium">FX Rate:</span>
            <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-xl font-mono text-terracotta-700 font-bold shadow-inner">
              1 EUR =
              <input
                type="number"
                step="0.01"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Number(e.target.value) || DEFAULT_EXCHANGE_RATE)}
                className="w-12 bg-transparent text-terracotta-700 text-xs font-mono font-bold focus:outline-none text-right"
              />
              PLN
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          {/* Input 1: Warsaw Gross Rent */}
          <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
            <label className="text-stone-700 font-semibold block">
              Warsaw Gross Monthly Rent (PLN)
            </label>
            <input
              type="number"
              step="100"
              value={warsawGrossPln}
              onChange={(e) => setWarsawGrossPln(Number(e.target.value) || 0)}
              className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-mono text-sm font-bold shadow-2xs"
            />
            <div className="text-[10px] text-stone-500 mt-1">
              Gross tenant monthly payment
            </div>
          </div>

          {/* Input 2: Czynsz & Maintenance */}
          <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
            <label className="text-stone-700 font-semibold block">
              Admin Czynsz & Reserve (PLN)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                step="50"
                value={warsawCzynszPln}
                onChange={(e) => setWarsawCzynszPln(Number(e.target.value) || 0)}
                placeholder="Czynsz (800)"
                className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold shadow-2xs"
              />
              <input
                type="number"
                step="50"
                value={warsawReservePln}
                onChange={(e) => setWarsawReservePln(Number(e.target.value) || 0)}
                placeholder="Reserve (0)"
                className="w-full bg-white border border-stone-200 rounded-xl px-2 py-1 text-stone-900 font-mono text-xs font-bold shadow-2xs"
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-500 mt-1">
              <span>Czynsz: {warsawCzynszPln} PLN</span>
              <span>Reserve: {warsawReservePln} PLN</span>
            </div>
          </div>

          {/* Input 3: Polish Tax Rate */}
          <div className="space-y-1 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
            <label className="text-stone-700 font-semibold block">
              Polish Rental Tax (Ryczałt)
            </label>
            <select
              value={warsawTaxRate}
              onChange={(e) => setWarsawTaxRate(Number(e.target.value))}
              className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-stone-900 font-semibold text-xs shadow-2xs"
            >
              <option value={0.085}>8.5% Ryczałt (Up to 100k PLN/yr)</option>
              <option value={0.125}>12.5% Ryczałt (Over 100k PLN/yr)</option>
              <option value={0.0}>0.0% Exempt / Offset</option>
            </select>
            <div className="text-[10px] text-slate-400 mt-1">
              Tax due: <strong className="text-red-400 font-mono">-{warsawYieldResult.taxPln} PLN/mo</strong>
            </div>
          </div>

          {/* Result: Converted Net Monthly Surplus */}
          <div className="space-y-1 bg-slate-950/60 p-3 rounded-lg border border-emerald-900/40">
            <div className="text-[10px] text-emerald-400 uppercase font-semibold flex items-center justify-between">
              <span>Net Inflow to Spain</span>
              <span className="text-[10px] text-slate-400">Monthly</span>
            </div>
            <div className="text-xl font-extrabold text-emerald-400 font-mono">
              +€{formatNumber(warsawYieldResult.netMonthlySurplusEur, 2)}
              <span className="text-xs text-slate-400 font-normal"> / mo</span>
            </div>
            <div className="text-xs font-bold text-sky-400 font-mono">
              +{formatNumber(warsawYieldResult.netMonthlySurplusPln)} PLN / mo
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Annual: +€{formatNumber(warsawYieldResult.annualNetSurplusEur)} (+{formatNumber(warsawYieldResult.annualNetSurplusPln)} PLN/yr)
            </div>
          </div>
        </div>
      </div>

      {/* Solvency Simulator HUD */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-800/50 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-900/50 pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Live Seguro de Impago Solvency Simulator (35% DTI Underwriting Model)
            </h3>
          </div>

          <label className="flex items-center gap-2 cursor-pointer bg-slate-950 border border-indigo-700/60 px-3 py-1.5 rounded-lg text-xs hover:border-indigo-500 transition-colors">
            <input
              type="checkbox"
              checked={includeWarsawInSolvency}
              onChange={(e) => setIncludeWarsawInSolvency(e.target.checked)}
              className="accent-indigo-500 rounded cursor-pointer"
            />
            <span className="text-indigo-200 font-semibold">
              Include Warsaw Net Yield (+€{warsawYieldResult.netMonthlySurplusEur.toFixed(0)}/mo)
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start">
          {/* Patryk's Net Income */}
          <div className="space-y-1.5 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-sky-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-500"></span> Patryk&apos;s Net Monthly
              </label>
              <span className="text-[10px] text-stone-500">B2B / Remote</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={patrykIncome}
                onChange={(e) => setPatrykIncome(Number(e.target.value) || 0)}
                className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-sm text-stone-900 font-mono shadow-2xs"
              />
              <select
                value={patrykCurrency}
                onChange={(e) => setPatrykCurrency(e.target.value as "EUR" | "PLN")}
                className="bg-white border border-stone-200 rounded-xl px-2 py-1.5 text-xs text-sky-800 font-bold font-mono cursor-pointer shadow-2xs"
              >
                <option value="EUR">EUR (€)</option>
                <option value="PLN">PLN (zł)</option>
              </select>
            </div>
            <div className="text-[10px] text-stone-500 font-mono">
              {patrykCurrency === "EUR" ? (
                <span>≈ {formatNumber(Math.round(householdIncomeResult.patrykIncomePln))} PLN/mo</span>
              ) : (
                <span>≈ €{householdIncomeResult.patrykIncomeEur.toFixed(2)}/mo</span>
              )}
            </div>
          </div>

          {/* Marlena's Net Income */}
          <div className="space-y-1.5 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-pink-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-pink-500"></span> Marlena&apos;s Net Monthly
              </label>
              <span className="text-[10px] text-stone-500">B2B / Remote</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={marlenaIncome}
                onChange={(e) => setMarlenaIncome(Number(e.target.value) || 0)}
                className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-sm text-stone-900 font-mono shadow-2xs"
              />
              <select
                value={marlenaCurrency}
                onChange={(e) => setMarlenaCurrency(e.target.value as "EUR" | "PLN")}
                className="bg-white border border-stone-200 rounded-xl px-2 py-1.5 text-xs text-pink-800 font-bold font-mono cursor-pointer shadow-2xs"
              >
                <option value="EUR">EUR (€)</option>
                <option value="PLN">PLN (zł)</option>
              </select>
            </div>
            <div className="text-[10px] text-stone-500 font-mono">
              {marlenaCurrency === "EUR" ? (
                <span>≈ {formatNumber(Math.round(householdIncomeResult.marlenaIncomePln))} PLN/mo</span>
              ) : (
                <span>≈ €{householdIncomeResult.marlenaIncomeEur.toFixed(2)}/mo</span>
              )}
            </div>
          </div>

          {/* Existing Debts */}
          <div className="space-y-1.5 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/80">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-stone-700">
                Existing Debts
              </label>
              <span className="text-[10px] text-stone-500">Monthly</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={simDebts}
                onChange={(e) => setSimDebts(Number(e.target.value) || 0)}
                className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-sm text-stone-900 font-mono shadow-2xs"
              />
              <select
                value={debtsCurrency}
                onChange={(e) => setDebtsCurrency(e.target.value as "EUR" | "PLN")}
                className="bg-white border border-stone-200 rounded-xl px-2 py-1.5 text-xs text-stone-700 font-bold font-mono cursor-pointer shadow-2xs"
              >
                <option value="EUR">EUR (€)</option>
                <option value="PLN">PLN (zł)</option>
              </select>
            </div>
            <div className="text-[10px] text-stone-500 font-mono">
              {debtsCurrency === "EUR" ? (
                <span>≈ {formatNumber(Math.round(householdIncomeResult.debtsPln))} PLN/mo</span>
              ) : (
                <span>≈ €{householdIncomeResult.debtsEur.toFixed(2)}/mo</span>
              )}
            </div>
          </div>

          {/* Combined Underwriting & Solvency HUD */}
          <div className="bg-stone-900 text-white rounded-2xl p-4 text-xs space-y-2.5 shadow-md">
            <div className="border-b border-stone-700 pb-2">
              <div className="text-[10px] text-stone-400 uppercase font-serif font-bold tracking-wider">Total Household Net Base:</div>
              <div className="text-sm font-extrabold text-white font-mono flex items-center justify-between mt-0.5">
                <span>€{formatNumber(householdIncomeResult.totalHouseholdIncomeEur, 2)}</span>
                <span className="text-xs text-stone-400 font-normal">≈ {formatNumber(Math.round(householdIncomeResult.totalHouseholdIncomePln))} PLN</span>
              </div>
              {includeWarsawInSolvency && (
                <div className="text-[10px] text-amber-300 font-mono mt-0.5">
                  +€{warsawYieldResult.netMonthlySurplusEur.toFixed(2)} Warsaw yield = <strong className="text-white">€{(householdIncomeResult.totalHouseholdIncomeEur + warsawYieldResult.netMonthlySurplusEur).toFixed(2)}/mo</strong>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center text-stone-300">
              <span className="text-[11px] font-medium">Max Allowed Rent:</span>
              <div className="text-right">
                <strong className="text-amber-400 font-mono text-sm font-bold">
                  €{formatNumber(solvencyResult.maxAllowedRentEur)}/mo
                </strong>
                <div className="text-[10px] text-stone-400 font-mono">
                  ≈ {formatNumber(Math.round(solvencyResult.maxAllowedRentEur * exchangeRate))} PLN
                </div>
              </div>
            </div>

            {includeWarsawInSolvency && (
              <div className="flex justify-between items-center text-[10px] text-stone-400 pt-1 border-t border-stone-800">
                <span>Warsaw Rent Boost:</span>
                <span className="text-sage-300 font-bold font-mono">
                  +€{(solvencyResult.maxAllowedRentEur - baselineSolvency.maxAllowedRentEur).toFixed(2)}/mo
                  <span className="font-normal text-stone-400 ml-1">
                    (≈ +{formatNumber(Math.round((solvencyResult.maxAllowedRentEur - baselineSolvency.maxAllowedRentEur) * exchangeRate))} PLN)
                  </span>
                </span>
              </div>
            )}

            <div className="flex justify-between items-center text-stone-400 text-[10px] pt-1 border-t border-stone-800">
              <span>Benchmark (€1,200):</span>
              <span className="text-amber-400 font-bold font-mono">
                {solvencyResult.dtiPercentage}% DTI ({solvencyResult.riskRating})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Property Listings Table */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
              <Home className="w-4 h-4 text-terracotta-600" />
              Valencia Candidate Properties ({filteredProperties.length})
            </h3>
            {selectedPropertyIds.length > 0 && (
              <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full font-mono">
                {selectedPropertyIds.length} selected
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {selectedPropertyIds.length > 0 && (
              <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl p-1">
                <button
                  onClick={handleDeleteBulk}
                  disabled={isPending}
                  className="bg-red-100 hover:bg-red-200 text-red-800 border border-red-200 text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  Delete Selected ({selectedPropertyIds.length})
                </button>
                <button
                  onClick={() => setSelectedPropertyIds([])}
                  className="text-stone-500 hover:text-stone-800 text-xs px-2 py-1 cursor-pointer"
                >
                  Clear Selection
                </button>
              </div>
            )}

            {selectedNeighborhoodFilter && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-600">
                  Filtered by: <strong className="text-stone-900">{selectedNeighborhoodFilter}</strong>
                </span>
                <button
                  onClick={() => setSelectedNeighborhoodFilter(null)}
                  className="text-[11px] text-terracotta-700 hover:text-terracotta-900 underline cursor-pointer"
                >
                  Clear Filter
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50/80 text-[11px] text-stone-500 uppercase tracking-wider font-mono border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={selectedPropertyIds.length === filteredProperties.length && filteredProperties.length > 0}
                    onChange={handleToggleSelectAll}
                    className="accent-terracotta-600 rounded cursor-pointer"
                    title="Select All Properties"
                  />
                </th>
                <th className="py-2.5 px-3">Property Listing</th>
                <th className="py-2.5 px-3">Neighborhood</th>
                <th className="py-2.5 px-3">Gross & Effective Rent</th>
                <th className="py-2.5 px-3">Move-In Deposit Cap</th>
                <th className="py-2.5 px-3">Solvency (35% DTI)</th>
                <th className="py-2.5 px-3">Assigned</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProperties.map((prop) => {
                const isSelected = selectedPropertyIds.includes(prop.id);
                const costs = calculateRentalCosts({
                  monthlyRent: prop.price,
                  contractType: "habitual",
                  requestedGuaranteeMonths: prop.additionalGuaranteeMonths || 0,
                });

                const effectiveRent = calculateEffectiveSpanishRent(
                  prop.price,
                  warsawYieldResult.netMonthlySurplusEur,
                  exchangeRate
                );

                const propSolvency = calculateCombinedSolvencyWithRentalIncome({
                  monthlyRentEur: prop.price,
                  baseNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
                  warsawRentalYieldEur: warsawYieldResult.netMonthlySurplusEur,
                  includeWarsawYield: includeWarsawInSolvency,
                  existingMonthlyDebtsEur: householdIncomeResult.debtsEur,
                  dtiThreshold: 0.35,
                });

                const baselinePropSolvency = calculateCombinedSolvencyWithRentalIncome({
                  monthlyRentEur: prop.price,
                  baseNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
                  warsawRentalYieldEur: warsawYieldResult.netMonthlySurplusEur,
                  includeWarsawYield: false,
                  existingMonthlyDebtsEur: householdIncomeResult.debtsEur,
                  dtiThreshold: 0.35,
                });

                const passedDueToYield = propSolvency.isSolvent && !baselinePropSolvency.isSolvent;

                return (
                  <tr
                    key={prop.id}
                    className={`hover:bg-amber-50/40 transition-colors ${
                      isSelected ? "bg-amber-50/60" : ""
                    }`}
                  >
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(prop.id)}
                        className="accent-terracotta-600 rounded cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-stone-900 flex items-center gap-1.5">
                        {prop.title}
                        {prop.sourceUrl && (
                          <a
                            href={prop.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-terracotta-600 hover:text-terracotta-800"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-500 mt-0.5">
                        {prop.bedrooms} Bed • {prop.bathrooms} Bath • {prop.usefulSqm || prop.totalSqm || "--"} m²
                        {prop.hasTerrace && " • Terrace"}
                        {prop.hasElevator && " • Elevator"}
                        {prop.hasAc && " • AC"}
                        {prop.allowsPets && " • 🐾 Pets OK"}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-stone-600">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-stone-400" />
                        {prop.neighborhood || "Valencia"}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {currencyMode === "pln" ? (
                        <>
                          <div className="font-mono font-bold text-stone-900 text-sm">
                            {formatNumber(effectiveRent.spanishRentPln)} PLN/mo
                          </div>
                          <div className="text-[10px] text-stone-500 font-mono">
                            ≈ €{formatNumber(prop.price)}/mo
                          </div>
                        </>
                      ) : currencyMode === "dual" ? (
                        <>
                          <div className="font-mono font-bold text-stone-900 text-sm">
                            €{formatNumber(prop.price)}/mo
                          </div>
                          <div className="text-[10px] text-stone-500 font-mono">
                            ≈ {formatNumber(effectiveRent.spanishRentPln)} PLN/mo
                          </div>
                        </>
                      ) : (
                        <div className="font-mono font-bold text-stone-900 text-sm">
                          €{formatNumber(prop.price)}/mo
                        </div>
                      )}

                      <div className="mt-1">
                        {currencyMode === "pln" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sage-100 text-sage-800 border border-sage-200 font-mono flex-wrap">
                            <ArrowDownRight className="w-3 h-3 text-sage-600" />
                            {formatNumber(effectiveRent.effectiveOutOfPocketRentPln)} PLN/mo net
                            <span className="text-sage-800 font-semibold">(≈ €{effectiveRent.effectiveOutOfPocketRentEur.toFixed(2)})</span>
                            <span className="text-sage-700 font-normal">(-{effectiveRent.savingsPercentage}%)</span>
                          </span>
                        ) : currencyMode === "dual" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sage-100 text-sage-800 border border-sage-200 font-mono flex-wrap">
                            <ArrowDownRight className="w-3 h-3 text-sage-600" />
                            €{effectiveRent.effectiveOutOfPocketRentEur.toFixed(2)}/mo net
                            <span className="text-sage-800 font-semibold">(≈ {formatNumber(effectiveRent.effectiveOutOfPocketRentPln)} PLN)</span>
                            <span className="text-sage-700 font-normal">(-{effectiveRent.savingsPercentage}%)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sage-100 text-sage-800 border border-sage-200 font-mono">
                            <ArrowDownRight className="w-3 h-3 text-sage-600" />
                            €{effectiveRent.effectiveOutOfPocketRentEur.toFixed(2)}/mo net
                            <span className="text-sage-700 font-normal">(-{effectiveRent.savingsPercentage}%)</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono text-stone-900 font-semibold">
                        €{formatNumber(costs.totalDeposit)}
                      </div>
                      {currencyMode !== "eur" && (
                        <div className="text-[10px] text-stone-500 font-mono">
                          ≈ {formatNumber(Math.round(costs.totalDeposit * exchangeRate))} PLN
                        </div>
                      )}
                      <div className="text-[10px] text-stone-500">
                        {costs.fianzaMonths}m Fianza + {costs.additionalGuaranteeMonths}m Gar.
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {propSolvency.isSolvent ? (
                        passedDueToYield ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300" title="Solvency unlocked by Warsaw rental yield offset">
                            <Sparkles className="w-3 h-3 text-amber-600" /> Passed via Yield ({propSolvency.dtiPercentage}%)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sage-100 text-sage-800 border border-sage-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> Passed ({propSolvency.dtiPercentage}%)
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-800 border border-red-200">
                          <XCircle className="w-3.5 h-3.5 text-red-600" /> High DTI ({propSolvency.dtiPercentage}%)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getPartnerBadge(prop.assignedTo)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <select
                        value={prop.status || "interested"}
                        onChange={(e) => handleStatusChange(prop.id, e.target.value)}
                        disabled={isPending}
                        className="bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-2.5 py-1.5 min-h-[36px] focus:outline-none focus:border-amber-500 shadow-2xs cursor-pointer"
                      >
                        <option value="interested">Interested</option>
                        <option value="contacted">Contacted</option>
                        <option value="visited">Visited</option>
                        <option value="applied">Applied</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSolvencyProperty(prop);
                            setIsSolvencyModalOpen(true);
                          }}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-emerald-100 text-emerald-800 hover:text-emerald-950 transition-colors cursor-pointer p-2"
                          title="Export Seguro de Impago Solvency Dossier"
                        >
                          <ShieldCheck className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setInquiryProperty(prop)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-100 text-amber-800 hover:text-amber-950 transition-colors cursor-pointer p-2"
                          title="Generate Spanish Landlord Inquiry Message"
                        >
                          <MessageSquareQuote className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setViewingProperty(prop)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-sky-100 text-sky-700 hover:text-sky-900 transition-colors cursor-pointer p-2"
                          title="Schedule Property Viewing & Sync to Timeline"
                        >
                          <CalendarClock className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(prop)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 hover:text-stone-900 transition-colors cursor-pointer p-2"
                          title="Edit Property Listing"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProperty(prop.id)}
                          disabled={isPending}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-red-50 text-stone-400 hover:text-red-600 transition-colors cursor-pointer p-2"
                          title="Delete Property Listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bookmarklet Instructions Modal */}
      {isBookmarkletModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsBookmarkletModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-600" /> Idealista / Fotocasa 1-Click Bookmarklet
              </h3>
              <button
                onClick={() => setIsBookmarkletModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-stone-600">
              <p>
                Drag or copy this bookmarklet to your browser bookmarks bar. When viewing any apartment on <strong>Idealista</strong>, <strong>Fotocasa</strong>, or <strong>Habitaclia</strong>, click it to instantly import the listing into your command center!
              </p>

              <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 font-mono text-[11px] text-stone-700 break-all max-h-28 overflow-y-auto shadow-inner">
                {bookmarkletCode}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleCopyBookmarklet}
                  className="px-4 py-2 min-h-[44px] rounded-full bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                >
                  {isCopied ? <Check className="w-4 h-4 text-sage-400" /> : <Copy className="w-4 h-4" />}
                  {isCopied ? "Copied to Clipboard!" : "Copy Bookmarklet Code"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Rental Listing Modal */}
      {isEditModalOpen && editingProperty && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsEditModalOpen(false);
              setEditingProperty(null);
            }
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-terracotta-600" /> Edit Valencia Rental Listing
              </h3>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingProperty(null);
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editingProperty) return;
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await updatePropertyAction(editingProperty.id, {
                    title: fd.get("title") as string,
                    price: Number(fd.get("price")),
                    neighborhood: fd.get("neighborhood") as string,
                    bedrooms: Number(fd.get("bedrooms") || 2),
                    bathrooms: Number(fd.get("bathrooms") || 1),
                    usefulSqm: Number(fd.get("usefulSqm") || 75),
                    additionalGuaranteeMonths: Number(fd.get("guaranteeMonths") || 0),
                    assignedTo: fd.get("assignedTo") as string,
                    status: fd.get("status") as string,
                    sourceUrl: fd.get("sourceUrl") as string,
                    hasElevator: fd.get("hasElevator") === "on",
                    hasTerrace: fd.get("hasTerrace") === "on",
                    hasAc: fd.get("hasAc") === "on",
                    allowsPets: fd.get("allowsPets") === "on",
                    pros: fd.get("pros") as string,
                    cons: fd.get("cons") as string,
                  });
                  setIsEditModalOpen(false);
                  setEditingProperty(null);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1">Listing Title *</label>
                <input
                  name="title"
                  required
                  defaultValue={editingProperty.title}
                  placeholder="e.g. Sunny 2BR Apartment with Terrace"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Monthly Rent (€) *</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={editingProperty.price}
                    placeholder="1200"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Neighborhood</label>
                  <input
                    name="neighborhood"
                    defaultValue={editingProperty.neighborhood || "Ruzafa (L'Eixample)"}
                    placeholder="Ruzafa, Benimaclet..."
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Bedrooms</label>
                  <input
                    name="bedrooms"
                    type="number"
                    defaultValue={editingProperty.bedrooms || 2}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Bathrooms</label>
                  <input
                    name="bathrooms"
                    type="number"
                    defaultValue={editingProperty.bathrooms || 1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Area (m²)</label>
                  <input
                    name="usefulSqm"
                    type="number"
                    defaultValue={editingProperty.usefulSqm || 75}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Assigned Partner</label>
                  <select
                    name="assignedTo"
                    defaultValue={editingProperty.assignedTo || "Both"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Both">Both (Patryk & Marlena)</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Status</label>
                  <select
                    name="status"
                    defaultValue={editingProperty.status || "interested"}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="interested">Interested</option>
                    <option value="contacted">Contacted</option>
                    <option value="visited">Visited</option>
                    <option value="applied">Applied</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Extra Guarantee (Months)</label>
                  <input
                    name="guaranteeMonths"
                    type="number"
                    max={2}
                    defaultValue={editingProperty.additionalGuaranteeMonths || 0}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    name="hasElevator"
                    defaultChecked={editingProperty.hasElevator ?? true}
                    className="accent-terracotta-600 rounded"
                  />{" "}
                  Has Elevator
                </label>
                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    name="hasTerrace"
                    defaultChecked={editingProperty.hasTerrace ?? true}
                    className="accent-terracotta-600 rounded"
                  />{" "}
                  Has Terrace / Balcony
                </label>
                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    name="hasAc"
                    defaultChecked={editingProperty.hasAc ?? true}
                    className="accent-terracotta-600 rounded"
                  />{" "}
                  Has AC
                </label>
                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    name="allowsPets"
                    defaultChecked={editingProperty.allowsPets ?? true}
                    className="accent-terracotta-600 rounded"
                  />{" "}
                  🐾 Allows Pets
                </label>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">Listing URL</label>
                <input
                  name="sourceUrl"
                  defaultValue={editingProperty.sourceUrl || ""}
                  placeholder="https://www.idealista.com/inmueble/..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs font-mono"
                />
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteProperty(editingProperty.id);
                    setIsEditModalOpen(false);
                    setEditingProperty(null);
                  }}
                  className="px-3.5 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Property
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      setEditingProperty(null);
                    }}
                    className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                  >
                    Update Property
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Rental Listing Modal */}
      {isAddModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-stone-200 pb-3">
              <h3 className="text-sm font-serif font-bold text-stone-900 flex items-center gap-2">
                <Home className="w-4 h-4 text-terracotta-600" /> Add Valencia Rental Listing
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-2xl bg-stone-100 hover:bg-stone-200 cursor-pointer shadow-2xs transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  await addPropertyAction({
                    title: fd.get("title") as string,
                    listingType: "rent",
                    source: (fd.get("source") as string) || "idealista",
                    sourceUrl: fd.get("sourceUrl") as string,
                    price: Number(fd.get("price")),
                    depositMonths: 1.0,
                    additionalGuaranteeMonths: Number(fd.get("guaranteeMonths") || 0),
                    neighborhood: fd.get("neighborhood") as string,
                    address: fd.get("address") as string,
                    bedrooms: Number(fd.get("bedrooms") || 2),
                    bathrooms: Number(fd.get("bathrooms") || 1),
                    usefulSqm: Number(fd.get("usefulSqm") || 75),
                    hasElevator: fd.get("hasElevator") === "on",
                    hasTerrace: fd.get("hasTerrace") === "on",
                    hasAc: fd.get("hasAc") === "on",
                    allowsPets: fd.get("allowsPets") === "on",
                    assignedTo: fd.get("assignedTo") as string,
                    pros: fd.get("pros") as string,
                    cons: fd.get("cons") as string,
                  });
                  setIsAddModalOpen(false);
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-stone-700 font-semibold mb-1">Listing Title *</label>
                <input
                  name="title"
                  required
                  defaultValue={prefilledData.title || ""}
                  placeholder="e.g. Sunny 2BR Apartment with Terrace"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Monthly Rent (€) *</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={prefilledData.price || 1200}
                    placeholder="1200"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Neighborhood</label>
                  <input
                    name="neighborhood"
                    defaultValue={prefilledData.neighborhood || "Ruzafa (L'Eixample)"}
                    placeholder="Ruzafa, Benimaclet..."
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Bedrooms</label>
                  <input
                    name="bedrooms"
                    type="number"
                    defaultValue={2}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Bathrooms</label>
                  <input
                    name="bathrooms"
                    type="number"
                    defaultValue={1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Area (m²)</label>
                  <input
                    name="usefulSqm"
                    type="number"
                    defaultValue={75}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Assigned Partner</label>
                  <select
                    name="assignedTo"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  >
                    <option value="Both">Both (Patryk & Marlena)</option>
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
                <div>
                  <label className="block text-stone-700 font-semibold mb-1">Extra Guarantee (Months)</label>
                  <input
                    name="guaranteeMonths"
                    type="number"
                    max={2}
                    defaultValue={1}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex items-center gap-2 text-stone-700">
                  <input type="checkbox" name="hasElevator" defaultChecked className="accent-terracotta-600 rounded" /> Has Elevator
                </label>
                <label className="flex items-center gap-2 text-stone-700">
                  <input type="checkbox" name="hasTerrace" defaultChecked className="accent-terracotta-600 rounded" /> Has Terrace / Balcony
                </label>
                <label className="flex items-center gap-2 text-stone-700">
                  <input type="checkbox" name="hasAc" defaultChecked className="accent-terracotta-600 rounded" /> Has AC
                </label>
                <label className="flex items-center gap-2 text-stone-700">
                  <input type="checkbox" name="allowsPets" defaultChecked className="accent-terracotta-600 rounded" /> 🐾 Allows Pets
                </label>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">Listing URL</label>
                <input
                  name="sourceUrl"
                  defaultValue={prefilledData.sourceUrl || ""}
                  placeholder="https://www.idealista.com/inmueble/..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-900 text-xs font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-stone-100 text-stone-700 hover:bg-stone-200 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-terracotta-600 hover:bg-terracotta-700 text-white font-semibold text-xs cursor-pointer shadow-sm"
                >
                  Save Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Landlord Inquiry Generator Modal */}
      <InquiryGeneratorModal
        property={inquiryProperty}
        isOpen={!!inquiryProperty}
        onClose={() => setInquiryProperty(null)}
        onMarkContacted={handleMarkPropertyContacted}
      />

      {/* Schedule Property Viewing Modal */}
      <ScheduleViewingModal
        property={viewingProperty}
        isOpen={!!viewingProperty}
        onClose={() => setViewingProperty(null)}
        onSchedule={handleScheduleViewing}
        isPending={isPending}
      />

      {/* Spanish Tenant Solvency & Seguro de Impago Dossier Modal */}
      <SolvencyDossierModal
        isOpen={isSolvencyModalOpen}
        onClose={() => setIsSolvencyModalOpen(false)}
        initialTargetRent={solvencyProperty?.price || 1200}
        initialNeighborhood={solvencyProperty?.neighborhood || "Valencia"}
        initialPropertyTitle={solvencyProperty?.title || "Piso en Valencia"}
      />

      {/* Valencia Rental Contract & LAU 12/2023 Auditor Modal */}
      <LauContractAuditorModal
        isOpen={isLauModalOpen}
        onClose={() => setIsLauModalOpen(false)}
        initialRent={lauAuditProperty?.price || 1200}
        propertyTitle={lauAuditProperty ? `${lauAuditProperty.title} (${lauAuditProperty.neighborhood})` : "Piso en Ruzafa / Valencia"}
      />
    </div>
  );
}
