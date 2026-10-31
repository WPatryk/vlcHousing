import type { TripOvernightStay } from "@/db/schema";
import type { CountryCode, RouteDefinition } from "../routes/route_types";
import type { TripPlan } from "./trip_planner_types";
const VEHICLE_HEIGHT_MARGIN_M = 0.05;

export function generateHotelSearchLink({ town, country }: { town: string; country: string }): string {
  return generateNavigationDeepLink({ address: `hotels ${town} ${country}`, provider: "google" });
}

/**
 * Saved trip overnight stays, garage clearance, parking costs and check-in passes.
 */

export type ParkingSecurityType =
  | "enclosed_barrier"
  | "monitored_underground"
  | "closed_perimeter_gate"
  | "locked_night_access"
  | "street_unsecured";

export interface TransitHotel {
  id: string;
  nightIndex: number;
  nodeId: string;
  locationCity: string;
  country: CountryCode;
  name: string;
  address: string;
  phone: string;
  email?: string;
  checkInWindow: string;
  checkOutWindow: string;
  baseNightRateEur: number;
  parkingSecurity: {
    type: ParkingSecurityType;
    hasCctv: boolean;
    heightLimitMeters?: number;
    isEnclosed: boolean;
    parkingFeeEur: number;
    description: string;
  };
  bookingUrl?: string;
  bookingConfirmationRef: string;
  status: "locked" | "suggested" | "cancelled";
  coordinates: { lat: number; lng: number };
  amenities: string[];
}

export interface HotelVaultSummary {
  totalNights: number;
  confirmedNights: number;
  totalBaseCostEur: number;
  totalParkingFeesEur: number;
  grandTotalHotelCostEur: number;
  allSecureParkingVerified: boolean;
}

export interface HotelCheckinPass {
  passId: string;
  hotelName: string;
  address: string;
  phone: string;
  bookingRef: string;
  guestNames: string;
  vehiclePlate: string;
  checkInWindow: string;
  parkingInstructions: string;
  qrPayload: string;
  generatedAt: string;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Calculates room and parking costs and the locked-night count; no pet surcharges.
 */
export function calculateHotelVaultBudget(
  hotels: TransitHotel[],
): HotelVaultSummary {
  if (hotels.length === 0) {
    return {
      totalNights: 0,
      confirmedNights: 0,
      totalBaseCostEur: 0,
      totalParkingFeesEur: 0,
      grandTotalHotelCostEur: 0,
      allSecureParkingVerified: true,
    };
  }

  let totalBaseCost = 0;
  let totalParkingFees = 0;
  let confirmedNights = 0;
  let allSecure = true;

  for (const h of hotels) {
    totalBaseCost += h.baseNightRateEur;
    totalParkingFees += h.parkingSecurity.parkingFeeEur;
    if (h.status === "locked") {
      confirmedNights += 1;
    }
    if (!h.parkingSecurity.isEnclosed) {
      allSecure = false;
    }
  }

  const grandTotal = round2(totalBaseCost + totalParkingFees);

  return {
    totalNights: hotels.length,
    confirmedNights,
    totalBaseCostEur: round2(totalBaseCost),
    totalParkingFeesEur: round2(totalParkingFees),
    grandTotalHotelCostEur: grandTotal,
    allSecureParkingVerified: allSecure,
  };
}

/**
 * Generates 1-click navigation deep links for Google Maps, Apple Maps, and Waze.
 */
export function generateNavigationDeepLink(params: {
  address: string;
  lat?: number;
  lng?: number;
  provider: "google" | "apple" | "waze";
}): string {
  const { address, lat, lng, provider } = params;
  const encodedAddr = encodeURIComponent(address);

  if (provider === "google") {
    if (lat !== undefined && lng !== undefined) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodedAddr}`;
  }

  if (provider === "apple") {
    if (lat !== undefined && lng !== undefined) {
      return `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=d`;
    }
    return `https://maps.apple.com/?daddr=${encodedAddr}&dirflg=d`;
  }

  if (lat !== undefined && lng !== undefined) {
    return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
  }
  return `https://waze.com/ul?q=${encodedAddr}&navigate=yes`;
}

/**
 * Generates a structured mobile hotel check-in pass and QR code payload.
 */
