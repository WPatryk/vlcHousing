/**
 * Cargo Weight Budgeting & Multi-Carrier Tracking Dispatch Calculator
 * Pure domain calculations for vehicle trunk payload capacity, courier freight split,
 * multi-carrier tracking URL generation (InPost, DPD, DHL, GLS), and box dispatch readiness.
 * A fitted roof box with no remaining capacity displays full utilization when cargo is present.
 */

/** Default maximum car trunk cargo weight budget in kg (excluding passengers) */
export const DEFAULT_TRUNK_CAPACITY_KG = 180;

/** Default total vehicle payload budget in kg (passengers + luggage) */
export const DEFAULT_TOTAL_VEHICLE_PAYLOAD_KG = 450;

/** Default estimated passenger & pet weight in kg (2 adults + cat in travel carrier) */
export const DEFAULT_PASSENGER_WEIGHT_KG = 160;

/** Standard DPD single parcel maximum weight limit in kg before freight surcharges (backward compatibility) */
export const DPD_MAX_PARCEL_WEIGHT_KG = 31.5;

/** Default roof load limit in kg for the Skoda Octavia Combi, INCLUDING roof bars and the roof box itself */
export const DEFAULT_ROOF_LOAD_LIMIT_KG = 75;

/** Default weight of the roof bars in kg */
export const DEFAULT_ROOF_BARS_KG = 5;

/** Default weight of the empty roof box in kg */
export const DEFAULT_ROOF_BOX_EMPTY_KG = 15;

/** A single roof-box item heavier than this (kg) triggers a "keep heavy items low" warning */
export const ROOF_HEAVY_ITEM_KG = 10;

/** Threshold boundaries for trunk payload capacity */
export const PAYLOAD_THRESHOLDS = {
  OPTIMAL_MAX: 0.75, // Under 75% -> Safe (Green)
  WARNING_MAX: 1.0,  // 75% - 100% -> Amber Warning
} as const;

export type PayloadWarningLevel = "safe" | "warning" | "danger";

export const CARGO_PLACEMENTS = ["trunk", "cabin", "roof_box"] as const;
export type CargoPlacement = (typeof CARGO_PLACEMENTS)[number];

export type CargoWarningCode =
  | "roof_over_capacity"
  | "roof_heavy_item"
  | "roof_box_not_fitted"
  | "vehicle_overloaded";

export interface CargoWarning {
  code: CargoWarningCode;
  level: PayloadWarningLevel;
  titles?: string[];
}

export interface RoofBoxOptions {
  isFitted: boolean;
  loadLimitKg?: number;
  barsKg?: number;
  boxEmptyKg?: number;
}

export interface RoofBoxSummary {
  isFitted: boolean;
  boxCount: number;
  contentsWeightKg: number;
  capacityKg: number;
  utilizationPercent: number;
  remainingKg: number;
  excessKg: number;
  warningLevel: PayloadWarningLevel;
  heavyBoxTitles: string[];
}

export type SupportedCarrier =
  | "inpost_kurier"
  | "inpost_paczkomat"
  | "dpd"
  | "dhl"
  | "gls"
  | "other";

export interface CarrierDefinition {
  id: SupportedCarrier;
  name: string;
  maxWeightKg: number;
  trackingUrlPattern: string;
  barcodePattern?: RegExp;
}

