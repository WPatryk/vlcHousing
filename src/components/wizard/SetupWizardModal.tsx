"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Calendar,
  MapPin,
  HeartHandshake,
  Car,
  Coins,
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  AlertTriangle,
  Info,
  Loader2,
} from "lucide-react";
import { showToast } from "@/lib/ui/toast_store";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  RelocationProfileData,
  DEFAULT_RELOCATION_PROFILE,
  calculateProfileDerivedMetrics,
  validateRelocationProfileInput,
} from "@/lib/calculators/relocation_profile";
import { completeOnboardingAction } from "@/app/actions";

interface SetupWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile?: RelocationProfileData;
  onProfileSaved?: (profile: RelocationProfileData) => void;
}

export function SetupWizardModal({
  isOpen,
  onClose,
  initialProfile = DEFAULT_RELOCATION_PROFILE,
  onProfileSaved,
}: SetupWizardModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState<RelocationProfileData>(initialProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (initialProfile) {
      setFormData(initialProfile);
    }
  }, [initialProfile]);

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

  const handleNext = () => {
    const validation = validateRelocationProfileInput(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({ type: "error", message: "Please fix the highlighted fields before proceeding." });
      return;
    }
    setErrors({});
    if (step < 4) {
      setStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  };

  const handleComplete = async () => {
    setIsSaving(true);
    try {
      await completeOnboardingAction({
        ...formData,
        hasCompletedOnboarding: true,
      });
      if (onProfileSaved) {
        onProfileSaved({ ...formData, hasCompletedOnboarding: true });
      }
      showToast({ type: "success", message: "Relocation profile configured successfully!" });
      onClose();
    } catch (err) {
      console.error("Failed to save relocation profile:", err);
      showToast({ type: "error", message: "Failed to complete setup." });
    } finally {
      setIsSaving(false);
    }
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
        aria-labelledby="wizard-title"
        className="bg-[#FAF8F5] border border-stone-300 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 border border-amber-200 shadow-sm">
              <Sparkles className="w-5 h-5 text-terracotta-600" />
            </div>
            <div>
              <h2 id="wizard-title" className="text-lg font-serif font-bold text-stone-900">
                {t.wizard?.modalTitle || "Relocation Setup Wizard"}
              </h2>
              <p className="text-xs text-stone-500">
                {t.wizard?.modalSubtitle || "Personalize your move timeline and financial calculations."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close wizard"
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="px-6 pt-4 pb-2 bg-stone-100/70 border-b border-stone-200/80 shrink-0">
          <div className="flex items-center justify-between text-xs font-mono font-medium text-stone-600 mb-2">
            <span>
              {(t.wizard?.stepProgress || "Step {step} of {total}")
                .replace("{step}", step.toString())
                .replace("{total}", "4")}
            </span>
            <span className="font-bold text-terracotta-700">
              {step === 1 && (t.wizard?.step1Title || "Move Date & Corridor")}
              {step === 2 && (t.wizard?.step2Title || "Pets Profile")}
              {step === 3 && (t.wizard?.step3Title || "Vehicle & Payload")}
              {step === 4 && (t.wizard?.step4Title || "Incomes & Warsaw Rental")}
            </span>
          </div>
          <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-terracotta-600 transition-all duration-300 rounded-full"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* Modal Body / Steps */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* STEP 1: Move Date & Corridor */}
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <Calendar className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong className="font-semibold block mb-0.5">
                    {t.wizard?.step1Desc || "Set your target moving date and travel corridor."}
                  </strong>
                  Timeline countdowns, vehicle booking intervals, and document validity rules will sync to this date.
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                    {t.wizard?.moveDateLabel || "Target Move Date"} *
                  </label>
                  <input
                    type="date"
                    value={formData.moveDate}
                    onChange={(e) => setFormData({ ...formData, moveDate: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                  {errors.moveDate && <p className="text-xs text-rose-600 font-medium mt-1">{errors.moveDate}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.originCityLabel || "Origin City"}
                    </label>
                    <input
                      type="text"
                      value={formData.originCity}
                      onChange={(e) => setFormData({ ...formData, originCity: e.target.value })}
                      placeholder="Warsaw"
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.destinationCityLabel || "Destination City"}
                    </label>
                    <input
                      type="text"
                      value={formData.destinationCity}
                      onChange={(e) => setFormData({ ...formData, destinationCity: e.target.value })}
                      placeholder="Valencia"
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
                  </div>
                </div>

                <div className="bg-stone-100 rounded-2xl p-3.5 border border-stone-200 flex items-center justify-between text-xs">
                  <span className="text-stone-600 font-medium flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-terracotta-600" />
                    {formData.originCity || "Warsaw"} ➔ {formData.destinationCity || "Valencia"}
                  </span>
                  <span className="font-mono font-bold text-amber-800 bg-amber-100 px-2 py-1 rounded-md">
                    2,650 km • Route A
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Pet Profile */}
          {step === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <HeartHandshake className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong className="font-semibold block mb-0.5">
                    {t.wizard?.step2Desc || "Configure your companion animals travel profile."}
                  </strong>
                  Includes 21-day rabies quarantine tracking, EU pet passport verification, and Valencian RIVIA registration.
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.petsCountLabel || "Number of Pets"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={formData.petsCount}
                      onChange={(e) => setFormData({ ...formData, petsCount: parseInt(e.target.value, 10) || 0 })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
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
                    placeholder="e.g. Mimi & Gucio"
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Vehicle & Payload Budget */}
          {step === 3 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <Car className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong className="font-semibold block mb-0.5">
                    {t.wizard?.step3Desc || "Set vehicle payload limits to prevent road trip overloading."}
                  </strong>
                  Monitors combined weight of passengers, pets, and trunk cargo boxes with Green/Amber/Red safety alerts.
                </div>
              </div>

              <div className="space-y-3">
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  </div>
                </div>

                {/* Live Payload Preview HUD */}
                <div
                  className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between ${
                    metrics.isPayloadOverloaded
                      ? "bg-red-50 border-red-200 text-red-900"
                      : metrics.payloadUtilizationPercent >= 80
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-emerald-50 border-emerald-200 text-emerald-900"
                  }`}
                >
                  <span className="font-medium flex items-center gap-1.5">
                    {metrics.isPayloadOverloaded ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600 font-medium" />
                    ) : (
                      <Check className="w-4 h-4 text-emerald-600" />
                    )}
                    Total: {metrics.totalAllocatedPayloadKg} kg / {formData.vehicleMaxPayloadKg} kg
                  </span>
                  <span className="font-mono font-bold">
                    {metrics.isPayloadOverloaded
                      ? `OVERWEIGHT +${metrics.payloadExcessKg} kg`
                      : `${metrics.payloadHeadroomKg} kg headroom (${metrics.payloadUtilizationPercent}%)`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Household Incomes & Warsaw Rental */}
          {step === 4 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <Coins className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong className="font-semibold block mb-0.5">
                    {t.wizard?.step4Desc || "Enter monthly B2B earnings, Warsaw rental income, and liquid reserves."}
                  </strong>
                  Calculates Spanish Seguro de Impago 35% DTI solvency ratios and EUR move-in capital runway.
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.patrykIncomeLabel || "Patryk Net Monthly (PLN)"}
                    </label>
                    <input
                      type="number"
                      value={formData.patrykMonthlyIncomePln}
                      onChange={(e) => setFormData({ ...formData, patrykMonthlyIncomePln: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono text-stone-700 uppercase tracking-wider mb-1">
                      {t.wizard?.marlenaIncomeLabel || "Marlena Net Monthly (PLN)"}
                    </label>
                    <input
                      type="number"
                      value={formData.marlenaMonthlyIncomePln}
                      onChange={(e) => setFormData({ ...formData, marlenaMonthlyIncomePln: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                {/* Solvency Summary Card */}
                <div className="bg-stone-100 rounded-2xl p-3.5 border border-stone-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-stone-700">
                    <span>Verifiable Effective Income:</span>
                    <strong className="font-mono font-bold text-stone-900">
                      €{metrics.totalEffectiveIncomeEur.toLocaleString()} / mo
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-stone-700">
                    <span>Warsaw Net Surplus (Ryczałt 8.5%):</span>
                    <strong className="font-mono font-bold text-emerald-700">
                      +€{metrics.warsawNetSurplusEur.toLocaleString()} / mo
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-stone-700 pt-1 border-t border-stone-200">
                    <span>Max Recommended Rent (35% DTI):</span>
                    <strong className="font-mono font-bold text-terracotta-700">
                      €{metrics.maxRecommendedRent35Eur.toLocaleString()} / mo
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer / Navigation Buttons */}
        <div className="bg-white border-t border-stone-200 px-6 py-4 flex items-center justify-between shrink-0 gap-3">
          {step > 1 ? (
            <button
              onClick={handleBack}
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t.wizard?.back || "Back"}</span>
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={handleNext}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-white bg-terracotta-600 hover:bg-terracotta-700 shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <span>{t.wizard?.saving || "Saving..."}</span>
            ) : step < 4 ? (
              <>
                <span>{t.wizard?.next || "Next Step"}</span>
                <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{t.wizard?.finish || "Save & Launch Command Center"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
