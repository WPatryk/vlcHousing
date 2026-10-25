"use client";

import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";


import React, { useState, useTransition } from "react";
import {
  FuelExpenseEntry,
  TollExpenseEntry,
  StintLogEntry,
  calculateTransitExpenseVariance,
  calculateStintTelemetry,
  calculateStintPace,
  checkRestCompliance,
  getDefaultFuelEntries,
  getDefaultTollWaypoints,
  getDefaultStints,
  ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR,
  DEFAULT_FX_PLN_EUR,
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
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"variance" | "fuel" | "tolls" | "stints">("variance");
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Map database records or fallback to default canonical entries
  const initialFuelLogs: FuelExpenseEntry[] =
    transitReceipts.filter((r) => r.category === "fuel").length > 0
      ? transitReceipts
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
          }))
      : getDefaultFuelEntries();

  const initialTollLogs: TollExpenseEntry[] =
    transitReceipts.filter((r) => r.category === "toll").length > 0
      ? transitReceipts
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
          }))
      : getDefaultTollWaypoints();

  const initialStints: StintLogEntry[] =
    transitLogs.length > 0
      ? transitLogs.map((l) => ({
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
        }))
      : getDefaultStints();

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
    otherExpensesEur: 300, // 3 hotel nights baseline
    targetBudgetEur: ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR,
    fxPlnEur: DEFAULT_FX_PLN_EUR,
  });

  const stintTelemetry = calculateStintTelemetry({
    stints,
    totalRouteKm: DEFAULT_ROUTE_TOTAL_KM,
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
      setSyncStatus("Synchronized with Relocation Expenses under Fuel & Tolls!");
      setTimeout(() => setSyncStatus(null), 4000);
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
              Route A Waypoint Telemetry & Expense Variance
            </h3>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Real-time fuel fill-ups, motorway toll receipts, and pace telemetry vs €662.33 (2,848 zł) runway.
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
            Overview
          </button>
          <button
            onClick={() => setActiveTab("fuel")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "fuel"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Fuel Logs ({fuelLogs.length})
          </button>
          <button
            onClick={() => setActiveTab("tolls")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "tolls"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Tolls ({tollLogs.length})
          </button>
          <button
            onClick={() => setActiveTab("stints")}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "stints"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Stints ({stints.length})
          </button>
        </div>
      </div>

      {/* Sync Banner Status */}
      {syncStatus && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-2.5 rounded-2xl flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* Overview & Variance Tab */}
      {activeTab === "variance" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                Runway Target
              </span>
              <div className="text-xl font-serif font-bold text-stone-900 font-mono">
                €{varianceReport.budgetBaselineEur.toFixed(2)}
              </div>
              <p className="text-[11px] text-stone-500 font-mono">~{varianceReport.budgetBaselinePln.toFixed(0)} PLN</p>
            </div>

            <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                Actual Spent So Far
              </span>
              <div className="text-xl font-serif font-bold text-amber-900 font-mono">
                €{varianceReport.totalActualSpentEur.toFixed(2)}
              </div>
              <p className="text-[11px] text-stone-500 font-mono">
                ~{varianceReport.totalActualSpentPln.toFixed(0)} PLN (Fuel+Tolls+Hotels)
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
                  Variance
                </span>
                {varianceReport.isOverBudget ? (
                  <TrendingUp className="w-4 h-4 text-red-600" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-emerald-600" />
                )}
              </div>
              <div className="text-xl font-serif font-bold font-mono">
                {varianceReport.varianceEur >= 0 ? "+" : ""}€{varianceReport.varianceEur.toFixed(2)}
              </div>
              <p className="text-[11px] font-medium font-mono">
                {varianceReport.isOverBudget
                  ? `+${varianceReport.variancePln.toFixed(0)} PLN (${varianceReport.variancePercentage}% Over)`
                  : `€${varianceReport.remainingBudgetEur.toFixed(2)} (${varianceReport.remainingBudgetPln.toFixed(0)} PLN buffer)`}
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                Average Fuel Price
              </span>
              <div className="text-xl font-serif font-bold text-stone-900 font-mono">
                €{varianceReport.avgFuelPriceEur.toFixed(2)}/L
              </div>
              <p className="text-[11px] text-stone-500">Across {varianceReport.totalFuelLiters} Litres</p>
            </div>
          </div>

          {/* Tolls by country breakdown */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-serif font-bold text-stone-800">
                Corridor Toll Breakdown by Country
              </h4>
              <button
                onClick={handleSyncExpenses}
                disabled={isPending}
                className="min-h-[44px] text-xs text-amber-800 hover:text-amber-900 font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-50 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`} /> Sync to Runway Expenses
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇵🇱 POLAND (A2)</span>
                <div className="font-bold text-stone-900 font-mono">€{varianceReport.tollBreakdownByCountry.PL.toFixed(2)}</div>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇩🇪 GERMANY (Autobahn)</span>
                <div className="font-bold text-emerald-700 font-mono">€0.00 (Free)</div>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇫🇷 FRANCE (A36/A9)</span>
                <div className="font-bold text-stone-900 font-mono">€{varianceReport.tollBreakdownByCountry.FR.toFixed(2)}</div>
              </div>
              <div className="p-2 bg-white rounded-xl border border-stone-200">
                <span className="text-stone-500 font-mono text-[10px]">🇪🇸 SPAIN (AP-7)</span>
                <div className="font-bold text-emerald-700 font-mono">€0.00 (Toll-Free)</div>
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
              placeholder="Station (e.g. Orlen Konin)"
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
              <option value="PL">🇵🇱 Poland</option>
              <option value="DE">🇩🇪 Germany</option>
              <option value="FR">🇫🇷 France</option>
              <option value="ES">🇪🇸 Spain</option>
            </select>
            <input
              type="number"
              step="0.1"
              placeholder="Liters"
              value={newFuelLiters}
              onChange={(e) => setNewFuelLiters(e.target.value)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
            />
            <input
              type="number"
              step="0.01"
              placeholder="€ / Liter"
              value={newFuelPrice}
              onChange={(e) => setNewFuelPrice(e.target.value)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
            />
            <button
              type="submit"
              disabled={isPending}
              className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Log Fuel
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
                      {log.liters} L @ €{log.pricePerLiterEur.toFixed(2)}/L
                      {log.odometerKm ? ` • ${log.odometerKm} km` : ""}
                      {log.payer ? ` • 👤 ${log.payer}` : ""}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <strong className="font-mono text-stone-900 text-sm">€{log.totalCostEur.toFixed(2)}</strong>
                  <button
                    onClick={() => handleRemoveFuel(log.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                    title="Remove fuel log"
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
              placeholder="Highway section (e.g. A36 Mulhouse)"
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
              <option value="PL">🇵🇱 Poland (A2)</option>
              <option value="DE">🇩🇪 Germany (0€)</option>
              <option value="FR">🇫🇷 France (A36/A9)</option>
              <option value="ES">🇪🇸 Spain (AP-7 Free)</option>
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Amount €"
              value={newTollEur}
              onChange={(e) => setNewTollEur(e.target.value)}
              className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono"
            />
            <button
              type="submit"
              disabled={isPending}
              className="min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Log Toll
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
                        Télépéage / Fulli Badge
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <strong className={`font-mono text-sm ${toll.amountEur === 0 ? "text-emerald-700" : "text-stone-900"}`}>
                    {toll.amountEur === 0 ? "€0.00 (Free)" : `€${toll.amountEur.toFixed(2)}`}
                  </strong>
                  <button
                    onClick={() => handleRemoveToll(toll.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                    title="Remove toll"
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
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">Driving Time</span>
              <div className="text-lg font-serif font-bold text-stone-900 font-mono">
                {Math.floor(stintTelemetry.totalDrivingMinutes / 60)}h {stintTelemetry.totalDrivingMinutes % 60}m
              </div>
              <p className="text-[11px] text-stone-500">{stintTelemetry.totalRestMinutes} min rest logged</p>
            </div>
            <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">Average Pace</span>
              <div className="text-lg font-serif font-bold text-amber-800 font-mono">
                {stintTelemetry.avgSpeedKmh} km/h
              </div>
              <p className="text-[11px] text-stone-500">Distance covered: {stintTelemetry.totalDistanceCoveredKm} km</p>
            </div>
            <div className="bg-stone-50 border border-stone-200 p-3.5 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 font-mono">Est. Remaining Driving</span>
              <div className="text-lg font-serif font-bold text-stone-900 font-mono">
                ~{Math.floor(stintTelemetry.estimatedRemainingDrivingMinutes / 60)}h {stintTelemetry.estimatedRemainingDrivingMinutes % 60}m
              </div>
              <p className="text-[11px] text-stone-500">Remaining: {stintTelemetry.remainingDistanceKm} km</p>
            </div>
          </div>

          {/* Add Stint Form with 1-Click Arrival Timestamp */}
          <form onSubmit={handleAddStint} className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
              <h4 className="text-xs font-serif font-bold text-stone-900 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-amber-800" /> Log Driver Stint
              </h4>
              <button
                type="button"
                onClick={() => setNewStintArrTime(new Date().toISOString())}
                className="min-h-[44px] text-[11px] bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-amber-600" /> 1-Click Arrival Timestamp
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-600 font-mono mb-1">
                  Leg & Driver
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={newStintLeg}
                    onChange={(e) => setNewStintLeg(Number(e.target.value))}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2 py-1 text-xs text-stone-900"
                  >
                    <option value={1}>Leg 1</option>
                    <option value={2}>Leg 2</option>
                    <option value={3}>Leg 3</option>
                    <option value={4}>Leg 4</option>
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
                  Start / End Locations
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="Start"
                    value={newStintStartLoc}
                    onChange={(e) => setNewStintStartLoc(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900"
                    required
                  />
                  <input
                    type="text"
                    placeholder="End"
                    value={newStintEndLoc}
                    onChange={(e) => setNewStintEndLoc(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-600 font-mono mb-1">
                  Odometer Start / End Km
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    placeholder="Start Km"
                    value={newStintStartKm}
                    onChange={(e) => setNewStintStartKm(e.target.value)}
                    className="min-h-[44px] bg-white border border-stone-200 rounded-xl px-2.5 py-1 text-xs text-stone-900 font-mono"
                  />
                  <input
                    type="number"
                    placeholder="End Km"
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
                  <Plus className="w-3.5 h-3.5" /> Save Stint
                </button>
              </div>
            </div>
          </form>

          {/* Recorded Stints List */}
          <div className="space-y-2">
            <h4 className="text-xs font-serif font-bold text-stone-900">Recorded Stints</h4>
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
                            ⚡ {pace.speedKmh} km/h ({Math.floor(pace.durationMinutes / 60)}h {pace.durationMinutes % 60}m)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-stone-500 text-[11px]">
                          {stint.startKm} - {stint.endKm} km ({distance} km)
                        </span>
                        <button
                          onClick={() => handleRemoveStint(stint.id)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                          title="Remove stint"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {restCompliance && !restCompliance.isCompliant && (
                      <div className="flex items-center gap-1 text-[11px] text-amber-700 font-medium mt-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>{restCompliance.warning}</span>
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

