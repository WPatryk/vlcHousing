/**
 * Cargo Weight Budgeting & DPD Courier Tracking Dispatch Calculator
 * Pure domain calculations for vehicle trunk payload capacity, courier freight split,
 * DPD tracking URL generation, and box dispatch readiness.
 */

/** Default maximum car trunk cargo weight budget in kg (excluding passengers) */
export const DEFAULT_TRUNK_CAPACITY_KG = 180;

/** Default total vehicle payload budget in kg (passengers + luggage) */
export const DEFAULT_TOTAL_VEHICLE_PAYLOAD_KG = 450;

/** Default estimated passenger & pet weight in kg (2 adults + cat in travel carrier) */
export const DEFAULT_PASSENGER_WEIGHT_KG = 160;

/** Standard DPD single parcel maximum weight limit in kg before freight surcharges */
export const DPD_MAX_PARCEL_WEIGHT_KG = 31.5;

/** Threshold boundaries for trunk payload capacity */
export const PAYLOAD_THRESHOLDS = {
  OPTIMAL_MAX: 0.75, // Under 75% -> Safe (Green)
  WARNING_MAX: 1.0,  // 75% - 100% -> Amber Warning
} as const;

export type PayloadWarningLevel = "safe" | "warning" | "danger";

export interface CargoBoxInput {
  id?: number;
  boxNumber: string;
  channel: string; // 'Car Trunk' | 'Courier Freight' | 'Sell WAW' | 'Buy VLC'
  title: string;
  weightKg?: number | null;
  volumeM3?: number | null;
  carrierName?: string | null;
  trackingCode?: string | null;
  trackingUrl?: string | null;
  assignedTo?: string | null;
  priority?: string | null;
  status?: string | null;
  destinationRoom?: string | null;
  notes?: string | null;
  estimatedValueEur?: number | null;
}

export interface TrunkPayloadSummary {
  trunkWeightKg: number;
  trunkCapacityKg: number;
  trunkUtilizationPercent: number; // e.g. 78.5
  remainingTrunkKg: number; // Headroom (positive) or 0 if overweight
  excessWeightKg: number; // 0 if safe, >0 if overweight
  warningLevel: PayloadWarningLevel; // 'safe' | 'warning' | 'danger'
  warningMessage: string;

  // Total vehicle perspective (passengers + cargo)
  totalVehicleWeightKg: number;
  vehicleMaxPayloadKg: number;
  vehicleUtilizationPercent: number;
  isVehicleOverloaded: boolean;
}

export interface ChannelWeightBreakdown {
  channel: string;
  boxCount: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  percentageOfTotalWeight: number;
}

export interface CargoBudgetSummary {
  totalBoxes: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  trunkPayload: TrunkPayloadSummary;
  channels: {
    carTrunk: ChannelWeightBreakdown;
    courierFreight: ChannelWeightBreakdown;
    sellWaw: ChannelWeightBreakdown;
    buyVlc: ChannelWeightBreakdown;
  };
  courierSummary: {
    totalCourierParcels: number;
    totalCourierWeightKg: number;
    heavyParcelsCount: number; // Parcels > 31.5kg
    activeShipmentsCount: number; // 'in_transit' or 'packed'
    deliveredCount: number;
  };
  firstNightBoxes: CargoBoxInput[];
}

export interface BoxSealingChecklistItem {
  id: string;
  label: string;
  description: string;
  isCompleted: boolean;
  category: "safety" | "labeling" | "weight" | "routing";
}

export interface BoxDispatchReadiness {
  boxId?: number;
  boxNumber: string;
  title: string;
  channel: string;
  weightKg: number;
  isFirstNightEssential: boolean;
  isOverweightForCourier: boolean;
  hasTrackingCode: boolean;
  hasDestinationRoom: boolean;
  hasAssignedPartner: boolean;
  readinessScorePercent: number; // 0 to 100%
  checks: BoxSealingChecklistItem[];
  warnings: string[];
}

/**
 * Calculates live car trunk payload utilization and warning levels.
 */
