/**
 * Transit Checklist & Pet Comfort Intervals Calculator
 * Pure domain logic isolated for Warsaw ➔ Valencia road travel.
 */

export interface PetComfortInput {
  totalDistanceKm: number;
  avgSpeedKmh?: number;
  maxDriveIntervalHours?: number;
  dogWeightKg?: number;
}

export interface PetComfortResult {
  totalDriveHours: number;
  recommendedStops: number;
  stopDurationMinutes: number;
  totalRestHours: number;
  recommendedWaterLiters: number;
  intervalDistanceKm: number;
}

export interface TransitGearItem {
  id: string;
  labelEn: string;
  labelPl: string;
  category: "safety" | "pet" | "comfort" | "documents";
  isMandatory: boolean;
  jurisdiction?: string;
  isChecked?: boolean;
}

export interface TransitGearReadiness {
  totalCount: number;
  checkedCount: number;
  readinessPercent: number;
  isReadyForDeparture: boolean;
  missingMandatoryCount: number;
}

/**
 * Calculates recommended pet comfort stop intervals and hydration targets.
 */
export function calculatePetComfortIntervals(input: PetComfortInput): PetComfortResult {
  const distance = Math.max(0, input.totalDistanceKm);
  const speed = Math.max(1, input.avgSpeedKmh ?? 95);
  const maxInterval = Math.max(1, input.maxDriveIntervalHours ?? 3.5);
  const weight = Math.max(1, input.dogWeightKg ?? 20);

  if (distance === 0) {
    return {
      totalDriveHours: 0,
      recommendedStops: 0,
      stopDurationMinutes: 25,
      totalRestHours: 0,
      recommendedWaterLiters: 1.0,
      intervalDistanceKm: 0,
    };
  }

  const totalDriveHours = distance / speed;
  const recommendedStops = Math.max(1, Math.ceil(totalDriveHours / maxInterval));
  const stopDurationMinutes = 25;
  const totalRestHours = (recommendedStops * stopDurationMinutes) / 60;
  
  // Hydration baseline: ~60ml per kg/day + travel hydration buffer (1.5x)
  const dailyMl = weight * 60 * 1.5;
  const travelDays = Math.max(1, Math.ceil(totalDriveHours / 8));
  const recommendedWaterLiters = Number(((dailyMl * travelDays) / 1000).toFixed(2));
  const intervalDistanceKm = Math.round(distance / (recommendedStops + 1));

  return {
    totalDriveHours: Number(totalDriveHours.toFixed(2)),
    recommendedStops,
    stopDurationMinutes,
    totalRestHours: Number(totalRestHours.toFixed(2)),
    recommendedWaterLiters,
    intervalDistanceKm,
  };
}

/**
 * Default standard European cross-border transit gear checklist.
 */
export function getDefaultTransitGearList(): TransitGearItem[] {
  return [
    {
      id: "warning_triangles",
      labelEn: "2x Warning Triangles (Mandatory in Spain & Europe)",
      labelPl: "2x Trójkąty ostrzegawcze (obowiązkowe w Hiszpanii)",
      category: "safety",
      isMandatory: true,
      jurisdiction: "ES / FR / DE",
      isChecked: true,
    },
    {
      id: "high_vis_vests",
      labelEn: "High-Visibility Reflective Vests (1 per passenger in cabin)",
      labelPl: "Kamizelki odblaskowe (1 na pasażera w kabinie)",
      category: "safety",
      isMandatory: true,
      jurisdiction: "ES / FR / DE",
      isChecked: true,
    },
    {
      id: "first_aid_kit",
      labelEn: "DIN 13164 First-Aid Kit + Tick Remover & Pet Antiseptic",
      labelPl: "Apteczka DIN 13164 + Kleszczołapki i spray antyseptyczny",
      category: "safety",
      isMandatory: true,
      jurisdiction: "EU Standard",
      isChecked: true,
    },
    {
      id: "crit_air_badge",
      labelEn: "French Crit'Air Ecological Vignette (Lyon/Rhône)",
      labelPl: "Francuska winieta ekologiczna Crit'Air (Lyon/Rodan)",
      category: "documents",
      isMandatory: true,
      jurisdiction: "FR",
      isChecked: false,
    },
    {
      id: "pet_restraint",
      labelEn: "DGT Art. 18.1 Dog Seatbelt Restraint / Crash Crate",
      labelPl: "Pasy bezpieczeństwa dla psa / klatka crash-test (DGT Art. 18.1)",
      category: "pet",
      isMandatory: true,
      jurisdiction: "DGT España",
      isChecked: true,
    },
    {
      id: "pet_passport_binder",
      labelEn: "Original EU Pet Passport + Microchip Certificate Binder",
      labelPl: "Oryginał Paszportu UE + Zaświadczenie o mikroczipie",
      category: "documents",
      isMandatory: true,
      jurisdiction: "EU 576/2013",
      isChecked: true,
    },
    {
      id: "toll_transponder",
      labelEn: "Bip&Go / Fulli Electronic Toll Tag + Spare Vehicle Key",
      labelPl: "Transponder Bip&Go / Fulli + Zapasowy kluczyk do auta",
      category: "comfort",
      isMandatory: false,
      jurisdiction: "FR / ES Motorways",
      isChecked: true,
    },
    {
      id: "cooling_mat_water",
      labelEn: "Non-Spill Dog Travel Bowl, 5L Water Reserve & Cooling Mat",
      labelPl: "Miska niekapek, 5L rezerwy wody i mata chłodząca dla psa",
      category: "pet",
      isMandatory: true,
      jurisdiction: "Pet Welfare",
      isChecked: true,
    },
  ];
}

/**
 * Calculates checklist completion metrics and departure readiness.
 */
export function calculateTransitGearReadiness(items: TransitGearItem[]): TransitGearReadiness {
  if (items.length === 0) {
    return {
      totalCount: 0,
      checkedCount: 0,
      readinessPercent: 100,
      isReadyForDeparture: true,
      missingMandatoryCount: 0,
    };
  }

  const totalCount = items.length;
  const checkedCount = items.filter((i) => i.isChecked).length;
  const readinessPercent = Math.round((checkedCount / totalCount) * 100);

  const missingMandatoryCount = items.filter((i) => i.isMandatory && !i.isChecked).length;
  const isReadyForDeparture = missingMandatoryCount === 0;

  return {
    totalCount,
    checkedCount,
    readinessPercent,
    isReadyForDeparture,
    missingMandatoryCount,
  };
}
