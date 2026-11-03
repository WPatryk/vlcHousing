"use client";

import React from "react";

import { describeWarning } from "./TripDayPlan";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { SWISS_EMERGENCY_SOURCE, type TripDocuments } from "@/lib/export/trip_documents";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatClock, formatTripDate, formatWallClock } from "@/lib/i18n/trip_format";

export function RoadTripEmergencyPrintView({ trip }: { trip: TripDocuments }) {
  const { t, language } = useLanguage();
  const copy = t.tripDocument;
  const km = (value: number) => formatNumber(value, 0, language);
  const time = (instant: string) => <time dateTime={instant}>{formatWallClock(instant, language)}</time>;
  return <article className="bg-white text-stone-900 p-3 sm:p-6 space-y-4 text-xs print:p-0" data-testid="emergency-dossier">
    <div className="border-b-2 pb-3 space-y-1">
      <h1 className="font-serif font-bold text-lg">{copy.title}</h1>
      <p>{trip.summary}</p>
      <p>{copy.departure}: {time(trip.departureAt)}</p>
      <p>{copy.targetArrival}: {time(trip.targetArrivalAt)}</p>
      <p>{copy.savedScheduledArrival}: {time(trip.scheduledArrivalAt)}</p>
      <p>{copy.itineraryArrival}: {time(trip.plan.days.at(-1)!.endAt)}</p>
      <p>{copy.snapshot}</p>
    </div>
    <section className="space-y-2"><h2 className="font-bold">{copy.emergency}</h2>
      {trip.contacts.map(contact => <p key={contact.country}><strong>{contact.country}: {contact.phone}</strong> · {contact.notes}</p>)}
      {trip.countries.includes("CH") && <p className="break-all">{copy.swissSource}: {SWISS_EMERGENCY_SOURCE}</p>}
    </section>
    <section className="space-y-2"><h2 className="font-bold">{copy.equipment}</h2>{trip.notes.map(note => <p key={note}>{note}</p>)}
      {trip.route.vignettes.map(vignette => <p className="break-all" key={vignette.country}>{vignette.sourceUrl}</p>)}
    </section>
    <section className="space-y-3"><h2 className="font-bold">{copy.itinerary}</h2>
      {trip.itinerary.map(day => <div key={day.date} className="border rounded-lg p-3 space-y-1 print-avoid-break">
        <h3 className="font-bold">{fillTemplate(t.roadTrip.dayHeading, { day: day.night, date: formatTripDate(day.date, language) })} · {day.node?.name ?? trip.route.nodes.at(-1)!.name} · {t.activeRouteMap[day.state]}</h3>
        <p>{formatClock(day.startAt)}–{formatClock(day.endAt)} · {km(day.startKm)}–{km(day.endKm)} km</p>
        {day.blocks.map(block => <p key={block.startAt}>{fillTemplate(t.roadTrip.driveBlock, { start: formatClock(block.startAt), end: formatClock(block.endAt), from: km(block.fromKm), to: km(block.toKm) })}</p>)}
        {day.stay && <div><p>{day.stay.status === "locked" ? t.tonightStop.booked : t.tonightStop.tentative}</p>{[
          [copy.hotel, day.stay.hotelName], [copy.address, day.stay.address], [copy.phone, day.stay.phone],
          [copy.reference, day.stay.bookingRef], [t.tonightStop.bookingUrl, day.stay.bookingUrl], [copy.parking, day.stay.notes],
        ].map(([label, value]) => <p key={label} className="break-all">{label}: {value || copy.unknown}</p>)}</div>}
        {day.warnings.map((warning, index) => <p key={index}>{describeWarning(t.roadTrip, warning)}</p>)}
      </div>)}
    </section>
  </article>;
}