export function calculateTrunkPayload(
  boxes: CargoBoxInput[],
  options?: {
    trunkCapacityKg?: number;
    passengerWeightKg?: number;
    vehicleMaxPayloadKg?: number;
  }
): TrunkPayloadSummary {
  const trunkCapacityKg = Math.max(1, options?.trunkCapacityKg ?? DEFAULT_TRUNK_CAPACITY_KG);
  const passengerWeightKg = Math.max(0, options?.passengerWeightKg ?? DEFAULT_PASSENGER_WEIGHT_KG);
  const vehicleMaxPayloadKg = Math.max(1, options?.vehicleMaxPayloadKg ?? DEFAULT_TOTAL_VEHICLE_PAYLOAD_KG);

  const trunkBoxes = boxes.filter((b) =>
    (b.channel || "").trim().toLowerCase().includes("trunk")
  );

  const rawTrunkWeight = trunkBoxes.reduce(
    (acc, b) => acc + Math.max(0, Number(b.weightKg) || 0),
    0
  );
  const trunkWeightKg = Math.round(rawTrunkWeight * 10) / 10;

  const trunkUtilizationRatio = trunkWeightKg / trunkCapacityKg;
  const trunkUtilizationPercent = Math.round(trunkUtilizationRatio * 1000) / 10;
  const remainingTrunkKg = Math.round(Math.max(0, trunkCapacityKg - trunkWeightKg) * 10) / 10;
  const excessWeightKg = Math.round(Math.max(0, trunkWeightKg - trunkCapacityKg) * 10) / 10;

  let warningLevel: PayloadWarningLevel = "safe";
  let warningMessage = `Trunk payload optimal (${remainingTrunkKg} kg headroom remaining).`;

  if (trunkUtilizationRatio > PAYLOAD_THRESHOLDS.WARNING_MAX) {
    warningLevel = "danger";
    warningMessage = `OVERWEIGHT ALERT: Trunk exceeds budget by ${excessWeightKg} kg! Offload heavy items to DPD Courier Freight.`;
  } else if (trunkUtilizationRatio >= PAYLOAD_THRESHOLDS.OPTIMAL_MAX) {
    warningLevel = "warning";
    warningMessage = `Trunk near capacity (${remainingTrunkKg} kg headroom remaining). Monitor additional items.`;
  }

  const totalVehicleWeightKg = Math.round((passengerWeightKg + trunkWeightKg) * 10) / 10;
  const vehicleUtilizationPercent = Math.round((totalVehicleWeightKg / vehicleMaxPayloadKg) * 1000) / 10;
  const isVehicleOverloaded = totalVehicleWeightKg > vehicleMaxPayloadKg;

  return {
    trunkWeightKg,
    trunkCapacityKg,
    trunkUtilizationPercent,
    remainingTrunkKg,
    excessWeightKg,
    warningLevel,
    warningMessage,
    totalVehicleWeightKg,
    vehicleMaxPayloadKg,
    vehicleUtilizationPercent,
    isVehicleOverloaded,
  };
}

/**
 * Calculates complete multi-channel cargo budget breakdown and courier freight statistics.
 */
