"use client";
import { TripWriteFeedback, tripWriteError, assertTripOnline } from "./TripWriteFeedback";

import React, { useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TripCostContext } from "@/lib/TripCostContext";
import { buildActivePlan } from "@/lib/calculators/trip_workspace";
import { getDaylight } from "@/lib/calculators/daylight";
import { tripSettingsSchema } from "@/lib/calculators/trip_settings";
import {
  buildHotelVault,
  calculateHotelVaultBudget,
  checkGarageClearance,
  generateNavigationDeepLink,
  type TransitHotel,
} from "@/lib/calculators/transit_hotels";
import {
  getTripStateAction,
  saveOvernightBookingAction,
  upsertOvernightStayAction,
  cancelOvernightStayAction,
} from "@/app/actions";
import { TransitHotelPassModal } from "./TransitHotelPassModal";
import { formatMoney } from "@/lib/i18n/trip_format";

const NAVIGATION_APPS = { google: "Google Maps", apple: "Apple Maps", waze: "Waze" } as const;
const controlClass =
  "min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 px-3 py-2";

export function TransitHotelVaultCard({
  selectedPartner,
}: {
  selectedPartner?: string;
}) {
  const { t, language } = useLanguage();
  const labels = t.transitHotels;
  const { heightM } = useContext(TripCostContext);
  const router = useRouter();
  const [hotels, setHotels] = useState<TransitHotel[]>([]);
  const [selectedPassHotel, setSelectedPassHotel] =
    useState<TransitHotel | null>(null);
  const [isLoadFailed, setIsLoadFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [planVersion, setPlanVersion] = useState(0);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let isActive = true;
    async function load() {
      try {
        const result = await getTripStateAction();
        if (!isActive) return;
        if (!result.success) throw new Error(result.error);
        const { plan: saved, stays } = result.data;
        setPlanVersion(saved.planVersion);
        const fields = Object.fromEntries(
          Object.keys(tripSettingsSchema.shape).map((key) => [
            key,
            saved[key as keyof typeof saved],
          ]),
        );
        const settings = tripSettingsSchema.parse({
          ...fields,
          pinnedAnchors: saved.pinnedAnchors.split(","),
          speedCapKmh: saved.speedCapKmh ?? undefined,
        });
        const { route, plan } = buildActivePlan({ settings, stays, daylight: getDaylight });
        setHotels(
          buildHotelVault({
            route,
            plan,
            stays,
            hotelNightRateEur: settings.hotelNightRateEur,
          }),
        );
        setIsLoadFailed(false);
      } catch {
        if (isActive) setIsLoadFailed(true);
      } finally {
        if (isActive) setIsLoading(false);
      }
    }
    void load();
    const reload = () => {
      void load();
    };
    window.addEventListener("focus", reload);
    return () => {
      isActive = false;
      window.removeEventListener("focus", reload);
    };
  }, [revision, selectedPartner]);

  function reload() {
    setRevision((value) => value + 1);
    router.refresh();
  }

  const summary = calculateHotelVaultBudget(
    hotels.filter((hotel) => hotel.status === "locked"),
  );
  return (
    <section
      aria-label={labels.vaultTitle}
      className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-5"
    >
      <h3 className="text-base font-serif font-bold">{labels.vaultTitle}</h3>
      <p className="text-sm text-stone-600">{labels.vaultSubtitle}</p>
      <p>
        {labels.hotelBudget}: {formatMoney(summary.grandTotalHotelCostEur, language)}
      </p>
      {isLoading && <p role="status">{labels.loading}</p>}
      {isLoadFailed && <p role="alert">{labels.loadError}</p>}
      {!isLoading && hotels.length === 0 && <p>{labels.noNights}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {hotels.map((hotel) => (
          <OvernightStayCard
            key={`${planVersion}:${JSON.stringify(hotel)}`}
            hotel={hotel}
            expectedPlanVersion={planVersion}
            vehicleHeightWithBoxM={heightM}
            onSaved={reload}
            onPass={() => setSelectedPassHotel(hotel)}
          />
        ))}
      </div>
      <TransitHotelPassModal
        hotel={selectedPassHotel}
        isOpen={!!selectedPassHotel}
        onClose={() => setSelectedPassHotel(null)}
      />
    </section>
  );
}

