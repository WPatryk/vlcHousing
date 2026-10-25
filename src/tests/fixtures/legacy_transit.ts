import type { FuelExpenseEntry, TollExpenseEntry, StintLogEntry } from "@/lib/calculators/transit_expense_log";
import type { TransitHotel } from "@/lib/calculators/transit_hotels";
/**
 * Returns canonical initial seed fuel entries for Route A.
 */
export function getDefaultFuelEntries(): FuelExpenseEntry[] {
  return [
    {
      id: "fuel-pl-1",
      timestamp: "2026-11-15T09:30:00Z",
      location: "Orlen Konin Północ (A2 Motorway)",
      country: "PL",
      liters: 48.5,
      pricePerLiterEur: 1.54,
      totalCostEur: 74.69,
      odometerKm: 240,
      receiptRef: "ORL-WAW-01",
      payer: "Patryk",
    },
    {
      id: "fuel-de-1",
      timestamp: "2026-11-15T16:15:00Z",
      location: "Aral Autohof Schwabach (A6)",
      country: "DE",
      liters: 45.0,
      pricePerLiterEur: 1.76,
      totalCostEur: 79.20,
      odometerKm: 780,
      receiptRef: "ARAL-SCW-02",
      payer: "Patryk",
    },
    {
      id: "fuel-fr-1",
      timestamp: "2026-11-16T12:45:00Z",
      location: "TotalEnergies Aire de Besançon (A36)",
      country: "FR",
      liters: 52.0,
      pricePerLiterEur: 1.84,
      totalCostEur: 95.68,
      odometerKm: 1320,
      receiptRef: "TOT-BES-03",
      payer: "Both",
    },
    {
      id: "fuel-es-1",
      timestamp: "2026-11-17T14:30:00Z",
      location: "Repsol La Jonquera (AP-7 Border)",
      country: "ES",
      liters: 50.0,
      pricePerLiterEur: 1.58,
      totalCostEur: 79.00,
      odometerKm: 1980,
      receiptRef: "REP-JON-04",
      payer: "Patryk",
    },
  ];
}

/**
 * Returns canonical initial toll receipts for Route A.
 */
export function getDefaultTollWaypoints(): TollExpenseEntry[] {
  return [
    {
      id: "toll-pl-a2",
      timestamp: "2026-11-15T11:00:00Z",
      highwayName: "Autostrada A2 (Konin ➔ Nowy Tomyśl ➔ Rzepin)",
      country: "PL",
      amountEur: 20.48,
      currencyOriginal: "PLN",
      amountOriginal: 88.0,
      receiptRef: "AW-A2-TOLL-01",
      isElectronicBadge: false,
      payer: "Patryk",
    },
    {
      id: "toll-fr-a36",
      timestamp: "2026-11-16T10:30:00Z",
      highwayName: "APRR A36 (Ottmarsheim ➔ Beaune)",
      country: "FR",
      amountEur: 24.80,
      receiptRef: "APRR-A36-02",
      isElectronicBadge: true,
      payer: "Both",
    },
    {
      id: "toll-fr-a7a9",
      timestamp: "2026-11-17T11:30:00Z",
      highwayName: "VINCI Autoroutes A7 / A9 (Valence ➔ Le Perthus)",
      country: "FR",
      amountEur: 32.40,
      receiptRef: "VINCI-A9-03",
      isElectronicBadge: true,
      payer: "Both",
    },
    {
      id: "toll-es-ap7",
      timestamp: "2026-11-17T16:00:00Z",
      highwayName: "Autopista AP-7 (La Jonquera ➔ Girona ➔ Valencia)",
      country: "ES",
      amountEur: 0.0,
      receiptRef: "DGT-AP7-FREE",
      isElectronicBadge: false,
      payer: "Both",
    },
  ];
}

/**
 * Returns canonical driving stints across Route A.
 */
export function getDefaultStints(): StintLogEntry[] {
  return [
    {
      id: "stint-1",
      legNumber: 1,
      driver: "Patryk",
      departureTime: "2026-11-15T08:00:00Z",
      arrivalTime: "2026-11-15T12:30:00Z",
      startLocation: "Warsaw (Departure)",
      endLocation: "Frankfurt (Oder) Border",
      startKm: 0,
      endKm: 480,
      restStopDurationMinutes: 25,
      notes: "Smooth run on A2, quick dog walk at MOP.",
    },
    {
      id: "stint-2",
      legNumber: 1,
      driver: "Marlena",
      departureTime: "2026-11-15T13:00:00Z",
      arrivalTime: "2026-11-15T16:45:00Z",
      startLocation: "Frankfurt (Oder)",
      endLocation: "Schwabach / Nuremberg Hotel",
      startKm: 480,
      endKm: 780,
      restStopDurationMinutes: 20,
      notes: "German Autobahn section, arrived at hotel safely.",
    },
  ];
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

