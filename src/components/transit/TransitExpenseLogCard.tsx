"use client";

import { useTripCosts } from "@/lib/TripCostContext";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatDuration, formatMoney } from "@/lib/i18n/trip_format";
import { formatNumber } from "@/lib/calculators/currency_converter";


import React, { useState, useTransition } from "react";
import {
  FuelExpenseEntry,
  TollExpenseEntry,
  StintLogEntry,
  calculateTransitExpenseVariance,
  calculateStintTelemetry,
  calculateStintPace,
  checkRestCompliance,
  MAX_SAFE_STINT_KM,
  MAX_SAFE_STINT_MINUTES,
} from "@/lib/calculators/transit_expense_log";
import {
  addTransitLogAction,
  deleteTransitLogAction,
  addTransitReceiptAction,
  deleteTransitReceiptAction,
  syncTransitReceiptsToExpensesAction,
} from "@/app/actions";
import { TransitLog, TransitReceipt } from "@/db/schema";
import {
  Fuel,
  Receipt,
  Navigation,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Clock,
  Gauge,
  MapPin,
  Car,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Zap,
} from "lucide-react";

const SYNC_NOTICE_MS = 4000;
const MINUTES_PER_HOUR = 60;

interface TransitExpenseLogCardProps {
  selectedPartner?: string;
  transitLogs?: TransitLog[];
  transitReceipts?: TransitReceipt[];
}