export function calculateCargoBudget(
  boxes: CargoBoxInput[],
  options?: {
    trunkCapacityKg?: number;
    passengerWeightKg?: number;
    vehicleMaxPayloadKg?: number;
  }
): CargoBudgetSummary {
  const sanitizedBoxes = boxes.map((b) => ({
    ...b,
    weightKg: Math.max(0, Number(b.weightKg) || 0),
    volumeM3: Math.max(0, Number(b.volumeM3) || 0),
  }));

  const rawTotalWeight = sanitizedBoxes.reduce((acc, b) => acc + (b.weightKg || 0), 0);
  const rawTotalVolume = sanitizedBoxes.reduce((acc, b) => acc + (b.volumeM3 || 0), 0);

  const totalWeightKg = Math.round(rawTotalWeight * 10) / 10;
  const totalVolumeM3 = Math.round(rawTotalVolume * 100) / 100;

  const buildChannelBreakdown = (
    channelKey: string,
    matcher: (ch: string) => boolean
  ): ChannelWeightBreakdown => {
    const matched = sanitizedBoxes.filter((b) => matcher((b.channel || "").toLowerCase()));
    const weight = Math.round(matched.reduce((acc, b) => acc + (b.weightKg || 0), 0) * 10) / 10;
    const vol = Math.round(matched.reduce((acc, b) => acc + (b.volumeM3 || 0), 0) * 100) / 100;
    const pct = totalWeightKg > 0 ? Math.round((weight / totalWeightKg) * 1000) / 10 : 0;
    return {
      channel: channelKey,
      boxCount: matched.length,
      totalWeightKg: weight,
      totalVolumeM3: vol,
      percentageOfTotalWeight: pct,
    };
  };

  const carTrunk = buildChannelBreakdown("Car Trunk", (c) => c.includes("trunk"));
  const courierFreight = buildChannelBreakdown("Courier Freight", (c) =>
    c.includes("courier") || c.includes("freight") || c.includes("dpd")
  );
  const sellWaw = buildChannelBreakdown("Sell WAW", (c) => c.includes("sell") || c.includes("olx"));
  const buyVlc = buildChannelBreakdown("Buy VLC", (c) => c.includes("buy") || c.includes("ikea"));

  const courierBoxes = sanitizedBoxes.filter((b) => {
    const ch = (b.channel || "").toLowerCase();
    return ch.includes("courier") || ch.includes("freight") || ch.includes("dpd");
  });

  const heavyParcelsCount = courierBoxes.filter(
    (b) => (b.weightKg || 0) > DPD_MAX_PARCEL_WEIGHT_KG
  ).length;
  const activeShipmentsCount = courierBoxes.filter(
    (b) => b.status === "in_transit" || b.status === "packed"
  ).length;
  const deliveredCount = courierBoxes.filter((b) => b.status === "delivered").length;

  const firstNightBoxes = sanitizedBoxes.filter((b) => {
    const isPriorityHigh = b.priority === "high";
    const notesLower = (b.notes || "").toLowerCase();
    const titleLower = (b.title || "").toLowerCase();
    return (
      isPriorityHigh ||
      notesLower.includes("essential") ||
      notesLower.includes("first night") ||
      titleLower.includes("dossier") ||
      titleLower.includes("passport") ||
      titleLower.includes("macbook") ||
      titleLower.includes("pet")
    );
  });

  return {
    totalBoxes: sanitizedBoxes.length,
    totalWeightKg,
    totalVolumeM3,
    trunkPayload: calculateTrunkPayload(sanitizedBoxes, options),
    channels: {
      carTrunk,
      courierFreight,
      sellWaw,
      buyVlc,
    },
    courierSummary: {
      totalCourierParcels: courierBoxes.length,
      totalCourierWeightKg: courierFreight.totalWeightKg,
      heavyParcelsCount,
      activeShipmentsCount,
      deliveredCount,
    },
    firstNightBoxes,
  };
}

/**
 * Extracts and normalizes DPD tracking number from arbitrary string formats.
 */