export const CARRIER_REGISTRY = {
  inpost_kurier: {
    id: "inpost_kurier",
    name: "InPost (Kurier)",
    maxWeightKg: 30.0,
    trackingUrlPattern: "https://inpost.pl/sledzenie-przesylek?number={code}",
    barcodePattern: /^\d{24}$/,
  },
  inpost_paczkomat: {
    id: "inpost_paczkomat",
    name: "InPost (Paczkomat)",
    maxWeightKg: 25.0,
    trackingUrlPattern: "https://inpost.pl/sledzenie-przesylek?number={code}",
    barcodePattern: /^\d{24}$/,
  },
  dpd: {
    id: "dpd",
    name: "DPD",
    maxWeightKg: 31.5,
    trackingUrlPattern: "https://tracktrace.dpd.com.pl/findParcel?p1={code}",
  },
  dhl: {
    id: "dhl",
    name: "DHL",
    maxWeightKg: 31.5,
    trackingUrlPattern: "https://sprawdz.dhl.com.pl/szukaj.aspx?m=0&sn={code}",
  },
  gls: {
    id: "gls",
    name: "GLS",
    maxWeightKg: 31.5,
    trackingUrlPattern: "https://gls-group.eu/PL/pl/sledzenie-paczek?match={code}",
  },
  other: {
    id: "other",
    name: "Other Carrier",
    maxWeightKg: 31.5,
    trackingUrlPattern: "",
  },
} as const satisfies Record<SupportedCarrier, CarrierDefinition>;

const CARRIER_MATCHERS: Array<{ key: string; carrier: CarrierDefinition }> = [
  { key: "paczkomat", carrier: CARRIER_REGISTRY.inpost_paczkomat },
  { key: "inpost", carrier: CARRIER_REGISTRY.inpost_kurier },
  { key: "dpd", carrier: CARRIER_REGISTRY.dpd },
  { key: "dhl", carrier: CARRIER_REGISTRY.dhl },
  { key: "gls", carrier: CARRIER_REGISTRY.gls },
  { key: "other", carrier: CARRIER_REGISTRY.other },
  { key: "inny", carrier: CARRIER_REGISTRY.other },
];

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
  /** Where a car-borne box sits: trunk (default), cabin or roof_box. Ignored on non-car channels. */
  placement?: string | null;
}

