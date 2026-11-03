import type { SavedTripPlan, TripOvernightStay } from "@/db/schema";
import { translations, type Language } from "@/lib/i18n/translations";
import { fillTemplate, formatTripDate } from "@/lib/i18n/trip_format";
import { formatNumber } from "../calculators/currency_converter";
import { getDaylight } from "../calculators/daylight";
import { tripSettingsSchema } from "../calculators/trip_settings";
import { buildActivePlan, findStayLockState } from "../calculators/trip_workspace";
import { generateTransitPocketCardData } from "./transit_pocket_card";

export const SWISS_EMERGENCY_SOURCE = "https://www.bakom.admin.ch/en/other-numbers-free-of-charge-or-not";
const KNOWN_LABELS: Record<string, "vignetteCh2026" | "tollS8A4" | "tollA2Konin"> = {
  "2026 annual motorway vignette": "vignetteCh2026",
  "S8/A4 under-3.5-tonne passenger car corridor": "tollS8A4",
  "A2 Konin–Świecko standard through charge": "tollA2Konin",
};

export function buildTripDocuments({ plan: saved, stays }: { plan: SavedTripPlan; stays: TripOvernightStay[] }, language: Language = "en") {
  const { tripDocument: copy, routeCosts } = translations[language];
  const catalogLabel = (label: string) => KNOWN_LABELS[label] ? copy[KNOWN_LABELS[label]] : label;
  const fields = Object.fromEntries(Object.keys(tripSettingsSchema.shape).map(key => [key, saved[key as keyof SavedTripPlan]]));
  const settings = tripSettingsSchema.parse({ ...fields, pinnedAnchors: saved.pinnedAnchors.split(","), speedCapKmh: saved.speedCapKmh ?? undefined });
  const { route, plan } = buildActivePlan({ settings, stays, daylight: getDaylight });
  const countries = [...new Set(route.nodes.map(node => node.country))];
  const summary = [route.id, routeCosts[route.id.toLowerCase() as "r1" | "r1b" | "r2" | "r3"], route.entryLeg === "PL_A2" ? routeCosts.a2 : routeCosts.s8,
    `${formatNumber(plan.totals.km, 0, language)} km`, countries.join(" → ")].join(" · ");
  const contacts = countries.map(country => ({ country, label: copy.emergencyNumber, phone: "112", notes: copy.emergencyServices }));
  const swiss = contacts.find(contact => contact.country === "CH");
  if (swiss) Object.assign(swiss, { phone: "112 / 117 / 118 / 144", notes: copy.swissServices });
  const connection = settings.germanConnection ?? "hermsdorf";
  const notes = [
    `${routeCosts.germanConnection}: ${routeCosts[connection]}${connection === "a72" ? ` (${copy.a72OnlyS8})` : ""}`,
    copy.frenchTolls,
    ...route.vignettes.map(vignette => {
      const [from, to] = vignette.validity.split("/").map(date => formatTripDate(date, language, { isWithYear: true }));
      return `${vignette.country}: ${catalogLabel(vignette.label)} · ${vignette.currencyOriginal} ${vignette.priceOriginal} · ${fillTemplate(copy.vignetteValidity, { from, to })}`;
    }),
    ...route.segments.flatMap(segment => segment.tolls).filter(toll => toll.currencyOriginal === "PLN").map(toll => `PL: ${catalogLabel(toll.label)} · PLN ${toll.amountOriginal}`),
    `${routeCosts.tyres}: ${routeCosts[settings.equipment3pmsf]}`,
    `${routeCosts.socks}: ${settings.carriesSocksOrChains ? routeCosts.yes : routeCosts.no}`,
    copy.notCertified,
  ];
  const itinerary = plan.days.map((day, index) => {
    const node = route.nodes.find(candidate => candidate.id === day.overnightNodeId);
    const stay = stays.find(row => row.nightIndex === index + 1 && row.nodeId === day.overnightNodeId && row.status !== "cancelled");
    return { ...day, night: index + 1, node, stay,
      state: node ? findStayLockState(stays, index + 1, node.id) : "destination" as const };
  });
  const bookings = stays.filter(stay => stay.status === "locked" && route.nodes.some(node => node.id === stay.nodeId));
  const pocket = generateTransitPocketCardData({ departureAt: saved.departureAt, arrivalAt: saved.arrivalAt, targetMoveDate: saved.arrivalAt.slice(0, 10),
    panel1_emergency: { title: copy.emergency, contacts, consularHotlines: [] },
    panel4_hotels: { title: copy.bookings, stops: bookings.map(stay => ({ night: stay.nightIndex,
      city: route.nodes.find(node => node.id === stay.nodeId)!.name, country: route.nodes.find(node => node.id === stay.nodeId)!.country,
      hotelName: stay.hotelName?.trim() ?? "", phone: stay.phone?.trim() ?? "", bookingRef: "" })) },
  });
  // Credentials have no saved source; do not turn legacy demo values into travel documents.
  Object.assign(pocket.panel2_vehicle, { model: "", licensePlate: "", vin: "",
    insuranceProvider: "", insurancePolicyNumber: "", greenCardNumber: "", tollBadges: [], modelo06Status: "" });
  return { route, plan, summary, countries, contacts, notes, itinerary, bookings, pocket,
    departureAt: saved.departureAt, targetArrivalAt: saved.arrivalAt, scheduledArrivalAt: saved.scheduledArrivalAt };
}

export type TripDocuments = ReturnType<typeof buildTripDocuments>;