export function extractDpdTrackingNumber(codeOrUrl?: string | null): string | null {
  if (!codeOrUrl) return null;
  const trimmed = codeOrUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  // Strip prefixes like "DPD #", "DPD:", "DPD-", "TRACK:", "DPD "
  const cleaned = trimmed.replace(/^(dpd|track)[\s:#-]*/i, "").trim();
  return cleaned || null;
}

/**
 * Generates direct 1-click tracking URL for official Polish DPD tracking portal.
 */
export function generateDpdTrackingUrl(
  trackingCode?: string | null,
  customUrl?: string | null
): string | null {
  if (customUrl && customUrl.trim().startsWith("http")) {
    return customUrl.trim();
  }
  if (!trackingCode) return null;

  const clean = extractDpdTrackingNumber(trackingCode);
  if (!clean) return null;

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }

  // Official Polish DPD parcel tracking portal URL:
  return `https://tracktrace.dpd.com.pl/findParcel?p1=${encodeURIComponent(clean)}`;
}

/**
 * Evaluates readiness of a box for shipping and sealing.
 */
export function evaluateBoxDispatchReadiness(box: CargoBoxInput): BoxDispatchReadiness {
  const weightKg = Math.max(0, Number(box.weightKg) || 0);
  const ch = (box.channel || "").toLowerCase();
  const isCourier = ch.includes("courier") || ch.includes("freight") || ch.includes("dpd");
  const isOverweightForCourier = isCourier && weightKg > DPD_MAX_PARCEL_WEIGHT_KG;
  const hasTrackingCode = Boolean(box.trackingCode && box.trackingCode.trim().length > 0);
  const hasDestinationRoom = Boolean(box.destinationRoom && box.destinationRoom.trim().length > 0);
  const hasAssignedPartner = Boolean(box.assignedTo && box.assignedTo.trim().length > 0);
  const isFirstNightEssential =
    box.priority === "high" ||
    (box.notes || "").toLowerCase().includes("essential") ||
    (box.title || "").toLowerCase().includes("passport") ||
    (box.title || "").toLowerCase().includes("dossier");

  const warnings: string[] = [];
  if (isOverweightForCourier) {
    warnings.push(
      `Box weight (${weightKg} kg) exceeds DPD standard limit (${DPD_MAX_PARCEL_WEIGHT_KG} kg). Risk of courier refusal or freight surcharge.`
    );
  }
  if (isCourier && !hasTrackingCode && box.status !== "planning") {
    warnings.push("Courier box has no DPD tracking number assigned.");
  }
  if (!hasDestinationRoom) {
    warnings.push("No destination room in Valencia assigned (unloading confusion).");
  }

  const checks: BoxSealingChecklistItem[] = [
    {
      id: "weight-verified",
      label: "Weight Verified on Scale",
      description: `Weighed: ${weightKg} kg (Courier limit <= 31.5 kg, Trunk budget <= 180 kg total).`,
      isCompleted: weightKg > 0 && (!isCourier || !isOverweightForCourier),
      category: "weight",
    },
    {
      id: "h-tape-sealed",
      label: "Double-Wall H-Tape Sealing",
      description: "Center seam and both edge flaps taped with 50mm heavy-duty packing tape.",
      isCompleted: box.status === "packed" || box.status === "in_transit" || box.status === "delivered",
      category: "safety",
    },
    {
      id: "fragile-protected",
      label: "Shock Cushioning & Fragile Labeling",
      description: "Bubble-wrap padding for electronics/glass + visible fragile stickers if needed.",
      isCompleted: box.status === "packed" || box.status === "in_transit" || box.status === "delivered",
      category: "safety",
    },
    {
      id: "label-affixed",
      label: "Shipping Label / Box Marker Attached",
      description: isCourier
        ? "Official DPD waybill printed and affixed in clear waterproof document pouch."
        : "Box ID and contents visibly marked on 2 sides with permanent marker.",
      isCompleted: isCourier ? hasTrackingCode : true,
      category: "labeling",
    },
    {
      id: "routing-designated",
      label: "Channel & Room Allocation",
      description: `Designated channel: ${box.channel} • Target room: ${box.destinationRoom || "Unassigned"}.`,
      isCompleted: hasDestinationRoom && hasAssignedPartner,
      category: "routing",
    },
  ];

  const completedCount = checks.filter((c) => c.isCompleted).length;
  const readinessScorePercent = Math.round((completedCount / checks.length) * 100);

  return {
    boxId: box.id,
    boxNumber: box.boxNumber,
    title: box.title,
    channel: box.channel,
    weightKg,
    isFirstNightEssential,
    isOverweightForCourier,
    hasTrackingCode,
    hasDestinationRoom,
    hasAssignedPartner,
    readinessScorePercent,
    checks,
    warnings,
  };
}