export function TransitExpenseLogCard({
  selectedPartner,
  transitLogs = [],
  transitReceipts = [],
}: TransitExpenseLogCardProps) {
  const { budget, plan, fxPlnEur } = useTripCosts();
  const { t, language } = useLanguage();
  const copy = t.transitExpense;
  const money = (amount: number) => formatMoney(amount, language);
  const pln = (amount: number) => formatMoney(amount, language, { currency: "PLN" });
  const duration = (minutes: number) => formatDuration(minutes, t.roadTrip);
  const payerName = (payer: string) => payer === "Both" ? copy.payerBoth : payer;
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"variance" | "fuel" | "tolls" | "stints">("variance");
  const [isSynced, setIsSynced] = useState(false);

  const initialFuelLogs: FuelExpenseEntry[] =
    transitReceipts
          .filter((r) => r.category === "fuel")
          .map((r) => ({
            id: String(r.id),
            timestamp: r.timestamp,
            location: r.locationOrHighway,
            country: (r.country as any) || "FR",
            liters: r.liters || 0,
            pricePerLiterEur: r.pricePerLiterEur || 0,
            totalCostEur: r.amountEur,
            odometerKm: r.odometerKm || undefined,
            receiptRef: r.receiptRef || undefined,
            payer: (r.payer as any) || "Both",
          }));

  const initialTollLogs: TollExpenseEntry[] =
    transitReceipts
          .filter((r) => r.category === "toll")
          .map((r) => ({
            id: String(r.id),
            timestamp: r.timestamp,
            highwayName: r.locationOrHighway,
            country: (r.country as any) || "FR",
            amountEur: r.amountEur,
            currencyOriginal: r.currencyOriginal || undefined,
            amountOriginal: r.amountOriginal || undefined,
            receiptRef: r.receiptRef || undefined,
            isElectronicBadge: Boolean(r.isElectronicBadge),
            payer: (r.payer as any) || "Both",
          }));

  const initialStints: StintLogEntry[] =
    transitLogs.map((l) => ({
          id: String(l.id),
          legNumber: l.legNumber,
          driver: (l.driver as any) || "Patryk",
          departureTime: l.departureTime,
          arrivalTime: l.arrivalTime || undefined,
          startLocation: l.startLocation,
          endLocation: l.endLocation,
          startKm: l.startKm,
          endKm: l.endKm,
          restStopDurationMinutes: l.restStopDurationMinutes || 0,
          notes: l.notes || undefined,
          gpsLatitude: l.gpsLatitude || undefined,
          gpsLongitude: l.gpsLongitude || undefined,
        }));

  const [fuelLogs, setFuelLogs] = useState<FuelExpenseEntry[]>(initialFuelLogs);
  const [tollLogs, setTollLogs] = useState<TollExpenseEntry[]>(initialTollLogs);
  const [stints, setStints] = useState<StintLogEntry[]>(initialStints);

  // Form states for quick add
  const [newFuelLoc, setNewFuelLoc] = useState("");
  const [newFuelCountry, setNewFuelCountry] = useState<"PL" | "DE" | "FR" | "ES">("FR");
  const [newFuelLiters, setNewFuelLiters] = useState("48.0");
  const [newFuelPrice, setNewFuelPrice] = useState("1.75");
  const [newFuelOdometer, setNewFuelOdometer] = useState("");
  const [newFuelPayer, setNewFuelPayer] = useState<"Patryk" | "Marlena" | "Both">("Patryk");

  const [newTollName, setNewTollName] = useState("");
  const [newTollCountry, setNewTollCountry] = useState<"PL" | "DE" | "FR" | "ES">("FR");
  const [newTollEur, setNewTollEur] = useState("24.80");
  const [newTollBadge, setNewTollBadge] = useState(true);
  const [newTollPayer, setNewTollPayer] = useState<"Patryk" | "Marlena" | "Both">("Patryk");

  // Stint Form
  const [newStintLeg, setNewStintLeg] = useState<number>(1);
  const [newStintDriver, setNewStintDriver] = useState<"Patryk" | "Marlena">("Patryk");
  const [newStintStartLoc, setNewStintStartLoc] = useState("");
  const [newStintEndLoc, setNewStintEndLoc] = useState("");
  const [newStintStartKm, setNewStintStartKm] = useState("0");
  const [newStintEndKm, setNewStintEndKm] = useState("480");
  const [newStintDepTime, setNewStintDepTime] = useState("");
  const [newStintArrTime, setNewStintArrTime] = useState("");
  const [newStintRestMin, setNewStintRestMin] = useState("20");
  const [newStintNotes, setNewStintNotes] = useState("");

  const varianceReport = calculateTransitExpenseVariance({
    fuelLogs,
    tollLogs,
    targetBudgetEur: budget.totalEur,
    fxPlnEur,
  });

  const stintTelemetry = calculateStintTelemetry({
    stints,
    totalRouteKm: plan.totals.km,
  });

  const handleAddFuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFuelLoc.trim()) return;
    const liters = parseFloat(newFuelLiters) || 0;
    const price = parseFloat(newFuelPrice) || 0;
    const totalCostEur = Math.round(liters * price * 100) / 100;
    const odo = newFuelOdometer ? parseFloat(newFuelOdometer) : undefined;
    const timestamp = new Date().toISOString();

    const newEntry: FuelExpenseEntry = {
      id: `fuel-${Date.now()}`,
      timestamp,
      location: newFuelLoc.trim(),
      country: newFuelCountry,
      liters,
      pricePerLiterEur: price,
      totalCostEur,
      odometerKm: odo,
      payer: newFuelPayer,
    };

    setFuelLogs((prev) => [...prev, newEntry]);
    setNewFuelLoc("");

    startTransition(async () => {
      await addTransitReceiptAction({
        category: "fuel",
        timestamp,
        locationOrHighway: newEntry.location,
        country: newEntry.country,
        amountEur: newEntry.totalCostEur,
        liters: newEntry.liters,
        pricePerLiterEur: newEntry.pricePerLiterEur,
        odometerKm: newEntry.odometerKm,
        payer: newEntry.payer,
        syncToRelocationExpenses: true,
      });
    });
  };

  const handleRemoveFuel = async (id: string) => {
    setFuelLogs((prev) => prev.filter((f) => f.id !== id));
    const numId = parseInt(id, 10);
    if (!isNaN(numId)) {
      startTransition(async () => {
        await deleteTransitReceiptAction(numId, true);
      });
    }
  };

  const handleAddToll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTollName.trim()) return;
    const amountEur = parseFloat(newTollEur) || 0;
    const timestamp = new Date().toISOString();

    const newEntry: TollExpenseEntry = {
      id: `toll-${Date.now()}`,
      timestamp,
      highwayName: newTollName.trim(),
      country: newTollCountry,
      amountEur,
      isElectronicBadge: newTollBadge,
      payer: newTollPayer,
    };

    setTollLogs((prev) => [...prev, newEntry]);
    setNewTollName("");

    startTransition(async () => {
      await addTransitReceiptAction({
        category: "toll",
        timestamp,
        locationOrHighway: newEntry.highwayName,
        country: newEntry.country,
        amountEur: newEntry.amountEur,
        isElectronicBadge: newEntry.isElectronicBadge,
        payer: newEntry.payer,
        syncToRelocationExpenses: true,
      });
    });
  };

  const handleRemoveToll = async (id: string) => {
    setTollLogs((prev) => prev.filter((t) => t.id !== id));
    const numId = parseInt(id, 10);
    if (!isNaN(numId)) {
      startTransition(async () => {
        await deleteTransitReceiptAction(numId, true);
      });
    }
  };

  const handleAddStint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStintStartLoc.trim() || !newStintEndLoc.trim()) return;
    const startKm = parseFloat(newStintStartKm) || 0;
    const endKm = parseFloat(newStintEndKm) || 0;
    const depTime = newStintDepTime || new Date().toISOString();
    const arrTime = newStintArrTime || undefined;
    const restMin = parseInt(newStintRestMin, 10) || 0;

    const newStint: StintLogEntry = {
      id: `stint-${Date.now()}`,
      legNumber: newStintLeg,
      driver: newStintDriver,
      departureTime: depTime,
      arrivalTime: arrTime,
      startLocation: newStintStartLoc.trim(),
      endLocation: newStintEndLoc.trim(),
      startKm,
      endKm,
      restStopDurationMinutes: restMin,
      notes: newStintNotes.trim() || undefined,
    };

    setStints((prev) => [...prev, newStint]);
    setNewStintStartLoc("");
    setNewStintEndLoc("");
    setNewStintNotes("");

    startTransition(async () => {
      await addTransitLogAction({
        legNumber: newStint.legNumber,
        driver: newStint.driver,
        departureTime: newStint.departureTime,
        arrivalTime: newStint.arrivalTime,
        startLocation: newStint.startLocation,
        endLocation: newStint.endLocation,
        startKm: newStint.startKm,
        endKm: newStint.endKm,
        restStopDurationMinutes: newStint.restStopDurationMinutes,
        notes: newStint.notes,
      });
    });
  };

  const handleRemoveStint = async (id: string) => {
    setStints((prev) => prev.filter((s) => s.id !== id));
    const numId = parseInt(id, 10);
    if (!isNaN(numId)) {
      startTransition(async () => {
        await deleteTransitLogAction(numId);
      });
    }
  };

  const handleSyncExpenses = () => {
    startTransition(async () => {
      await syncTransitReceiptsToExpensesAction();
      setIsSynced(true);
      setTimeout(() => setIsSynced(false), SYNC_NOTICE_MS);
    });
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
      {/* Top Banner & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
              <Gauge className="w-4 h-4" />
            </div>
            <h3 className="text-base font-serif font-bold text-stone-900">
              {copy.title}
            </h3>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            {t.routeCosts.expenseBaseline}: {money(budget.totalEur)}. {budget.isEstimate && t.routeCosts.estimateNote}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap bg-stone-100 p-1 rounded-2xl gap-1 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("variance")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "variance"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {copy.tabOverview}
          </button>
          <button
            onClick={() => setActiveTab("fuel")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "fuel"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {fillTemplate(copy.tabFuel, { count: fuelLogs.length })}
          </button>
          <button
            onClick={() => setActiveTab("tolls")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "tolls"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {fillTemplate(copy.tabTolls, { count: tollLogs.length })}
          </button>
          <button
            onClick={() => setActiveTab("stints")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "stints"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {fillTemplate(copy.tabDriving, { count: stints.length })}
          </button>
        </div>
      </div>

      {/* Sync Banner Status */}
      {isSynced && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-2.5 rounded-2xl flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span role="status">{copy.synced}</span>
        </div>
      )}

      {/* Overview & Variance Tab */}
      {activeTab === "variance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                {copy.plannedBudget}
              </span>
              <div className="text-xl font-serif font-bold text-stone-900 font-mono">
                <span data-testid="route-budget">{money(varianceReport.budgetBaselineEur)}</span>
              </div>
              <p className="text-[11px] text-stone-500 font-mono">~{pln(Math.round(varianceReport.budgetBaselinePln))}</p>
            </div>

            <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                {copy.spent}
              </span>
              <div className="text-xl font-serif font-bold text-amber-900 font-mono">
                {money(varianceReport.totalActualSpentEur)}
              </div>
              <p className="text-[11px] text-stone-500 font-mono">
                ~{pln(Math.round(varianceReport.totalActualSpentPln))} ({t.routeCosts.receiptSpending})
              </p>
            </div>

            <div
              className={`border rounded-2xl p-4 space-y-1 ${
                varianceReport.isOverBudget
                  ? "bg-red-50 border-red-200 text-red-900"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider font-mono">
                  {copy.difference}
                </span>
                {varianceReport.isOverBudget ? (
                  <TrendingUp className="w-4 h-4 text-red-600" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-emerald-600" />
                )}
              </div>
              <div className="text-xl font-serif font-bold font-mono">
                {formatMoney(varianceReport.varianceEur, language, { isSigned: true })}
              </div>
              <p data-testid="remaining-budget" className="text-[11px] font-medium font-mono">
                {varianceReport.isOverBudget
                  ? fillTemplate(copy.overBy, { amount: formatMoney(Math.round(varianceReport.variancePln), language, { currency: "PLN", isSigned: true }), percent: formatNumber(varianceReport.variancePercentage, 0, language) })
                  : fillTemplate(copy.leftOver, { amount: money(varianceReport.remainingBudgetEur), pln: pln(Math.round(varianceReport.remainingBudgetPln)) })}
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                {copy.avgFuel}
              </span>
              <div className="text-xl font-serif font-bold text-stone-900 font-mono">
                {fillTemplate(copy.perLitre, { amount: money(varianceReport.avgFuelPriceEur) })}
              </div>
              <p className="text-[11px] text-stone-500">{fillTemplate(copy.fromLitres, { litres: formatNumber(varianceReport.totalFuelLiters, 1, language) })}</p>
            </div>
          </div>

          {/* Tolls by country breakdown */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-serif font-bold text-stone-800">
                {copy.tollsByCountry}
              </h4>
              <button
                onClick={handleSyncExpenses}
                disabled={isPending}
                className="min-h-[44px] text-xs text-amber-800 hover:text-amber-900 font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-50 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`} /> {copy.copyToExpenses}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇵🇱 {copy.roadPL}</span>
                <div className="font-bold text-stone-900 font-mono">{money(varianceReport.tollBreakdownByCountry.PL)}</div>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇩🇪 {copy.roadDE}</span>
                <div className="font-bold text-emerald-700 font-mono">{money(0)} ({copy.free})</div>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇫🇷 {copy.roadFR}</span>
                <div className="font-bold text-stone-900 font-mono">{money(varianceReport.tollBreakdownByCountry.FR)}</div>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇪🇸 {copy.roadES}</span>
                <div className="font-bold text-emerald-700 font-mono">{money(0)} ({copy.free})</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fuel Logs Tab */}
      {activeTab === "fuel" && (
        <div className="space-y-4">
          <form onSubmit={handleAddFuel} className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
            <input
              type="text"
              placeholder={copy.station}
              aria-label={copy.station}
              value={newFuelLoc}
              onChange={(e) => setNewFuelLoc(e.target.value)}
              className="sm:col-span-2 min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900"
              required
            />
            <select
              value={newFuelCountry}
              onChange={(e) => setNewFuelCountry(e.target.value as any)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900"
            >
              {(["PL", "DE", "FR", "ES"] as const).map(code => <option key={code} value={code}>{copy[`country${code}`]}</option>)}
            </select>
            <input
              type="number"
              step="0.1"
              placeholder={copy.litres}
              aria-label={copy.litres}
              value={newFuelLiters}
              onChange={(e) => setNewFuelLiters(e.target.value)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
            />
            <input
              type="number"
              step="0.01"
              placeholder={copy.pricePerLitre}
              aria-label={copy.pricePerLitre}
              value={newFuelPrice}
              onChange={(e) => setNewFuelPrice(e.target.value)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
            />
            <button
              type="submit"
              disabled={isPending}
              className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {copy.addFuel}
            </button>
          </form>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
            {fuelLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-3.5 hover:bg-stone-50/80 transition-colors text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-base">
                    {log.country === "PL" ? "🇵🇱" : log.country === "DE" ? "🇩🇪" : log.country === "FR" ? "🇫🇷" : "🇪🇸"}
                  </span>
                  <div>
                    <strong className="text-stone-900 block">{log.location}</strong>
                    <span className="text-stone-500 font-mono text-[11px]">
                      {fillTemplate(copy.fuelLine, { litres: formatNumber(log.liters, 1, language), price: money(log.pricePerLiterEur) })}
                      {log.odometerKm ? ` • ${formatNumber(log.odometerKm, 0, language)} km` : ""}
                      {log.payer ? ` • 👤 ${payerName(log.payer)}` : ""}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <strong className="font-mono text-stone-900 text-sm">{money(log.totalCostEur)}</strong>
                  <button
                    onClick={() => handleRemoveFuel(log.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                    title={copy.removeFuel}
                    aria-label={copy.removeFuel}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tolls Tab */}
      {activeTab === "tolls" && (
        <div className="space-y-4">
          <form onSubmit={handleAddToll} className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
            <input
              type="text"
              placeholder={copy.tollSection}
              aria-label={copy.tollSection}
              value={newTollName}
              onChange={(e) => setNewTollName(e.target.value)}
              className="sm:col-span-2 min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900"
              required
            />
            <select
              value={newTollCountry}
              onChange={(e) => setNewTollCountry(e.target.value as any)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900"
            >
              <option value="PL">{copy.roadPL}</option>
              <option value="DE">{copy.roadDE} · {copy.free}</option>
              <option value="FR">{copy.roadFR}</option>
              <option value="ES">{copy.roadES} · {copy.free}</option>
            </select>
            <input
              type="number"
              step="0.01"
              placeholder={copy.amount}
              aria-label={copy.amount}
              value={newTollEur}
              onChange={(e) => setNewTollEur(e.target.value)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
            />
            <button
              type="submit"
              disabled={isPending}
              className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {copy.addToll}
            </button>
          </form>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
            {tollLogs.map((toll) => (
              <div key={toll.id} className="flex items-center justify-between p-3.5 hover:bg-stone-50/80 transition-colors text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-base">
                    {toll.country === "PL" ? "🇵🇱" : toll.country === "DE" ? "🇩🇪" : toll.country === "FR" ? "🇫🇷" : "🇪🇸"}
                  </span>
                  <div>
                    <strong className="text-stone-900 block">{toll.highwayName}</strong>
                    {toll.isElectronicBadge && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                        {copy.tollTag}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <strong className={`font-mono text-sm ${toll.amountEur === 0 ? "text-emerald-700" : "text-stone-900"}`}>
                    {toll.amountEur === 0 ? `${money(0)} (${copy.free})` : money(toll.amountEur)}
                  </strong>
                  <button
                    onClick={() => handleRemoveToll(toll.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                    title={copy.removeToll}
                    aria-label={copy.removeToll}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stints & Telemetry Tab */}
      {activeTab === "stints" && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">{copy.drivingTime}</span>
              <div className="text-lg font-serif font-bold text-stone-900 font-mono">
                {duration(stintTelemetry.totalDrivingMinutes)}
              </div>
              <p className="text-[11px] text-stone-500">{fillTemplate(copy.breaksLogged, { duration: duration(stintTelemetry.totalRestMinutes) })}</p>
            </div>
            <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">{copy.avgSpeed}</span>
              <div className="text-lg font-serif font-bold text-amber-800 font-mono">
                {formatNumber(stintTelemetry.avgSpeedKmh, 0, language)} km/h
              </div>
              <p className="text-[11px] text-stone-500">{fillTemplate(copy.distanceDriven, { km: formatNumber(stintTelemetry.totalDistanceCoveredKm, 0, language) })}</p>
            </div>
            <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">{copy.remainingDriving}</span>
              <div className="text-lg font-serif font-bold text-stone-900 font-mono">
                ~{duration(stintTelemetry.estimatedRemainingDrivingMinutes)}
              </div>
              <p className="text-[11px] text-stone-500">{fillTemplate(copy.remainingKm, { km: formatNumber(stintTelemetry.remainingDistanceKm, 0, language) })}</p>
            </div>
          </div>

          {/* Add Stint Form with 1-Click Arrival Timestamp */}
          <form onSubmit={handleAddStint} className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
              <h4 className="text-xs font-serif font-bold text-stone-900 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-amber-800" /> {copy.recordStretch}
              </h4>
              <button
                type="button"
                onClick={() => setNewStintArrTime(new Date().toISOString())}
                className="min-h-[44px] text-[11px] bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-amber-600" /> {newStintArrTime ? copy.arrivalSet : copy.arrivalNow}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-600 font-mono mb-1">
                  {copy.stretchDriver}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={newStintLeg}
                    onChange={(e) => setNewStintLeg(Number(e.target.value))}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2 py-1 text-xs text-stone-900"
                  >
                    {[1, 2, 3, 4].map(number => <option key={number} value={number}>{fillTemplate(copy.stretchNumber, { number })}</option>)}
                  </select>
                  <select
                    value={newStintDriver}
                    onChange={(e) => setNewStintDriver(e.target.value as any)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2 py-1 text-xs text-stone-900"
                  >
                    <option value="Patryk">Patryk</option>
                    <option value="Marlena">Marlena</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-600 font-mono mb-1">
                  {copy.fromTo}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder={copy.from}
                    aria-label={copy.from}
                    value={newStintStartLoc}
                    onChange={(e) => setNewStintStartLoc(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900"
                    required
                  />
                  <input
                    type="text"
                    placeholder={copy.to}
                    aria-label={copy.to}
                    value={newStintEndLoc}
                    onChange={(e) => setNewStintEndLoc(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-600 font-mono mb-1">
                  {copy.odometerRange}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    placeholder={copy.startKm}
                    aria-label={copy.startKm}
                    value={newStintStartKm}
                    onChange={(e) => setNewStintStartKm(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                  <input
                    type="number"
                    placeholder={copy.endKm}
                    aria-label={copy.endKm}
                    value={newStintEndKm}
                    onChange={(e) => setNewStintEndKm(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {copy.saveStretch}
                </button>
              </div>
            </div>
          </form>

          {/* Recorded Stints List */}
          <div className="space-y-2">
            <h4 className="text-xs font-serif font-bold text-stone-900">{copy.recorded}</h4>
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
              {stints.map((stint) => {
                const distance = Math.max(0, stint.endKm - stint.startKm);
                const pace = stint.arrivalTime ? calculateStintPace(stint.departureTime, stint.arrivalTime, distance) : null;
                const restCompliance = pace ? checkRestCompliance(pace.durationMinutes, distance) : null;

                return (
                  <div key={stint.id} className="p-3.5 hover:bg-stone-50/80 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                          {stint.driver}
                        </span>
                        <strong className="text-stone-900">
                          {stint.startLocation} ➔ {stint.endLocation}
                        </strong>
                        {pace && (
                          <span className="text-[10px] font-mono bg-stone-100 border border-stone-200 text-stone-700 px-2 py-0.5 rounded-md">
                            ⚡ {formatNumber(pace.speedKmh, 0, language)} km/h ({duration(pace.durationMinutes)})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-stone-500 text-[11px]">
                          {formatNumber(stint.startKm, 0, language)}–{formatNumber(stint.endKm, 0, language)} km ({formatNumber(distance, 0, language)} km)
                        </span>
                        <button
                          onClick={() => handleRemoveStint(stint.id)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                          title={copy.removeStretch}
                          aria-label={copy.removeStretch}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {restCompliance && !restCompliance.isCompliant && (
                      <div className="flex items-center gap-1 text-[11px] text-amber-700 font-medium mt-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>{restCompliance.reason === "duration"
                          ? fillTemplate(copy.restDuration, { hours: formatNumber(MAX_SAFE_STINT_MINUTES / MINUTES_PER_HOUR, 1, language), duration: duration(pace!.durationMinutes) })
                          : fillTemplate(copy.restDistance, { km: MAX_SAFE_STINT_KM, distance: formatNumber(distance, 0, language) })}</span>
                      </div>
                    )}
                    {stint.notes && <p className="text-[11px] text-stone-600 mt-1 italic">{stint.notes}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