export interface TrunkPayloadSummary {
  trunkWeightKg: number;
  cabinWeightKg: number;
  roof: RoofBoxSummary;
  warnings: CargoWarning[];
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
    heavyParcelsCount: number; // Parcels exceeding their carrier's maxWeightKg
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

export interface CargoBudgetOptions {
  trunkCapacityKg?: number;
  passengerWeightKg?: number;
  vehicleMaxPayloadKg?: number;
  roofBox?: RoofBoxOptions;
}

/** Normalises an arbitrary stored placement to a known one; unknown or missing means trunk. */
export function resolveCargoPlacement(value?: string | null): CargoPlacement {
  return (CARGO_PLACEMENTS as readonly string[]).includes(value ?? "") ? (value as CargoPlacement) : "trunk";
}

export const INVALID_PLACEMENT_ERROR = "Invalid cargo placement";
export const ROOF_BOX_NOT_FITTED_ERROR = "No roof box is fitted: roof box placement is unavailable";

/**
 * Returns an error message when the placement is invalid or needs a roof box that is not fitted,
 * otherwise null. A box already on the roof may keep that placement after the box is un-fitted,
 * so its other fields stay editable.
 */
export function validateCargoPlacement(input: {
  placement: string;
  isRoofBoxFitted: boolean;
  currentPlacement?: string | null;
}): string | null {
  if (!(CARGO_PLACEMENTS as readonly string[]).includes(input.placement)) {
    return INVALID_PLACEMENT_ERROR;
  }
  const isNewRoofPlacement = input.placement === "roof_box" && input.currentPlacement !== "roof_box";
  if (isNewRoofPlacement && !input.isRoofBoxFitted) {
    return ROOF_BOX_NOT_FITTED_ERROR;
  }
  return null;
}

/** Resolves roof box settings from a relocation profile, applying the Octavia defaults (fitted, 75 / 5 / 15 kg). */
export function resolveRoofBoxOptions(
  profile?: { roofBoxFitted?: boolean; roofLoadLimitKg?: number; roofBarsKg?: number; roofBoxEmptyKg?: number } | null
): Required<RoofBoxOptions> {
  return {
    isFitted: profile?.roofBoxFitted ?? true,
    loadLimitKg: profile?.roofLoadLimitKg ?? DEFAULT_ROOF_LOAD_LIMIT_KG,
    barsKg: profile?.roofBarsKg ?? DEFAULT_ROOF_BARS_KG,
    boxEmptyKg: profile?.roofBoxEmptyKg ?? DEFAULT_ROOF_BOX_EMPTY_KG,
  };
}

const roundTenth = (value: number) => Math.round(value * 10) / 10;

const isCarBorne = (box: CargoBoxInput) => (box.channel || "").trim().toLowerCase().includes("trunk");

const weightOf = (box: CargoBoxInput) => Math.max(0, Number(box.weightKg) || 0);

const sumWeight = (boxes: CargoBoxInput[]) => roundTenth(boxes.reduce((acc, b) => acc + weightOf(b), 0));

function levelFor(ratio: number): PayloadWarningLevel {
  if (ratio > PAYLOAD_THRESHOLDS.WARNING_MAX) return "danger";
  return ratio >= PAYLOAD_THRESHOLDS.OPTIMAL_MAX ? "warning" : "safe";
}

function roofCapacityKg(options?: RoofBoxOptions): number {
  const loadLimitKg = options?.loadLimitKg ?? DEFAULT_ROOF_LOAD_LIMIT_KG;
  const barsKg = Math.max(0, options?.barsKg ?? DEFAULT_ROOF_BARS_KG);
  const boxEmptyKg = Math.max(0, options?.boxEmptyKg ?? DEFAULT_ROOF_BOX_EMPTY_KG);
  return roundTenth(Math.max(0, loadLimitKg - barsKg - boxEmptyKg));
}

function summarizeRoofBox(roofBoxes: CargoBoxInput[], options?: RoofBoxOptions): RoofBoxSummary {
  const isFitted = options?.isFitted ?? false;
  const contentsWeightKg = sumWeight(roofBoxes);
  const heavyBoxTitles = roofBoxes.filter((b) => weightOf(b) > ROOF_HEAVY_ITEM_KG).map((b) => b.title);
  const base = { isFitted, boxCount: roofBoxes.length, contentsWeightKg, heavyBoxTitles };

  if (!isFitted) {
    const warningLevel: PayloadWarningLevel = roofBoxes.length > 0 ? "warning" : "safe";
    return { ...base, capacityKg: 0, utilizationPercent: 0, remainingKg: 0, excessKg: 0, warningLevel };
  }

  const capacityKg = roofCapacityKg(options);
  const ratio = capacityKg > 0 ? contentsWeightKg / capacityKg : Math.sign(contentsWeightKg);
  const excessKg = roundTenth(Math.max(0, contentsWeightKg - capacityKg));
  return {
    ...base,
    capacityKg,
    utilizationPercent: Math.round(ratio * 1000) / 10,
    remainingKg: roundTenth(Math.max(0, capacityKg - contentsWeightKg)),
    excessKg,
    warningLevel: excessKg > 0 ? "danger" : levelFor(ratio),
  };
}

function buildPayloadWarnings(roof: RoofBoxSummary, isVehicleOverloaded: boolean): CargoWarning[] {
  const warnings: CargoWarning[] = [];
  if (!roof.isFitted && roof.boxCount > 0) warnings.push({ code: "roof_box_not_fitted", level: "warning" });
  if (roof.isFitted && roof.excessKg > 0) warnings.push({ code: "roof_over_capacity", level: "danger" });
  if (roof.heavyBoxTitles.length > 0) {
    warnings.push({ code: "roof_heavy_item", level: "warning", titles: roof.heavyBoxTitles });
  }
  if (isVehicleOverloaded) warnings.push({ code: "vehicle_overloaded", level: "danger" });
  return warnings;
}

/**
 * Calculates live car payload: trunk utilization and warning levels, roof-box usage against
 * `roofLoadLimitKg - bars - empty box`, cabin cargo, and the overall vehicle payload, which
 * adds passengers, trunk, cabin and roof-box contents. Only "Car Trunk" channel boxes are
 * car-borne; their `placement` (default trunk) decides which bucket they count in.
 * A zero-capacity fitted roof box reports 100% utilization with cargo, or 0% when empty.
 */
export function calculateTrunkPayload(
  boxes: CargoBoxInput[],
  options?: CargoBudgetOptions
): TrunkPayloadSummary {
  const trunkCapacityKg = Math.max(1, options?.trunkCapacityKg ?? DEFAULT_TRUNK_CAPACITY_KG);
  const passengerWeightKg = Math.max(0, options?.passengerWeightKg ?? DEFAULT_PASSENGER_WEIGHT_KG);
  const vehicleMaxPayloadKg = Math.max(1, options?.vehicleMaxPayloadKg ?? DEFAULT_TOTAL_VEHICLE_PAYLOAD_KG);

  const carBoxes = boxes.filter(isCarBorne);
  const inPlacement = (placement: CargoPlacement) =>
    carBoxes.filter((b) => resolveCargoPlacement(b.placement) === placement);

  const trunkWeightKg = sumWeight(inPlacement("trunk"));
  const cabinWeightKg = sumWeight(inPlacement("cabin"));
  const roof = summarizeRoofBox(inPlacement("roof_box"), options?.roofBox);

  const trunkUtilizationRatio = trunkWeightKg / trunkCapacityKg;
  const trunkUtilizationPercent = Math.round(trunkUtilizationRatio * 1000) / 10;
  const remainingTrunkKg = roundTenth(Math.max(0, trunkCapacityKg - trunkWeightKg));
  const excessWeightKg = roundTenth(Math.max(0, trunkWeightKg - trunkCapacityKg));

  let warningLevel: PayloadWarningLevel = "safe";
  let warningMessage = `Trunk payload optimal (${remainingTrunkKg} kg headroom remaining).`;

  if (trunkUtilizationRatio > PAYLOAD_THRESHOLDS.WARNING_MAX) {
    warningLevel = "danger";
    warningMessage = `OVERWEIGHT ALERT: Trunk exceeds budget by ${excessWeightKg} kg! Offload heavy items to Courier Freight.`;
  } else if (trunkUtilizationRatio >= PAYLOAD_THRESHOLDS.OPTIMAL_MAX) {
    warningLevel = "warning";
    warningMessage = `Trunk near capacity (${remainingTrunkKg} kg headroom remaining). Monitor additional items.`;
  }

  const totalVehicleWeightKg = roundTenth(
    passengerWeightKg + trunkWeightKg + cabinWeightKg + roof.contentsWeightKg
  );
  const vehicleUtilizationPercent = Math.round((totalVehicleWeightKg / vehicleMaxPayloadKg) * 1000) / 10;
  const isVehicleOverloaded = totalVehicleWeightKg > vehicleMaxPayloadKg;

  return {
    trunkWeightKg,
    cabinWeightKg,
    roof,
    warnings: buildPayloadWarnings(roof, isVehicleOverloaded),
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
  options?: CargoBudgetOptions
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
    c.includes("courier") || c.includes("freight") || c.includes("dpd") || c.includes("inpost")
  );
  const sellWaw = buildChannelBreakdown("Sell WAW", (c) => c.includes("sell") || c.includes("olx"));
  const buyVlc = buildChannelBreakdown("Buy VLC", (c) => c.includes("buy") || c.includes("ikea"));

  const courierBoxes = sanitizedBoxes.filter((b) => {
    const ch = (b.channel || "").toLowerCase();
    return ch.includes("courier") || ch.includes("freight") || ch.includes("dpd") || ch.includes("inpost");
  });

  const heavyParcelsCount = courierBoxes.filter((b) => {
    const carrier = resolveCarrier(b.carrierName, b.trackingCode);
    return (b.weightKg || 0) > carrier.maxWeightKg;
  }).length;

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
 * Extracts and normalizes carrier tracking code from arbitrary string formats.
 */
export function extractCarrierTrackingCode(codeOrUrl?: string | null): string | null {
  if (!codeOrUrl) return null;
  const trimmed = codeOrUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  // Strip common carrier prefixes: "InPost:", "DPD-", "DHL #", "TRACK: ", etc.
  const cleaned = trimmed
    .replace(/^(inpost|dpd|dhl|gls|track|przesyłka|paczka)[\s:#-]*/i, "")
    .trim();
  return cleaned || null;
}

/**
 * Extracts and normalizes DPD tracking number (backward compatibility alias).
 */
export function extractDpdTrackingNumber(codeOrUrl?: string | null): string | null {
  return extractCarrierTrackingCode(codeOrUrl);
}

/**
 * Resolves the CarrierDefinition based on carrierName and/or tracking barcode pattern.
 */
export function resolveCarrier(
  carrierInput?: string | null,
  trackingCode?: string | null
): CarrierDefinition {
  const normInput = (carrierInput || "").trim().toLowerCase();
  const matched = CARRIER_MATCHERS.find((m) => normInput.includes(m.key));
  if (matched) return matched.carrier;

  const cleanCode = extractCarrierTrackingCode(trackingCode) || "";
  if (/^\d{24}$/.test(cleanCode)) {
    return CARRIER_REGISTRY.inpost_kurier;
  }

  return normInput ? CARRIER_REGISTRY.other : CARRIER_REGISTRY.inpost_kurier;
}

/**
 * Generates direct 1-click tracking URL for the resolved carrier.
 */
export function generateCarrierTrackingUrl(
  carrierInput?: string | null,
  trackingCode?: string | null,
  customUrl?: string | null
): string | null {
  if (customUrl && customUrl.trim().startsWith("http")) {
    return customUrl.trim();
  }
  if (!trackingCode) return null;

  const clean = extractCarrierTrackingCode(trackingCode);
  if (!clean) return null;

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }

  const carrier = resolveCarrier(carrierInput, clean);
  if (!carrier.trackingUrlPattern) {
    return null;
  }

  return carrier.trackingUrlPattern.replace("{code}", encodeURIComponent(clean));
}

/**
 * Generates direct 1-click tracking URL for official Polish DPD (backward compatibility alias).
 */
export function generateDpdTrackingUrl(
  trackingCode?: string | null,
  customUrl?: string | null
): string | null {
  return generateCarrierTrackingUrl("dpd", trackingCode, customUrl);
}

/**
 * Evaluates readiness of a box for shipping and sealing under carrier-specific rules.
 */
export function evaluateBoxDispatchReadiness(box: CargoBoxInput): BoxDispatchReadiness {
  const weightKg = Math.max(0, Number(box.weightKg) || 0);
  const ch = (box.channel || "").toLowerCase();
  const isCourier = ch.includes("courier") || ch.includes("freight") || ch.includes("dpd") || ch.includes("inpost");
  const carrier = resolveCarrier(box.carrierName, box.trackingCode);
  const isOverweightForCourier = isCourier && weightKg > carrier.maxWeightKg;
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
      `Box weight (${weightKg} kg) exceeds ${carrier.name} limit (${carrier.maxWeightKg} kg). Risk of courier refusal or freight surcharge.`
    );
  }
  if (isCourier && !hasTrackingCode && box.status !== "planning") {
    warnings.push("Courier box has no tracking number assigned.");
  }
  if (!hasDestinationRoom) {
    warnings.push("No destination room in Valencia assigned (unloading confusion).");
  }

  const checks: BoxSealingChecklistItem[] = [
    {
      id: "weight-verified",
      label: "Weight Verified on Scale",
      description: `Weighed: ${weightKg} kg (${carrier.name} limit <= ${carrier.maxWeightKg} kg, Trunk budget <= 180 kg total).`,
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
        ? `Official ${carrier.name} waybill printed and affixed in clear waterproof document pouch.`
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
