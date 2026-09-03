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
 * Returns the canonical 3 overnight hotel stops along Route A.
 */
export function getDefaultTransitHotels(): TransitHotel[] {
  return [
    {
      id: "hotel-stop-1-schwabach",
      nightNumber: 1,
      locationCity: "Schwabach / Nuremberg",
      country: "DE",
      name: "Holiday Inn Express Schwabach",
      address: "Wendelsteiner Str. 4, 91126 Schwabach, Germany",
      phone: "+49 9122 88990",
      email: "info@hiex-schwabach.de",
      checkInWindow: "14:00 - 24:00",
      checkOutWindow: "06:00 - 11:00",
      baseNightRateEur: 105.0,
      petPolicy: {
        allowsDogs: true,
        maxDogsPerRoom: 2,
        dogFeePerNightEur: 15.0,
        notes: "Dog welcome pack with water bowl at front desk. Green lawn behind hotel.",
      },
      parkingSecurity: {
        type: "enclosed_barrier",
        hasCctv: true,
        heightLimitMeters: 2.10,
        isEnclosed: true,
        parkingFeeEur: 0.0,
        description: "Private barrier-gated hotel courtyard with night CCTV surveillance.",
      },
      bookingConfirmationRef: "IHG-99281-WAW",
      status: "confirmed",
      coordinates: { lat: 49.3298, lng: 11.0256 },
      amenities: ["Free Breakfast", "24h Front Desk", "Pet Friendly", "Electric EV Charging"],
    },
    {
      id: "hotel-stop-2-valence",
      nightNumber: 2,
      locationCity: "Valence / Rhône Valley",
      country: "FR",
      name: "Novotel Valence Sud",
      address: "217 Avenue de Provence, 26000 Valence, France",
      phone: "+33 4 75 82 56 56",
      email: "h0419@accor.com",
      checkInWindow: "15:00 - 23:30",
      checkOutWindow: "07:00 - 12:00",
      baseNightRateEur: 115.0,
      petPolicy: {
        allowsDogs: true,
        maxDogsPerRoom: 1,
        dogFeePerNightEur: 15.0,
        notes: "Pets permitted in room and terrace. Nearby Parc Jouvet for morning walks.",
      },
      parkingSecurity: {
        type: "closed_perimeter_gate",
        hasCctv: true,
        heightLimitMeters: 2.30,
        isEnclosed: true,
        parkingFeeEur: 10.0,
        description: "Enclosed perimeter fence with night automated code barrier & CCTV.",
      },
      bookingConfirmationRef: "ACCOR-VAL-8831",
      status: "confirmed",
      coordinates: { lat: 44.9125, lng: 4.8856 },
      amenities: ["Restaurant On-Site", "Gated Parking", "Pet Walking Area", "Soundproof Rooms"],
    },
    {
      id: "hotel-stop-3-girona",
      nightNumber: 3,
      locationCity: "Girona / Costa Brava",
      country: "ES",
      name: "Hotel Ciutat de Girona",
      address: "Carrer Nord 2, 17001 Girona, Spain",
      phone: "+34 972 41 46 00",
      email: "info@hotelciutatdegirona.com",
      checkInWindow: "15:00 - 24:00",
      checkOutWindow: "07:00 - 12:00",
      baseNightRateEur: 110.0,
      petPolicy: {
        allowsDogs: true,
        maxDogsPerRoom: 1,
        dogFeePerNightEur: 12.0,
        notes: "Dog bed & bowl provided. Located 200m from Onyar river promenade.",
      },
      parkingSecurity: {
        type: "monitored_underground",
        hasCctv: true,
        heightLimitMeters: 2.05,
        isEnclosed: true,
        parkingFeeEur: 15.0,
        description: "Monitored subterranean hotel garage with direct elevator to guest floors.",
      },
      bookingConfirmationRef: "HCG-GIR-4419",
      status: "confirmed",
      coordinates: { lat: 41.9831, lng: 2.8249 },
      amenities: ["Underground Garage", "Express Check-out", "Pet Kit Included", "Central Location"],
    },
  ];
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
