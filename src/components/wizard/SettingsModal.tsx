"use client";
import { useContext } from "react";
import { useRouter } from "next/navigation";
import { TripVersionContext, TripWriteFeedback, assertTripOnline } from "../transit/TripWriteFeedback";

import { useTripDistanceLabel } from "@/lib/TripCostContext";


import React, { useState, useEffect } from "react";
import {
  Settings,
  Calendar,
  HeartHandshake,
  Car,
  Coins,
  Save,
  RotateCcw,
  Check,
  X,
  AlertCircle,
  MapPin,
  Loader2,
} from "lucide-react";
import { showToast } from "@/lib/ui/toast_store";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  RelocationProfileData,
  DEFAULT_RELOCATION_PROFILE,
  calculateProfileDerivedMetrics,
  validateRelocationProfileInput,
  formatRelocationDate,
  normalizeRelocationProfile,
} from "@/lib/calculators/relocation_profile";
import { updateRelocationProfileAction } from "@/app/actions";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile?: RelocationProfileData;
  onProfileSaved?: (profile: RelocationProfileData) => void;
}

function moveDateFailure(result: { error: string; fieldErrors?: Record<string, string[] | undefined> }) {
  return result.fieldErrors?.moveDate?.[0] ?? result.error;
}

function savedSuccessMessage(t: { settings?: { savedSuccess?: string } }) {
  return t.settings?.savedSuccess || "Settings saved successfully!";
}

function saveErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Could not save the arrival date";
}

