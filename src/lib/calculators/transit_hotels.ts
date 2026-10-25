/**
 * Warsaw ➔ Valencia Route A Overnight Pet-Friendly Transit Hotel Vault & Check-in Pass
 * Pure domain logic for overnight stops, dog surcharges, parking security, and navigation deep-links.
 */

export type ParkingSecurityType =
  | "enclosed_barrier"
  | "monitored_underground"
  | "closed_perimeter_gate"
  | "locked_night_access"
  | "street_unsecured";

export interface PetPolicy {
  allowsDogs: boolean;
  maxDogWeightKg?: number;
  maxDogsPerRoom: number;
  dogFeePerNightEur: number;
  petDepositEur?: number;
  notes: string;
}

export interface TransitHotel {
  id: string;
  nightNumber: 1 | 2 | 3;
  locationCity: string;
  country: "PL" | "DE" | "FR" | "ES";
  name: string;
  address: string;
  phone: string;
  email?: string;
  checkInWindow: string;
  checkOutWindow: string;
  baseNightRateEur: number;
  petPolicy: PetPolicy;
  parkingSecurity: {
    type: ParkingSecurityType;
    hasCctv: boolean;
    heightLimitMeters?: number;
    isEnclosed: boolean;
    parkingFeeEur: number;
    description: string;
  };
  bookingConfirmationRef: string;
  status: "confirmed" | "pending" | "checked_in" | "cancelled";
  coordinates: { lat: number; lng: number };
  amenities: string[];
}

export interface HotelVaultSummary {
  totalNights: number;
  confirmedNights: number;
  totalBaseCostEur: number;
  totalPetFeesEur: number;
  totalParkingFeesEur: number;
  grandTotalHotelCostEur: number;
  allPetFriendlyVerified: boolean;
  allSecureParkingVerified: boolean;
}

export interface HotelCheckinPass {
  passId: string;
  hotelName: string;
  address: string;
  phone: string;
  bookingRef: string;
  guestNames: string;
  dogName: string;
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
 * Calculates itemized costs and verifies policies across all booked overnight hotels.
 */
export function calculateHotelVaultBudget(hotels: TransitHotel[]): HotelVaultSummary {
  if (hotels.length === 0) {
    return {
      totalNights: 0,
      confirmedNights: 0,
      totalBaseCostEur: 0,
      totalPetFeesEur: 0,
      totalParkingFeesEur: 0,
      grandTotalHotelCostEur: 0,
      allPetFriendlyVerified: true,
      allSecureParkingVerified: true,
    };
  }

  let totalBaseCost = 0;
  let totalPetFees = 0;
  let totalParkingFees = 0;
  let confirmedNights = 0;
  let allPetFriendly = true;
  let allSecure = true;

  for (const h of hotels) {
    totalBaseCost += h.baseNightRateEur;
    totalPetFees += h.petPolicy.dogFeePerNightEur;
    totalParkingFees += h.parkingSecurity.parkingFeeEur;
    if (h.status === "confirmed" || h.status === "checked_in") {
      confirmedNights += 1;
    }
    if (!h.petPolicy.allowsDogs) {
      allPetFriendly = false;
    }
    if (!h.parkingSecurity.isEnclosed) {
      allSecure = false;
    }
  }

  const grandTotal = round2(totalBaseCost + totalPetFees + totalParkingFees);

  return {
    totalNights: hotels.length,
    confirmedNights,
    totalBaseCostEur: round2(totalBaseCost),
    totalPetFeesEur: round2(totalPetFees),
    totalParkingFeesEur: round2(totalParkingFees),
    grandTotalHotelCostEur: grandTotal,
    allPetFriendlyVerified: allPetFriendly,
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
  dogName?: string;
  vehiclePlate?: string;
}): HotelCheckinPass {
  const {
    hotel,
    guestNames = "Patryk & Marlena",
    dogName = "Baron",
    vehiclePlate = "WI 9928X",
  } = params;

  const passId = `PASS-NIGHT-${hotel.nightNumber}-${hotel.bookingConfirmationRef}`;
  const parkingInstructions = `${hotel.parkingSecurity.description} (Height limit: ${hotel.parkingSecurity.heightLimitMeters || "No"}m).`;

  const qrPayload = JSON.stringify({
    passId,
    hotel: hotel.name,
    bookingRef: hotel.bookingConfirmationRef,
    guests: guestNames,
    dog: dogName,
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
    dogName,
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
  status?: TransitHotel["status"]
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
