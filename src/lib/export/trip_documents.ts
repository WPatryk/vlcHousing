import type { SavedTripPlan, TripOvernightStay } from "@/db/schema";
import { getDaylight } from "../calculators/daylight";
import { tripSettingsSchema } from "../calculators/trip_settings";
import { buildActivePlan, findStayLockState } from "../calculators/trip_workspace";
import { generateTransitPocketCardData } from "./transit_pocket_card";

export const SWISS_EMERGENCY_SOURCE = "https://www.bakom.admin.ch/en/other-numbers-free-of-charge-or-not";
const CONNECTION_NOTES = {
  a72: "S8: A72 via Chemnitz / Hof · A2: unchanged / bez zmian",
  hermsdorf: "Original German connection / Dotychczasowa droga: Hermsdorfer Kreuz",
};

export function buildTripDocuments({ plan: saved, stays }: { plan: SavedTripPlan; stays: TripOvernightStay[] }) {
  const fields = Object.fromEntries(Object.keys(tripSettingsSchema.shape).map(key => [key, saved[key as keyof SavedTripPlan]]));
  const settings = tripSettingsSchema.parse({ ...fields, pinnedAnchors: saved.pinnedAnchors.split(","), speedCapKmh: saved.speedCapKmh ?? undefined });
  const { route, plan } = buildActivePlan({ settings, stays, daylight: getDaylight });
  const countries = [...new Set(route.nodes.map(node => node.country))];
  const contacts = countries.map(country => ({ country, label: "Emergency / Alarm", phone: "112", notes: "Police / Fire / Ambulance · Policja / Straż / Pogotowie" }));
  const swiss = contacts.find(contact => contact.country === "CH");
  if (swiss) Object.assign(swiss, { phone: "112 / 117 / 118 / 144", notes: "General / Police / Fire / Ambulance · Ogólny / Policja / Straż / Pogotowie" });
  const notes = [
    CONNECTION_NOTES[settings.germanConnection ?? "hermsdorf"],
    "FR: tolls incomplete / unverified · opłaty niepełne / niezweryfikowane",
    ...route.vignettes.map(vignette => `${vignette.country}: ${vignette.label} · ${vignette.currencyOriginal} ${vignette.priceOriginal} · ${vignette.validity}`),
    ...route.segments.flatMap(segment => segment.tolls).filter(toll => toll.currencyOriginal === "PLN").map(toll => `PL: ${toll.label} · PLN ${toll.amountOriginal}`),
    `3PMSF: ${settings.equipment3pmsf} · chains/socks / łańcuchy/skarpety: ${settings.carriesSocksOrChains ? "yes / tak" : "no / nie"}`,
    "Equipment declarations are not compliance certification · Deklaracje wyposażenia nie potwierdzają zgodności",
  ];
  const itinerary = plan.days.map((day, index) => {
    const node = route.nodes.find(candidate => candidate.id === day.overnightNodeId);
    const stay = stays.find(row => row.nightIndex === index + 1 && row.nodeId === day.overnightNodeId && row.status !== "cancelled");
    return { ...day, night: index + 1, node, stay,
      state: node ? findStayLockState(stays, index + 1, node.id) : "destination" as const };
  });
  const bookings = stays.filter(stay => stay.status === "locked" && route.nodes.some(node => node.id === stay.nodeId));
  const pocket = generateTransitPocketCardData({ departureAt: saved.departureAt, arrivalAt: saved.arrivalAt, targetMoveDate: saved.arrivalAt.slice(0, 10),
    panel1_emergency: { title: "Emergency / Alarm", contacts, consularHotlines: [] },
    panel4_hotels: { title: "Booked hotels / Rezerwacje", stops: bookings.map(stay => ({ night: stay.nightIndex,
      city: route.nodes.find(node => node.id === stay.nodeId)!.name, country: route.nodes.find(node => node.id === stay.nodeId)!.country,
      hotelName: stay.hotelName?.trim() || "Unknown / Brak danych", phone: stay.phone?.trim() || "Unknown / Brak danych", bookingRef: "" })) },
  });
  // Credentials have no saved source; do not turn legacy demo values into travel documents.
  Object.assign(pocket.panel2_vehicle, { model: "Unknown / Brak danych", licensePlate: "Unknown / Brak danych", vin: "",
    insuranceProvider: "Unknown / Brak danych", insurancePolicyNumber: "Unknown / Brak danych", greenCardNumber: "Unknown / Brak danych",
    tollBadges: [], modelo06Status: "Unverified / Niezweryfikowane" });
  return { route, plan, countries, contacts, notes, itinerary, bookings, pocket,
    departureAt: saved.departureAt, targetArrivalAt: saved.arrivalAt, scheduledArrivalAt: saved.scheduledArrivalAt };
}

export type TripDocuments = ReturnType<typeof buildTripDocuments>;
