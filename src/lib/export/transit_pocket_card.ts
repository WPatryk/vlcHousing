/**
 * Warsaw ➔ Valencia Route A Mobile Offline Transit Pocket Card & Road Dossier
 * Generates structured 4-panel data for a foldable pocket-sized A4 emergency card.
 */

export interface PocketCardContact {
  label: string;
  phone: string;
  country: string;
  notes: string;
}

export interface PocketCardHotelStop {
  night: number;
  city: string;
  country: string;
  hotelName: string;
  phone: string;
  bookingRef: string;
  parkingCode?: string;
}

export interface TransitPocketCardData {
  serialCode: string;
  generatedDate: string;
  travelers: string;
  targetMoveDate: string;
  panel1_emergency: {
    title: string;
    contacts: PocketCardContact[];
    consularHotlines: PocketCardContact[];
  };
  panel2_vehicle: {
    model: string;
    licensePlate: string;
    vin: string;
    insuranceProvider: string;
    insurancePolicyNumber: string;
    greenCardNumber: string;
    tollBadges: string[];
    modelo06Status: string;
  };
  panel3_pet: {
    dogName: string;
    breed: string;
    microchipNumber: string;
    passportNumber: string;
    rabiesValidUntil: string;
    emergencyVet24hPhone: string;
    emergencyVetClinicName: string;
  };
  panel4_hotels: {
    title: string;
    stops: PocketCardHotelStop[];
  };
}

export interface PocketCardValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Returns canonical 4-panel data for the printable/offline Transit Pocket Card.
 */
export function generateTransitPocketCardData(
  overrides?: Partial<TransitPocketCardData>
): TransitPocketCardData {
  const dateStr = new Date().toISOString().split("T")[0];
  const serialCode = `VLC-POCKET-${dateStr.replace(/-/g, "")}`;

  const defaultData: TransitPocketCardData = {
    serialCode,
    generatedDate: dateStr,
    travelers: "Patryk & Marlena",
    targetMoveDate: "2026-11-15",
    panel1_emergency: {
      title: "Panel 1: Emergency & Assistance Hotlines",
      contacts: [
        {
          label: "Pan-European Emergency",
          phone: "112",
          country: "EU",
          notes: "Free 24/7 medical, police, fire dispatch in PL/DE/FR/ES",
        },
        {
          label: "Germany ADAC Strassenwacht",
          phone: "+49 89 22 22 22",
          country: "DE",
          notes: "Direct mobile roadside breakdown assistance",
        },
        {
          label: "France APRR/VINCI Autoroutes",
          phone: "0806 004 004",
          country: "FR",
          notes: "Motorway towing concessionaire (or use Orange Call Box)",
        },
        {
          label: "Spain DGT & Guardia Civil",
          phone: "061",
          country: "ES",
          notes: "AP-7 emergency helpline & roadside tow dispatch",
        },
        {
          label: "Poland Autostrada A2 Helpline",
          phone: "+48 61 83 83 112",
          country: "PL",
          notes: "Autostrada Wielkopolska 24/7 traffic control",
        },
      ],
      consularHotlines: [
        {
          label: "Embassy of Poland (Berlin)",
          phone: "+49 30 223130",
          country: "DE",
          notes: "24h emergency consular support in Germany",
        },
        {
          label: "Embassy of Poland (Paris)",
          phone: "+33 1 43 17 37 00",
          country: "FR",
          notes: "24h emergency consular support in France",
        },
        {
          label: "Embassy of Poland (Madrid)",
          phone: "+34 913 514 184",
          country: "ES",
          notes: "24h emergency consular support in Spain",
        },
      ],
    },
    panel2_vehicle: {
      model: "Volvo V60 D4 Inscription (Loaded Estate)",
      licensePlate: "WI 9928X",
      vin: "YV1ZW72VDM1239841",
      insuranceProvider: "PZU Assistance Europa Plus",
      insurancePolicyNumber: "POL-PZU-99201948",
      greenCardNumber: "GC-PL-88291048",
      tollBadges: ["Fulli Nomade+ (APRR)", "Bip&Go Europe (Sanef)"],
      modelo06Status: "Ley 38/1992 Art. 66.1.d 100% Tax Exemption Claimed",
    },
    panel3_pet: {
      dogName: "Baron",
      breed: "Golden Retriever (Male, 32 kg)",
      microchipNumber: "616093900012345",
      passportNumber: "PL 12 345678",
      rabiesValidUntil: "2027-05-20",
      emergencyVet24hPhone: "+34 963 78 78 88",
      emergencyVetClinicName: "Hospital Veterinario Cruz Cubierta 24h Valencia",
    },
    panel4_hotels: {
      title: "Panel 4: Overnight Stops & Check-in Pass",
      stops: [
        {
          night: 1,
          city: "Schwabach / Nuremberg",
          country: "DE",
          hotelName: "Holiday Inn Express Schwabach",
          phone: "+49 9122 88990",
          bookingRef: "IHG-99281-WAW",
          parkingCode: "CCTV Courtyard Gated Barrier",
        },
        {
          night: 2,
          city: "Valence / Rhône Valley",
          country: "FR",
          hotelName: "Novotel Valence Sud",
          phone: "+33 4 75 82 56 56",
          bookingRef: "ACCOR-VAL-8831",
          parkingCode: "Closed Night Perimeter Gate",
        },
        {
          night: 3,
          city: "Girona / Costa Brava",
          country: "ES",
          hotelName: "Hotel Ciutat de Girona",
          phone: "+34 972 41 46 00",
          bookingRef: "HCG-GIR-4419",
          parkingCode: "Monitored Subterranean Garage",
        },
      ],
    },
  };

  if (!overrides) return defaultData;

  return {
    ...defaultData,
    ...overrides,
    panel1_emergency: {
      ...defaultData.panel1_emergency,
      ...(overrides.panel1_emergency || {}),
    },
    panel2_vehicle: {
      ...defaultData.panel2_vehicle,
      ...(overrides.panel2_vehicle || {}),
    },
    panel3_pet: {
      ...defaultData.panel3_pet,
      ...(overrides.panel3_pet || {}),
    },
    panel4_hotels: {
      ...defaultData.panel4_hotels,
      ...(overrides.panel4_hotels || {}),
    },
  };
}

/**
 * Validates the completeness of all critical security fields on the pocket card.
 */
export function validateTransitPocketCard(data: TransitPocketCardData): PocketCardValidationResult {
  const errors: string[] = [];

  if (!data.panel2_vehicle.licensePlate || data.panel2_vehicle.licensePlate.trim() === "") {
    errors.push("Vehicle license plate is required.");
  }

  if (!data.panel2_vehicle.insurancePolicyNumber || data.panel2_vehicle.insurancePolicyNumber.trim() === "") {
    errors.push("Insurance policy number is required.");
  }

  if (!data.panel3_pet.microchipNumber || data.panel3_pet.microchipNumber.length !== 15) {
    errors.push("Pet microchip must be a valid 15-digit ISO 11784/11785 number.");
  }

  if (!data.panel3_pet.passportNumber || data.panel3_pet.passportNumber.trim() === "") {
    errors.push("EU Pet passport number is required.");
  }

  if (data.panel4_hotels.stops.length < 3) {
    errors.push("All 3 overnight hotel stops must be recorded.");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