export function generateHotelCheckinPass(params: {
  hotel: TransitHotel;
  guestNames?: string;
  vehiclePlate?: string;
}): HotelCheckinPass {
  const {
    hotel,
    guestNames = "Patryk & Marlena",
    vehiclePlate = "WI 9928X",
  } = params;

  const passId = `PASS-NIGHT-${hotel.nightIndex}-${hotel.bookingConfirmationRef}`;
  const parkingInstructions = `${hotel.parkingSecurity.description} (Height limit: ${hotel.parkingSecurity.heightLimitMeters || "No"}m).`;

  const qrPayload = JSON.stringify({
    passId,
    hotel: hotel.name,
    bookingRef: hotel.bookingConfirmationRef,
    guests: guestNames,
    plate: vehiclePlate,
    checkIn: hotel.checkInWindow,
  });

  return {
    passId,
    hotelName: hotel.name,
    address: hotel.address,
    phone: hotel.phone,
    bookingRef: hotel.bookingConfirmationRef,
    guestNames,
    vehiclePlate,
    checkInWindow: hotel.checkInWindow,
    parkingInstructions,
    qrPayload,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Updates a hotel's booking reference and status.
 */
export function updateHotelBookingRef(
  hotels: TransitHotel[],
  hotelId: string,
  bookingRef: string,
  status?: TransitHotel["status"],
): TransitHotel[] {
  return hotels.map((h) => {
    if (h.id !== hotelId) return h;
    return {
      ...h,
      bookingConfirmationRef: bookingRef,
      status: status ?? h.status,
    };
  });
}

export function checkGarageClearance(input: {
  garageHeightLimitM: number | null;
  vehicleHeightWithBoxM: number | null;
}) {
  const { garageHeightLimitM, vehicleHeightWithBoxM } = input;
  if (
    vehicleHeightWithBoxM === null ||
    !Number.isFinite(vehicleHeightWithBoxM) ||
    vehicleHeightWithBoxM <= 0
  )
    return "unknown_vehicle";
  if (
    garageHeightLimitM === null ||
    !Number.isFinite(garageHeightLimitM) ||
    garageHeightLimitM <= 0
  )
    return "unknown_garage";
  return garageHeightLimitM < vehicleHeightWithBoxM + VEHICLE_HEIGHT_MARGIN_M
    ? "too_low"
    : "fits";
}

/** Saved details only belong to their original route node; cancelled bookings become fresh suggestions. */
export function buildHotelVault(input: {
  route: RouteDefinition;
  plan: TripPlan;
  stays: TripOvernightStay[];
  hotelNightRateEur: number;
}): TransitHotel[] {
  return input.plan.days.flatMap((day, index) => {
    const node = input.route.nodes.find(
      (candidate) => candidate.id === day.overnightNodeId,
    );
    if (!node) return [];
    const nightIndex = index + 1;
    const stay = input.stays.find(
      (candidate) =>
        candidate.nightIndex === nightIndex &&
        candidate.nodeId === node.id &&
        candidate.status !== "cancelled",
    ) ?? {
      hotelName: null,
      address: null,
      phone: null,
      nightRateEur: null,
      bookingRef: null,
      bookingUrl: null,
      status: "suggested" as const,
    };
    return [
      {
        id: `night-${nightIndex}`,
        nightIndex,
        nodeId: node.id,
        locationCity: node.name,
        country: node.country,
        name: stay.hotelName ?? "",
        address: stay.address ?? "",
        phone: stay.phone ?? "",
        checkInWindow: day.endAt,
        checkOutWindow: "",
        baseNightRateEur: stay.nightRateEur ?? input.hotelNightRateEur,
        parkingSecurity: stayParking(stay),
        bookingUrl: stay.bookingUrl ?? undefined,
        bookingConfirmationRef: stay.bookingRef ?? "",
        status: stay.status ?? "suggested",
        coordinates: { lat: node.lat, lng: node.lng },
        amenities: [],
      },
    ];
  });
}

function stayParking(
  stay: Partial<TripOvernightStay>,
): TransitHotel["parkingSecurity"] {
  return {
    type: "street_unsecured",
    hasCctv: false,
    isEnclosed: false,
    heightLimitMeters: stay.garageHeightLimitM ?? undefined,
    parkingFeeEur: stay.parkingFeeEur ?? 0,
    description: stay.notes ?? "",
  };
}
