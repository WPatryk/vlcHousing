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
      labelEn: "2 warning triangles (required in Spain and other countries)",
      labelPl: "2 trójkąty ostrzegawcze (wymagane w Hiszpanii i innych krajach)",
      category: "safety",
      isMandatory: true,
      jurisdiction: "ES / FR / DE",
      isChecked: true,
    },
    {
      id: "high_vis_vests",
      labelEn: "Reflective vests, one for each person, kept inside the car",
      labelPl: "Kamizelki odblaskowe, po jednej na osobę, w kabinie auta",
      category: "safety",
      isMandatory: true,
      jurisdiction: "ES / FR / DE",
      isChecked: true,
    },
    {
      id: "first_aid_kit",
      labelEn: "DIN 13164 first-aid kit, tick remover and pet antiseptic",
      labelPl: "Apteczka DIN 13164, kleszczołapki i środek antyseptyczny dla zwierząt",
      category: "safety",
      isMandatory: true,
      jurisdiction: "DIN 13164",
      isChecked: true,
    },
    {
      id: "crit_air_badge",
      labelEn: "French Crit'Air clean-air sticker (Lyon / Rhône)",
      labelPl: "Francuska naklejka ekologiczna Crit'Air (Lyon / Rodan)",
      category: "documents",
      isMandatory: true,
      jurisdiction: "FR",
      isChecked: false,
    },
    {
      id: "pet_restraint",
      labelEn: "Pet seat belt harness or crash-tested carrier (DGT Art. 18.1)",
      labelPl: "Szelki do pasów lub transporter po teście zderzeniowym dla zwierzęcia (DGT art. 18.1)",
      category: "pet",
      isMandatory: true,
      jurisdiction: "DGT España",
      isChecked: true,
    },
    {
      id: "pet_passport_binder",
      labelEn: "Original EU pet passports and microchip certificates in a folder",
      labelPl: "Oryginalne paszporty UE zwierząt i zaświadczenia o mikroczipach w teczce",
      category: "documents",
      isMandatory: true,
      jurisdiction: "EU 576/2013",
      isChecked: true,
    },
    {
      id: "toll_transponder",
      labelEn: "Bip&Go / Fulli electronic toll tag and spare car key",
      labelPl: "Elektroniczny identyfikator opłat Bip&Go / Fulli i zapasowy kluczyk do auta",
      category: "comfort",
      isMandatory: false,
      jurisdiction: "FR / ES",
      isChecked: true,
    },
    {
      id: "cooling_mat_water",
      labelEn: "Non-spill travel bowl, 5 L of water and a cooling mat for the pets",
      labelPl: "Miska niekapek, 5 l wody i mata chłodząca dla zwierząt",
      category: "pet",
      isMandatory: true,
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