export function SettingsModal({
  isOpen,
  onClose,
  profile = DEFAULT_RELOCATION_PROFILE,
  onProfileSaved,
}: SettingsModalProps) {
  const { t, language } = useLanguage();
  const routeDistanceLabel = useTripDistanceLabel();
  const version = useContext(TripVersionContext);
  const [expectedPlanVersion, setExpectedPlanVersion] = useState(version);
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"general" | "pets" | "vehicle" | "financial">("general");
  const [formData, setFormData] = useState<RelocationProfileData>(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFormData(profile);
      setExpectedPlanVersion(version);
    }
  }, [profile, isOpen, version]);

  // Keyboard Escape dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const metrics = calculateProfileDerivedMetrics(formData);

  const savedMessage = savedSuccessMessage(t);

  const handleSave = async () => {
    const validation = validateRelocationProfileInput(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({ type: "error", message: "Please correct the relocation settings errors." });
      return;
    }
    setErrors({});
    setIsSaving(true);
    try {
      assertTripOnline();
      const result = await updateRelocationProfileAction({ ...formData, expectedPlanVersion });
      if (!result.success) {
        setErrors({ moveDate: moveDateFailure(result) });
        return;
      }
      setExpectedPlanVersion(result.data.planVersion);
      router.refresh();
      if (onProfileSaved) {
        onProfileSaved(normalizeRelocationProfile(result.data));
      }
      showToast({ type: "success", message: savedMessage });
      setToastMessage(savedMessage);
      setTimeout(() => {
        setToastMessage(null);
      }, 3000);
    } catch (err) {
      setErrors({ moveDate: saveErrorMessage(err) });
      showToast({ type: "error", message: "Failed to update profile." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFormData(DEFAULT_RELOCATION_PROFILE);
    setErrors({});
    setToastMessage(t.settings?.resetSuccess || "Profile reset to default baseline.");
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="bg-[#FAF8F5] border border-stone-300 w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 border border-amber-200 shadow-sm">
              <Settings className="w-5 h-5 text-terracotta-600" />
            </div>
            <div>
              <h2 id="settings-title" className="text-lg font-serif font-bold text-stone-900">
                {t.settings?.modalTitle || "Relocation Profile Settings"}
              </h2>
              <p className="text-xs text-stone-500">
                {t.settings?.modalSubtitle || "Update dynamic move dates, pet profiles, vehicle payload, and household income parameters."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 bg-stone-100/70 border-b border-stone-200 shrink-0 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("general")}
            className={`flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "general"
                ? "bg-white text-terracotta-700 border-terracotta-600 shadow-sm"
                : "text-stone-600 hover:text-stone-900 border-transparent"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{t.settings?.tabGeneral || "Move & Corridor"}</span>
          </button>
          <button
            onClick={() => setActiveTab("pets")}
            className={`flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "pets"
                ? "bg-white text-terracotta-700 border-terracotta-600 shadow-sm"
                : "text-stone-600 hover:text-stone-900 border-transparent"
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>{t.settings?.tabPets || "Pets"}</span>
          </button>
          <button
            onClick={() => setActiveTab("vehicle")}
            className={`flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "vehicle"
                ? "bg-white text-terracotta-700 border-terracotta-600 shadow-sm"
                : "text-stone-600 hover:text-stone-900 border-transparent"
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>{t.settings?.tabVehicle || "Vehicle & Cargo"}</span>
          </button>
          <button
            onClick={() => setActiveTab("financial")}
            className={`flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "financial"
                ? "bg-white text-terracotta-700 border-terracotta-600 shadow-sm"
                : "text-stone-600 hover:text-stone-900 border-transparent"
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{t.settings?.tabFinancial || "Incomes & Rental"}</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {toastMessage && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl text-xs flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{toastMessage}</span>
            </div>
          )}

          {/* TAB 1: General Move Date & Corridor */}
          {activeTab === "general" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="trip-arrival-date" className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.moveDateLabel || "Target arrival date"} *
                  </label>
                  <input
                    id="trip-arrival-date"
                    type="date"
                    value={formData.moveDate}
                    onChange={(e) => setFormData({ ...formData, moveDate: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.moveDate && <TripWriteFeedback message={errors.moveDate} />}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    Dynamic Countdown Status
                  </label>
                  <div className="min-h-[44px] px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 font-mono text-sm font-bold flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-700" />
                    <span>{metrics.countdownDisplay}</span>
                    <span className="text-xs font-sans text-amber-800 ml-auto">({formatRelocationDate(formData.moveDate, language === "pl" ? "pl" : "en")})</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.originCityLabel || "Origin City"}
                  </label>
                  <input
                    type="text"
                    value={formData.originCity}
                    onChange={(e) => setFormData({ ...formData, originCity: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.originCity && <p className="text-xs text-rose-600 font-medium mt-1">{errors.originCity}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.destinationCityLabel || "Destination City"}
                  </label>
                  <input
                    type="text"
                    value={formData.destinationCity}
                    onChange={(e) => setFormData({ ...formData, destinationCity: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.destinationCity && <p className="text-xs text-rose-600 font-medium mt-1">{errors.destinationCity}</p>}
                </div>
              </div>

              <div className="bg-stone-100 rounded-2xl p-4 border border-stone-200 text-xs text-stone-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-terracotta-600" />
                  <span>Route A Itinerary: {formData.originCity} ➔ Nuremberg ➔ Valence ➔ Girona ➔ {formData.destinationCity}</span>
                </div>
                <span className="font-mono font-bold text-amber-800">{routeDistanceLabel}</span>
              </div>
            </div>
          )}

          {/* TAB 2: Pets */}
          {activeTab === "pets" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.petsCountLabel || "Number of Pets"}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.petsCount}
                    onChange={(e) => setFormData({ ...formData, petsCount: parseInt(e.target.value, 10) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.petsCount && <p className="text-xs text-rose-600 font-medium mt-1">{errors.petsCount}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.petsTypeLabel || "Pet Species"}
                  </label>
                  <select
                    value={formData.petsType}
                    onChange={(e) => setFormData({ ...formData, petsType: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm cursor-pointer"
                  >
                    <option value="cats">Cats (Koty)</option>
                    <option value="dogs">Dogs (Psy)</option>
                    <option value="mixed">Mixed (Koty & Psy)</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                  {t.wizard?.petNamesLabel || "Pet Names"}
                </label>
                <input
                  type="text"
                  value={formData.petNames || ""}
                  onChange={(e) => setFormData({ ...formData, petNames: e.target.value })}
                  placeholder="Mimi & Gucio"
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                />
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 leading-relaxed">
                <strong>Statutory Animal Welfare Compliance (Ley 2/2023):</strong> {formData.petsCount} {formData.petsType} ({formData.petNames || "Pets"}) require ISO microchip, EU Pet Passport with rabies vaccine active (&gt;21 days), and local RIVIA veterinary transfer in Valencia within 30 days of arrival.
              </div>
            </div>
          )}

          {/* TAB 3: Vehicle & Cargo */}
          {activeTab === "vehicle" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                  {t.wizard?.vehicleModelLabel || "Car Model"}
                </label>
                <input
                  type="text"
                  value={formData.vehicleModel || ""}
                  onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
                  placeholder="Skoda Octavia Combi"
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.vehicleMaxPayloadLabel || "Max Payload (kg)"}
                  </label>
                  <input
                    type="number"
                    value={formData.vehicleMaxPayloadKg}
                    onChange={(e) => setFormData({ ...formData, vehicleMaxPayloadKg: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.vehicleMaxPayloadKg && <p className="text-xs text-rose-600 font-medium mt-1">{errors.vehicleMaxPayloadKg}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.trunkCapacityLabel || "Trunk Budget (kg)"}
                  </label>
                  <input
                    type="number"
                    value={formData.trunkCapacityKg}
                    onChange={(e) => setFormData({ ...formData, trunkCapacityKg: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.trunkCapacityKg && <p className="text-xs text-rose-600 font-medium mt-1">{errors.trunkCapacityKg}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.passengerWeightLabel || "Passengers (kg)"}
                  </label>
                  <input
                    type="number"
                    value={formData.passengerWeightKg}
                    onChange={(e) => setFormData({ ...formData, passengerWeightKg: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.passengerWeightKg && <p className="text-xs text-rose-600 font-medium mt-1">{errors.passengerWeightKg}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label htmlFor="roof-box-fitted" className="sm:col-span-2 flex items-start gap-3 min-h-[44px] cursor-pointer">
                  <input
                    id="roof-box-fitted"
                    type="checkbox"
                    role="switch"
                    checked={formData.roofBoxFitted}
                    onChange={(e) => setFormData({ ...formData, roofBoxFitted: e.target.checked })}
                    className="h-11 w-11 shrink-0 accent-amber-600"
                  />
                  <span>
                    <span className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider">{t.cargo.roofBoxFittedLabel}</span>
                    <span className="block text-[11px] text-stone-500 font-mono mt-0.5">{t.cargo.roofBoxFittedHelp}</span>
                  </span>
                </label>
                <div>
                  <label htmlFor="roof-bars-kg" className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.cargo.roofBoxBarsLabel}
                  </label>
                  <input
                    id="roof-bars-kg"
                    type="number"
                    min={0}
                    step="0.5"
                    value={formData.roofBarsKg}
                    onChange={(e) => setFormData({ ...formData, roofBarsKg: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.roofBarsKg && <p className="text-xs text-rose-600 font-medium mt-1">{errors.roofBarsKg}</p>}
                </div>
                <div>
                  <label htmlFor="roof-box-empty-kg" className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.cargo.roofBoxEmptyLabel}
                  </label>
                  <input
                    id="roof-box-empty-kg"
                    type="number"
                    min={0}
                    step="0.5"
                    value={formData.roofBoxEmptyKg}
                    onChange={(e) => setFormData({ ...formData, roofBoxEmptyKg: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.roofBoxEmptyKg && <p className="text-xs text-rose-600 font-medium mt-1">{errors.roofBoxEmptyKg}</p>}
                </div>
                <p className="sm:col-span-2 text-[11px] text-stone-500 font-mono">
                  {t.cargo.roofBoxSettingsHint.replace("{limit}", String(formData.roofLoadLimitKg))}
                </p>
              </div>

              <div
                className={`p-4 rounded-2xl border text-xs flex items-center justify-between ${
                  metrics.isPayloadOverloaded
                    ? "bg-red-50 border-red-200 text-red-900"
                    : metrics.payloadUtilizationPercent >= 80
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-emerald-50 border-emerald-200 text-emerald-900"
                }`}
              >
                <span className="font-medium flex items-center gap-1.5">
                  {metrics.isPayloadOverloaded ? (
                    <AlertCircle className="w-4 h-4 text-rose-600 font-medium" />
                  ) : (
                    <Check className="w-4 h-4 text-emerald-600" />
                  )}
                  Allocated Payload: {metrics.totalAllocatedPayloadKg} kg / {formData.vehicleMaxPayloadKg} kg
                </span>
                <span className="font-mono font-bold">
                  {metrics.isPayloadOverloaded
                    ? `OVERWEIGHT +${metrics.payloadExcessKg} kg`
                    : `${metrics.payloadHeadroomKg} kg headroom (${metrics.payloadUtilizationPercent}%)`}
                </span>
              </div>
            </div>
          )}

          {/* TAB 4: Incomes & Warsaw Rental */}
          {activeTab === "financial" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3">
                <span className="text-xs font-bold text-stone-800 font-mono uppercase">Patryk Income & B2B Tax Regime</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.patrykIncomeLabel || "Income (PLN)"}
                    </label>
                    <input
                      type="number"
                      value={formData.patrykMonthlyIncomePln}
                      onChange={(e) => setFormData({ ...formData, patrykMonthlyIncomePln: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
                    {errors.patrykMonthlyIncomePln && <p className="text-xs text-rose-600 font-medium mt-1">{errors.patrykMonthlyIncomePln}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">Tax Regime</label>
                    <select
                      value={formData.patrykTaxForm}
                      onChange={(e) => setFormData({ ...formData, patrykTaxForm: e.target.value as "ryczalt" | "linear" | "scale" })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm cursor-pointer"
                    >
                      <option value="ryczalt">Ryczałt</option>
                      <option value="linear">Liniowy 19%</option>
                      <option value="scale">Skala 12/32%</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">ZUS Type</label>
                    <select
                      value={formData.patrykZusType}
                      onChange={(e) => {
                        const zType = e.target.value as "standard" | "maly_zus" | "ulga_na_start" | "custom";
                        setFormData({
                          ...formData,
                          patrykZusType: zType,
                          patrykZusSocialPln: zType === "standard" ? 1600 : zType === "maly_zus" ? 430 : zType === "ulga_na_start" ? 0 : formData.patrykZusSocialPln,
                        });
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm cursor-pointer"
                    >
                      <option value="standard">Pełny (1600 zł)</option>
                      <option value="maly_zus">Mały ZUS (430 zł)</option>
                      <option value="ulga_na_start">Ulga start (0 zł)</option>
                      <option value="custom">Własny</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3">
                <span className="text-xs font-bold text-stone-800 font-mono uppercase">Marlena Income & Regime</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.marlenaIncomeLabel || "Income (PLN)"}
                    </label>
                    <input
                      type="number"
                      value={formData.marlenaMonthlyIncomePln}
                      onChange={(e) => setFormData({ ...formData, marlenaMonthlyIncomePln: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
                    {errors.marlenaMonthlyIncomePln && <p className="text-xs text-rose-600 font-medium mt-1">{errors.marlenaMonthlyIncomePln}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">Tax Regime</label>
                    <select
                      value={formData.marlenaTaxForm}
                      onChange={(e) => setFormData({ ...formData, marlenaTaxForm: e.target.value as "ryczalt" | "linear" | "scale" })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm cursor-pointer"
                    >
                      <option value="ryczalt">Ryczałt</option>
                      <option value="linear">Liniowy 19%</option>
                      <option value="scale">Skala 12/32%</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">ZUS Type</label>
                    <select
                      value={formData.marlenaZusType}
                      onChange={(e) => {
                        const zType = e.target.value as "standard" | "maly_zus" | "ulga_na_start" | "custom";
                        setFormData({
                          ...formData,
                          marlenaZusType: zType,
                          marlenaZusSocialPln: zType === "standard" ? 1600 : zType === "maly_zus" ? 430 : zType === "ulga_na_start" ? 0 : formData.marlenaZusSocialPln,
                        });
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm cursor-pointer"
                    >
                      <option value="standard">Pełny (1600 zł)</option>
                      <option value="maly_zus">Mały ZUS (430 zł)</option>
                      <option value="ulga_na_start">Ulga start (0 zł)</option>
                      <option value="custom">Własny</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.warsawRentLabel || "Warsaw Rent (PLN)"}
                  </label>
                  <input
                    type="number"
                    value={formData.warsawApartmentRentPln}
                    onChange={(e) => setFormData({ ...formData, warsawApartmentRentPln: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.warsawApartmentRentPln && <p className="text-xs text-rose-600 font-medium mt-1">{errors.warsawApartmentRentPln}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.warsawAdminFeeLabel || "Warsaw Czynsz (PLN)"}
                  </label>
                  <input
                    type="number"
                    value={formData.warsawApartmentAdminFeePln}
                    onChange={(e) => setFormData({ ...formData, warsawApartmentAdminFeePln: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.liquidReservesLabel || "Liquid Reserves (EUR)"}
                  </label>
                  <input
                    type="number"
                    value={formData.liquidReservesEur}
                    onChange={(e) => setFormData({ ...formData, liquidReservesEur: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.liquidReservesEur && <p className="text-xs text-rose-600 font-medium mt-1">{errors.liquidReservesEur}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.exchangeRateLabel || "EUR / PLN FX Rate"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.exchangeRateEurPln}
                    onChange={(e) => setFormData({ ...formData, exchangeRateEurPln: parseFloat(e.target.value) || 4.30 })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                </div>
              </div>

              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-stone-800 font-mono uppercase">
                    Partner Expense Split Ratio
                  </span>
                  <span className="text-xs font-mono font-bold text-stone-900 bg-white px-2.5 py-1 rounded-lg border border-stone-200">
                    {formData.splitRatioPatrykPercent}% Patryk / {(100 - formData.splitRatioPatrykPercent).toFixed(0)}% Marlena
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={formData.splitRatioPatrykPercent}
                  onChange={(e) => setFormData({ ...formData, splitRatioPatrykPercent: parseFloat(e.target.value) || 50 })}
                  className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-amber-600 min-h-[44px]"
                />
              </div>

              <div className="bg-stone-100 rounded-2xl p-4 border border-stone-200 text-xs space-y-2">
                <div className="flex items-center justify-between text-stone-700">
                  <span>Household Base Net Income:</span>
                  <strong className="font-mono font-bold text-stone-900">
                    €{metrics.totalBaseIncomeEur.toLocaleString()} / mo ({metrics.totalBaseIncomePln.toLocaleString()} PLN)
                  </strong>
                </div>
                <div className="flex items-center justify-between text-stone-700">
                  <span>Warsaw Net Rental Surplus (Ryczałt 8.5%):</span>
                  <strong className="font-mono font-bold text-emerald-700">
                    +€{metrics.warsawNetSurplusEur.toLocaleString()} / mo ({metrics.warsawNetSurplusPln.toLocaleString()} PLN)
                  </strong>
                </div>
                <div className="flex items-center justify-between text-stone-700 pt-1.5 border-t border-stone-200">
                  <span>Total Verifiable Solvency Underwriting:</span>
                  <strong className="font-mono font-bold text-terracotta-700">
                    €{metrics.totalEffectiveIncomeEur.toLocaleString()} / mo
                  </strong>
                </div>
                <div className="flex items-center justify-between text-stone-600 text-[11px]">
                  <span>Max Rent (30% DTI): €{metrics.maxRecommendedRent30Eur.toLocaleString()} / mo</span>
                  <span>Max Rent (35% DTI): €{metrics.maxRecommendedRent35Eur.toLocaleString()} / mo</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-stone-200 px-6 py-4 flex items-center justify-between shrink-0 gap-3">
          <button
            onClick={handleReset}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.settings?.resetDefaults || "Reset to Defaults"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <span>{t.settings?.close || "Close"}</span>
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-white bg-terracotta-600 hover:bg-terracotta-700 shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSaving ? "Saving..." : t.settings?.saveChanges || "Save Profile"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