function OvernightStayCard({
  hotel,
  expectedPlanVersion,
  vehicleHeightWithBoxM,
  onSaved,
  onPass,
}: {
  hotel: TransitHotel;
  expectedPlanVersion: number;
  vehicleHeightWithBoxM: number | null;
  onSaved: () => void;
  onPass: () => void;
}) {
  const { t, language } = useLanguage();
  const labels = t.transitHotels;
  const [garageHeight, setGarageHeight] = useState(
    hotel.parkingSecurity.heightLimitMeters?.toString() ?? "",
  );
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const isLocked = hotel.status === "locked";
  const [hotelState, setHotelState] = useState(() => hotel.name ? "tentative" : "booked");
  const clearance = checkGarageClearance({
    garageHeightLimitM: garageHeight === "" ? null : Number(garageHeight),
    vehicleHeightWithBoxM,
  });

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      assertTripOnline();
      const saveAction = data.get("hotelState") === "tentative" ? upsertOvernightStayAction : saveOvernightBookingAction;
      const saved = await saveAction({
        expectedPlanVersion,
        nightIndex: hotel.nightIndex,
        nodeId: hotel.nodeId,
        hotelName: String(data.get("hotelName")).trim(),
        address: String(data.get("address")).trim(),
        bookingRef: String(data.get("bookingRef")).trim(),
        bookingUrl: String(data.get("bookingUrl")).trim() || null,
        nightRateEur: Number(data.get("nightRateEur")),
        parkingFeeEur: Number(data.get("parkingFeeEur")),
        garageHeightLimitM: garageHeight === "" ? null : Number(garageHeight),
      });
      if (!saved.success) throw new Error(saved.error);
      onSaved();
    } catch (error) {
      setError(tripWriteError(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function cancel() {
    setIsBusy(true);
    setError("");
    try {
      assertTripOnline();
      const result = await cancelOvernightStayAction({
        expectedPlanVersion,
        nightIndex: hotel.nightIndex,
      });
      if (!result.success) throw new Error(result.error);
      onSaved();
    } catch (error) {
      setError(tripWriteError(error));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <article
      data-testid={`overnight-${hotel.nightIndex}`}
      className="border border-stone-200 bg-stone-50 rounded-2xl p-4 space-y-3"
    >
      <h4 className="font-bold">
        {labels.night.replace("{number}", String(hotel.nightIndex))} ·{" "}
        {hotel.locationCity}
      </h4>
      <p role="status">{isLocked ? labels.locked : labels.suggested}</p>
      <p
        className={clearance === "fits" ? "text-emerald-800" : "text-amber-900"}
      >
        {labels[clearance]}
      </p>
      <TripWriteFeedback message={error} fallback={labels.saveError} />
      {hotel.bookingUrl && <a className={`${controlClass} inline-block break-all`} href={hotel.bookingUrl} target="_blank" rel="noopener noreferrer">{t.tonightStop.bookingUrl}</a>}
      <p className="text-sm">{isLocked ? labels.cancelHelp : t.tonightStop.release}</p>
      {isLocked ? (
        <>
          <p className="font-semibold">{hotel.name}</p>
          <p>{hotel.address}</p>
          <p>
            {labels.bookingRef}: {hotel.bookingConfirmationRef}
          </p>
          <p>
            {labels.nightRate}: {formatMoney(hotel.baseNightRateEur, language)} · {labels.parkingFee}: {formatMoney(hotel.parkingSecurity.parkingFeeEur, language)}
          </p>
          <button
            className={`${controlClass} bg-amber-800 text-white w-full`}
            onClick={onPass}
          >
            {labels.checkInPass}
          </button>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(NAVIGATION_APPS) as (keyof typeof NAVIGATION_APPS)[]).map((provider) => (
              <a
                key={provider}
                className={controlClass}
                href={generateNavigationDeepLink({
                  address: hotel.address,
                  provider,
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                {labels.navigateWith.replace("{app}", NAVIGATION_APPS[provider])}
              </a>
            ))}
          </div>
          <button className={controlClass} disabled={isBusy} onClick={cancel}>
            {labels.cancel}
          </button>
        </>
      ) : (
        <form onSubmit={save} className="space-y-3">
          <fieldset disabled={isBusy} className="space-y-3">
            <label className="block">{t.tonightStop.state}<select name="hotelState" className={`${controlClass} w-full`} value={hotelState} onChange={event => setHotelState(event.target.value)}><option value="tentative">{t.tonightStop.tentative}</option><option value="booked">{t.tonightStop.booked}</option></select></label>
            <label className="block">{t.tonightStop.bookingUrl}<input className={`${controlClass} w-full`} name="bookingUrl" type="url" maxLength={2000} defaultValue={hotel.bookingUrl} /></label>
            <label className="block">
              {labels.hotelName}
              <input
                className={`${controlClass} w-full`}
                name="hotelName"
                required
                maxLength={300}
                defaultValue={hotel.name}
              />
            </label>
            <label className="block">
              {labels.address}
              <input
                className={`${controlClass} w-full`}
                name="address"
                required
                maxLength={1000}
                defaultValue={hotel.address}
              />
            </label>
            <label className="block">
              {labels.bookingRef}
              <input
                className={`${controlClass} w-full`}
                name="bookingRef"
                maxLength={300}
                defaultValue={hotel.bookingConfirmationRef}
              />
            </label>
            <label className="block">
              {labels.nightRate}
              <input
                className={`${controlClass} w-full`}
                name="nightRateEur"
                type="number"
                min="0"
                step="0.01"
                required
                defaultValue={hotel.baseNightRateEur}
              />
            </label>
            <label className="block">
              {labels.parkingFee}
              <input
                className={`${controlClass} w-full`}
                name="parkingFeeEur"
                type="number"
                min="0"
                step="0.01"
                required
                defaultValue={hotel.parkingSecurity.parkingFeeEur}
              />
            </label>
            <label className="block">
              {labels.garageHeight}
              <input
                className={`${controlClass} w-full`}
                name="garageHeightLimitM"
                type="number"
                min="0.01"
                step="0.01"
                value={garageHeight}
                onChange={(event) => setGarageHeight(event.target.value)}
              />
            </label>
            <button
              className={`${controlClass} bg-amber-800 text-white w-full`}
              disabled={clearance === "too_low"}
            >
              {hotelState === "booked" ? labels.lock : t.tonightStop.saveHotel}
            </button>
          </fieldset>
        </form>
      )}
    </article>
  );
}
