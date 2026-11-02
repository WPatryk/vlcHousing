"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/actions/safe_action";
import { stampCheckinRoute } from "@/lib/actions/checkin_route";
import { overnightStaySchema, nightSchema, checkinSchema, undoCheckinSchema, assertRouteWrite, planVersionSchema, PLAN_CHANGED_ERROR,
  TRIP_AUTH_ERROR, TONIGHT_STOP_REFUSED_ERROR, DEPARTURE_TIME_REFUSED_ERROR, DRIVING_HOURS_REFUSED_ERROR, NO_PREVIOUS_PLAN_ERROR,
  PREVIOUS_PLAN_REFUSED_ERROR, PREVIOUS_ARRIVAL_UNCONFIRMED_ERROR, BOOKED_STAY_CHANGE_ERROR, STAY_OFF_ROUTE_ERROR, GARAGE_TOO_LOW_ERROR } from "@/lib/actions/trip_validation";
import { findTonightStops } from "@/lib/calculators/tonight_stop";
import { tripSettingsSchema, computeSavedTrip, getTripArrival, type TripSettings } from "@/lib/calculators/trip_settings";
import { claimPlanVersion } from "@/db/trip_version";
import { previewPreviousPlan } from "@/lib/calculators/previous_plan";
import { getSavedTrip, readTripSettings } from "@/db/trip_persistence";
import { composeRoute } from "@/lib/routes/route_catalog";
import { previewDepartureException } from "@/lib/calculators/trip_allowance";
import { getDaylight } from "@/lib/calculators/daylight";
import { currentPosition, checkinsForRoute } from "@/lib/routes/position";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  tripPlan, tripOvernightStays, tripCheckins,
  milestones,
  cargoBoxes,
  cargoItems,
  properties,
  viewings,
  petTransitSteps,
  relocationExpenses,
  warsawApartmentItems,
  transitLogs,
  transitReceipts,
  relocationProfile,
  NewRelocationProfile,
} from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { PHASE_NAMES } from "@/lib/milestones/milestone_filters";
import { generateDpdTrackingUrl, validateCargoPlacement } from "@/lib/calculators/cargo_budget";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { serverNow } from "@/lib/server_clock";
import { translations } from "@/lib/i18n/translations";
import { formatMoney } from "@/lib/i18n/trip_format";

const VEHICLE_HEIGHT_MARGIN_M = 0.05;

function pruneUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  ) as Partial<T>;
}

export async function toggleMilestoneStatusAction(id: number, currentStatus: string) {
  const newStatus = currentStatus === "completed" ? "pending" : "completed";
  const completedDate = newStatus === "completed" ? new Date().toISOString().split("T")[0] : null;

  await db
    .update(milestones)
    .set({
      status: newStatus,
      completedDate,
    })
    .where(eq(milestones.id, id));

  revalidatePath("/");
  return { success: true, newStatus };
}

export async function addMilestoneAction(formData: {
  title: string;
  phaseId: number;
  track: string;
  targetDate: string;
  description?: string;
  priority?: string;
  assignedTo?: string;
  isPriorityT30?: boolean;
}) {
  const phase = PHASE_NAMES[formData.phaseId] || "Phase";

  await db.insert(milestones).values({
    title: formData.title,
    phaseId: formData.phaseId,
    phase,
    track: formData.track,
    targetDate: formData.targetDate,
    description: formData.description || null,
    priority: formData.priority || "high",
    assignedTo: formData.assignedTo || "Both",
    isPriorityT30: formData.isPriorityT30 ?? true,
    status: "pending",
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateMilestoneAction(
  id: number,
  formData: {
    title?: string;
    phaseId?: number;
    track?: string;
    targetDate?: string;
    description?: string;
    priority?: string;
    assignedTo?: string;
    status?: string;
    isPriorityT30?: boolean;
  }
) {
  const updateData: {
    title?: string;
    phaseId?: number;
    phase?: string;
    track?: string;
    targetDate?: string;
    description?: string;
    priority?: string;
    assignedTo?: string;
    status?: string;
    completedDate?: string | null;
    isPriorityT30?: boolean;
  } = {};

  if (formData.title !== undefined) updateData.title = formData.title;
  if (formData.phaseId !== undefined) {
    updateData.phaseId = formData.phaseId;
    updateData.phase = PHASE_NAMES[formData.phaseId] || "Phase";
  }
  if (formData.track !== undefined) updateData.track = formData.track;
  if (formData.targetDate !== undefined) updateData.targetDate = formData.targetDate;
  if (formData.description !== undefined) updateData.description = formData.description;
  if (formData.priority !== undefined) updateData.priority = formData.priority;
  if (formData.assignedTo !== undefined) updateData.assignedTo = formData.assignedTo;
  if (formData.status !== undefined) {
    updateData.status = formData.status;
    updateData.completedDate =
      formData.status === "completed" ? new Date().toISOString().split("T")[0] : null;
  }
  if (formData.isPriorityT30 !== undefined) updateData.isPriorityT30 = formData.isPriorityT30;

  await db
    .update(milestones)
    .set(updateData)
    .where(eq(milestones.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteMilestoneAction(id: number) {
  await db
    .delete(milestones)
    .where(eq(milestones.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function updateCargoStatusAction(id: number, status: string) {
  await db
    .update(cargoBoxes)
    .set({ status })
    .where(eq(cargoBoxes.id, id));

  revalidatePath("/");
  return { success: true };
}

async function checkCargoPlacement(placement: string, currentPlacement?: string | null) {
  const profile = await db.query.relocationProfile.findFirst();
  return validateCargoPlacement({ placement, isRoofBoxFitted: profile?.roofBoxFitted ?? true, currentPlacement });
}

export async function updateCargoBoxAction(
  id: number,
  formData: {
    boxNumber?: string;
    channel?: string;
    title?: string;
    trackingCode?: string;
    trackingUrl?: string;
    carrierName?: string;
    weightKg?: number;
    volumeM3?: number;
    destinationRoom?: string;
    assignedTo?: string;
    priority?: string;
    status?: string;
    estimatedValueEur?: number;
    notes?: string;
    placement?: string;
  }
) {
  if (formData.placement !== undefined) {
    const [current] = await db.select({ placement: cargoBoxes.placement }).from(cargoBoxes).where(eq(cargoBoxes.id, id));
    const placementError = await checkCargoPlacement(formData.placement, current?.placement);
    if (placementError) return { success: false as const, error: placementError };
  }
  const updateData = pruneUndefined(formData);
  if (formData.trackingCode && !formData.trackingUrl) {
    const generatedUrl = generateDpdTrackingUrl(formData.trackingCode);
    if (generatedUrl) updateData.trackingUrl = generatedUrl;
  }

  await db
    .update(cargoBoxes)
    .set(updateData)
    .where(eq(cargoBoxes.id, id));

  revalidatePath("/");
  return { success: true as const };
}

export async function deleteCargoBoxAction(id: number) {
  await db
    .delete(cargoBoxes)
    .where(eq(cargoBoxes.id, id));

  revalidatePath("/");
  return { success: true as const };
}

type NewCargoBoxInput = {
  boxNumber: string;
  channel: string;
  title: string;
  trackingCode?: string;
  trackingUrl?: string;
  carrierName?: string;
  weightKg?: number;
  volumeM3?: number;
  destinationRoom?: string;
  assignedTo?: string;
  priority?: string;
  estimatedValueEur?: number;
  notes?: string;
  placement?: string;
};

export async function addCargoBoxAction(formData: NewCargoBoxInput) {
  const placement = formData.placement ?? "trunk";
  const placementError = await checkCargoPlacement(placement);
  if (placementError) return { success: false as const, error: placementError };
  return insertCargoBox(formData, placement);
}

async function insertCargoBox(formData: NewCargoBoxInput, placement: string) {
  const trackingUrl =
    formData.trackingUrl ||
    (formData.trackingCode ? generateDpdTrackingUrl(formData.trackingCode) : null);

  await db.insert(cargoBoxes).values({
    boxNumber: formData.boxNumber,
    channel: formData.channel,
    title: formData.title,
    trackingCode: formData.trackingCode || null,
    trackingUrl,
    carrierName: formData.carrierName || "Car",
    weightKg: formData.weightKg || 0,
    volumeM3: formData.volumeM3 || 0,
    destinationRoom: formData.destinationRoom || "Living Room",
    assignedTo: formData.assignedTo || "Both",
    priority: formData.priority || "medium",
    status: formData.channel === "Car Trunk" ? "packed" : "planning",
    estimatedValueEur: formData.estimatedValueEur || 0,
    notes: formData.notes || null,
    placement,
  });

  revalidatePath("/");
  return { success: true as const };
}

export async function addPropertyAction(formData: {
  title: string;
  listingType?: string;
  source?: string;
  sourceUrl?: string;
  referenceCode?: string;
  price: number;
  depositMonths?: number;
  additionalGuaranteeMonths?: number;
  neighborhood?: string;
  district?: string;
  address?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  floorNumber?: number;
  propertyType?: string;
  bedrooms?: number;
  bathrooms?: number;
  totalSqm?: number;
  usefulSqm?: number;
  hasElevator?: boolean;
  hasTerrace?: boolean;
  hasBalcony?: boolean;
  hasAc?: boolean;
  hasHeating?: boolean;
  isExterior?: boolean;
  isFurnished?: boolean;
  allowsPets?: boolean;
  assignedTo?: string;
  pros?: string;
  cons?: string;
  privateNotes?: string;
  description?: string;
}) {
  await db.insert(properties).values({
    title: formData.title,
    listingType: formData.listingType || "rent",
    source: formData.source || "idealista",
    sourceUrl: formData.sourceUrl || null,
    referenceCode: formData.referenceCode || null,
    price: formData.price,
    depositMonths: formData.depositMonths ?? 1.0,
    additionalGuaranteeMonths: formData.additionalGuaranteeMonths ?? 0.0,
    agencyFee: 0.0, // Ley 12/2023 0€
    contractType: "habitual",
    neighborhood: formData.neighborhood || "Ruzafa",
    district: formData.district || null,
    address: formData.address || null,
    postalCode: formData.postalCode || null,
    latitude: formData.latitude || null,
    longitude: formData.longitude || null,
    floorNumber: formData.floorNumber ?? null,
    propertyType: formData.propertyType || "apartment",
    bedrooms: formData.bedrooms || 2,
    bathrooms: formData.bathrooms || 1,
    totalSqm: formData.totalSqm || null,
    usefulSqm: formData.usefulSqm || null,
    hasElevator: formData.hasElevator ?? false,
    hasTerrace: formData.hasTerrace ?? false,
    hasBalcony: formData.hasBalcony ?? false,
    hasAc: formData.hasAc ?? false,
    hasHeating: formData.hasHeating ?? false,
    isExterior: formData.isExterior ?? true,
    isFurnished: formData.isFurnished ?? true,
    allowsPets: formData.allowsPets ?? true,
    assignedTo: formData.assignedTo || "Both",
    pros: formData.pros || null,
    cons: formData.cons || null,
    privateNotes: formData.privateNotes || null,
    description: formData.description || null,
    status: "interested",
    personalScore: 85,
    calculatedScore: 85.0,
  });

  revalidatePath("/");
  return { success: true };
}

export async function updatePropertyStatusAction(id: number, newStatus: string) {
  await db
    .update(properties)
    .set({ status: newStatus })
    .where(eq(properties.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function updatePropertyAction(
  id: number,
  formData: {
    title?: string;
    price?: number;
    neighborhood?: string;
    bedrooms?: number;
    bathrooms?: number;
    usefulSqm?: number;
    additionalGuaranteeMonths?: number;
    assignedTo?: string;
    status?: string;
    sourceUrl?: string;
    hasElevator?: boolean;
    hasTerrace?: boolean;
    hasAc?: boolean;
    allowsPets?: boolean;
    pros?: string;
    cons?: string;
  }
) {
  await db
    .update(properties)
    .set(formData)
    .where(eq(properties.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deletePropertyAction(id: number) {
  await db
    .delete(properties)
    .where(eq(properties.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deletePropertiesBulkAction(ids: number[]) {
  if (!ids || ids.length === 0) return { success: true };

  await db
    .delete(properties)
    .where(inArray(properties.id, ids));

  revalidatePath("/");
  return { success: true };
}

export async function schedulePropertyViewingAction(formData: {
  propertyId: number;
  viewingDate: string;
  viewingTime?: string;
  viewingType?: "in_person" | "video";
  assignedTo?: string;
  location?: string;
  notes?: string;
  syncToTimeline?: boolean;
}) {
  const property = await db.query.properties.findFirst({
    where: eq(properties.id, formData.propertyId),
  });
  if (!property) return { success: false, error: "Property not found" };

  const rawDate = formData.viewingDate.trim();
  const datePart = rawDate.split("T")[0];
  const timePart = formData.viewingTime || (rawDate.includes("T") ? rawDate.split("T")[1] : "17:00");
  const fullDateTime = `${datePart} ${timePart}`;

  // 1. Insert viewing record
  await db.insert(viewings).values({
    propertyId: formData.propertyId,
    viewingDate: fullDateTime,
    attendees: formData.assignedTo || property.assignedTo || "Both",
    notes: formData.notes
      ? `[${(formData.viewingType || "in_person").toUpperCase()}] ${formData.notes}`
      : `[${(formData.viewingType || "in_person").toUpperCase()}]`,
  });

  // 2. Update property status & viewing date
  await db
    .update(properties)
    .set({
      status: "contacted",
      viewingDate: fullDateTime,
    })
    .where(eq(properties.id, formData.propertyId));

  // 3. Sync to Timeline Milestones & Calendar export
  if (formData.syncToTimeline !== false) {
    const language = (await cookies()).get("vlc_lang")?.value === "pl" ? "pl" : "en";
    const copy = translations[language].housing;
    const isVideo = formData.viewingType === "video";
    const typeLabel = isVideo ? copy.videoViewingTask : copy.inPersonViewingTask;
    const formatLabel = { in_person: copy.inPerson, video: copy.video }[formData.viewingType || "in_person"];
    const title = `[${typeLabel}] ${property.title}`;
    const location = formData.location || property.address || property.neighborhood || "Valencia, Spain";
    const icsUid = `viewing-prop-${property.id}-${datePart.replace(/-/g, "")}@vlchousing.app`;
    const descriptionValues = {
      title: property.title,
      rent: copy.perMonth.replace("{amount}", formatMoney(property.price, language)),
      type: formatLabel,
      notes: formData.notes || "",
    };

    await db.insert(milestones).values({
      phaseId: 2,
      phase: PHASE_NAMES[2],
      track: "housing",
      title,
      description: copy.viewingTaskDescription.replace(
        /\{(title|rent|type|notes)\}/g,
        (_, field: keyof typeof descriptionValues) => descriptionValues[field]
      ),
      targetDate: datePart,
      priority: "high",
      status: "pending",
      assignedTo: formData.assignedTo || property.assignedTo || "Both",
      isPriorityT30: true,
      location,
      icsUid,
    });
  }

  revalidatePath("/");
  return { success: true };
}

export async function togglePetStepStatusAction(id: number, currentStatus: string) {
  const newStatus = currentStatus === "completed" ? "pending" : "completed";
  const completedDate = newStatus === "completed" ? new Date().toISOString().split("T")[0] : null;

  await db
    .update(petTransitSteps)
    .set({
      status: newStatus,
      completedDate,
    })
    .where(eq(petTransitSteps.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function updatePetTransitStepAction(
  id: number,
  formData: {
    title?: string;
    description?: string;
    targetDate?: string;
    completedDate?: string | null;
    status?: string;
    assignedTo?: string;
    complianceRule?: string;
    notes?: string;
    sortOrder?: number;
  }
) {
  const updateData = pruneUndefined(formData);
  if (formData.status !== undefined && formData.completedDate === undefined) {
    updateData.completedDate =
      formData.status === "completed" ? new Date().toISOString().split("T")[0] : null;
  }

  await db
    .update(petTransitSteps)
    .set(updateData)
    .where(eq(petTransitSteps.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function addPetTransitStepAction(formData: {
  title: string;
  stepCode?: string;
  description?: string;
  targetDate?: string;
  status?: string;
  assignedTo?: string;
  complianceRule?: string;
  notes?: string;
}) {
  const code = formData.stepCode || `PET_STEP_${Date.now()}`;
  await db.insert(petTransitSteps).values({
    stepCode: code,
    title: formData.title,
    description: formData.description || null,
    targetDate: formData.targetDate || null,
    status: formData.status || "pending",
    assignedTo: formData.assignedTo || "Marlena",
    complianceRule: formData.complianceRule || null,
    notes: formData.notes || null,
  });

  revalidatePath("/");
  return { success: true };
}

export async function deletePetTransitStepAction(id: number) {
  await db
    .delete(petTransitSteps)
    .where(eq(petTransitSteps.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function addRelocationExpenseAction(formData: {
  category: string;
  name: string;
  amountEur: number;
  amountOriginal?: number;
  currencyOriginal?: string;
  exchangeRateUsed?: number;
  paymentStatus: string;
  payer: string;
  notes?: string;
}) {
  await db.insert(relocationExpenses).values({
    category: formData.category,
    name: formData.name,
    amountEur: formData.amountEur,
    amountOriginal: formData.amountOriginal ?? formData.amountEur,
    currencyOriginal: formData.currencyOriginal || "EUR",
    exchangeRateUsed: formData.exchangeRateUsed ?? 4.30,
    paymentStatus: formData.paymentStatus || "estimated",
    payer: formData.payer || "Both",
    notes: formData.notes || null,
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateRelocationExpenseAction(
  id: number,
  formData: {
    category?: string;
    name?: string;
    amountEur?: number;
    amountOriginal?: number;
    currencyOriginal?: string;
    exchangeRateUsed?: number;
    paymentStatus?: string;
    payer?: string;
    dueDate?: string;
    paidDate?: string;
    notes?: string;
  }
) {
  await db
    .update(relocationExpenses)
    .set(pruneUndefined(formData))
    .where(eq(relocationExpenses.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteRelocationExpenseAction(id: number) {
  await db
    .delete(relocationExpenses)
    .where(eq(relocationExpenses.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function addWarsawInventoryItemAction(formData: {
  itemName: string;
  room: string;
  category?: string;
  quantity?: number;
  condition?: string;
  estimatedValuePln?: number;
  isEssential?: boolean;
  notes?: string;
}) {
  await db.insert(warsawApartmentItems).values({
    itemName: formData.itemName,
    room: formData.room,
    category: formData.category || "Furniture",
    quantity: formData.quantity || 1,
    condition: formData.condition || "good",
    estimatedValuePln: formData.estimatedValuePln || 0,
    isEssential: formData.isEssential ?? true,
    notes: formData.notes || null,
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateWarsawInventoryItemAction(
  id: number,
  formData: {
    itemName?: string;
    room?: string;
    category?: string;
    quantity?: number;
    condition?: string;
    estimatedValuePln?: number;
    isEssential?: boolean;
    notes?: string;
  }
) {
  await db
    .update(warsawApartmentItems)
    .set(pruneUndefined(formData))
    .where(eq(warsawApartmentItems.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function updateWarsawItemConditionAction(
  id: number,
  condition: string,
  notes?: string
) {
  const updateData: { condition: string; notes?: string } = { condition };
  if (notes !== undefined) {
    updateData.notes = notes;
  }

  await db
    .update(warsawApartmentItems)
    .set(updateData)
    .where(eq(warsawApartmentItems.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteWarsawInventoryItemAction(id: number) {
  await db
    .delete(warsawApartmentItems)
    .where(eq(warsawApartmentItems.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteWarsawInventoryItemsBulkAction(ids: number[]) {
  if (!ids || ids.length === 0) return { success: true };

  await db
    .delete(warsawApartmentItems)
    .where(inArray(warsawApartmentItems.id, ids));

  revalidatePath("/");
  return { success: true };
}

export async function addTransitLogAction(formData: {
  legNumber: number;
  driver?: string;
  departureTime: string;
  arrivalTime?: string;
  startLocation: string;
  endLocation: string;
  startKm: number;
  endKm: number;
  restStopDurationMinutes?: number;
  notes?: string;
  gpsLatitude?: number;
  gpsLongitude?: number;
}) {
  await db.insert(transitLogs).values({
    legNumber: formData.legNumber || 1,
    driver: formData.driver || "Patryk",
    departureTime: formData.departureTime,
    arrivalTime: formData.arrivalTime || null,
    startLocation: formData.startLocation,
    endLocation: formData.endLocation,
    startKm: formData.startKm || 0,
    endKm: formData.endKm || 0,
    restStopDurationMinutes: formData.restStopDurationMinutes || 0,
    notes: formData.notes || null,
    gpsLatitude: formData.gpsLatitude || null,
    gpsLongitude: formData.gpsLongitude || null,
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateTransitLogAction(
  id: number,
  formData: {
    legNumber?: number;
    driver?: string;
    departureTime?: string;
    arrivalTime?: string | null;
    startLocation?: string;
    endLocation?: string;
    startKm?: number;
    endKm?: number;
    restStopDurationMinutes?: number;
    notes?: string;
    gpsLatitude?: number;
    gpsLongitude?: number;
  }
) {
  await db
    .update(transitLogs)
    .set(pruneUndefined(formData))
    .where(eq(transitLogs.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteTransitLogAction(id: number) {
  await db
    .delete(transitLogs)
    .where(eq(transitLogs.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function addTransitReceiptAction(formData: {
  category: string;
  timestamp: string;
  locationOrHighway: string;
  country: string;
  amountEur: number;
  currencyOriginal?: string;
  amountOriginal?: number;
  liters?: number;
  pricePerLiterEur?: number;
  odometerKm?: number;
  receiptRef?: string;
  isElectronicBadge?: boolean;
  payer?: string;
  notes?: string;
  syncToRelocationExpenses?: boolean;
}) {
  await db.insert(transitReceipts).values({
    category: formData.category || "fuel",
    timestamp: formData.timestamp,
    locationOrHighway: formData.locationOrHighway,
    country: formData.country || "FR",
    amountEur: formData.amountEur,
    currencyOriginal: formData.currencyOriginal || "EUR",
    amountOriginal: formData.amountOriginal ?? formData.amountEur,
    liters: formData.liters ?? null,
    pricePerLiterEur: formData.pricePerLiterEur ?? null,
    odometerKm: formData.odometerKm ?? null,
    receiptRef: formData.receiptRef || null,
    isElectronicBadge: formData.isElectronicBadge ?? false,
    payer: formData.payer || "Both",
    notes: formData.notes || null,
  });

  if (formData.syncToRelocationExpenses) {
    await syncTransitReceiptsToExpensesInternal();
  }

  revalidatePath("/");
  return { success: true };
}

export async function updateTransitReceiptAction(
  id: number,
  formData: {
    category?: string;
    timestamp?: string;
    locationOrHighway?: string;
    country?: string;
    amountEur?: number;
    currencyOriginal?: string;
    amountOriginal?: number;
    liters?: number;
    pricePerLiterEur?: number;
    odometerKm?: number;
    receiptRef?: string;
    isElectronicBadge?: boolean;
    payer?: string;
    notes?: string;
    syncToRelocationExpenses?: boolean;
  }
) {
  const syncToExpenses = formData.syncToRelocationExpenses;
  const { syncToRelocationExpenses: _, ...updateFields } = formData;

  await db
    .update(transitReceipts)
    .set(pruneUndefined(updateFields))
    .where(eq(transitReceipts.id, id));

  if (syncToExpenses) {
    await syncTransitReceiptsToExpensesInternal();
  }

  revalidatePath("/");
  return { success: true };
}

export async function deleteTransitReceiptAction(id: number, syncToExpenses = false) {
  await db
    .delete(transitReceipts)
    .where(eq(transitReceipts.id, id));

  if (syncToExpenses) {
    await syncTransitReceiptsToExpensesInternal();
  }

  revalidatePath("/");
  return { success: true };
}

async function syncTransitReceiptsToExpensesInternal() {
  const allReceipts = await db.select().from(transitReceipts);
  const totalActualEur = allReceipts.reduce((sum, r) => sum + r.amountEur, 0);
  const roundedEur = Math.round(totalActualEur * 100) / 100;

  const existingFuelExpense = await db.query.relocationExpenses.findFirst({
    where: eq(relocationExpenses.category, "fuel_tolls"),
  });

  if (existingFuelExpense) {
    await db
      .update(relocationExpenses)
      .set({
        amountEur: roundedEur > 0 ? roundedEur : existingFuelExpense.amountEur,
        paymentStatus: roundedEur > 0 ? "paid" : existingFuelExpense.paymentStatus,
        notes: `Route A actual fuel & toll receipts total (${allReceipts.length} logged)`,
      })
      .where(eq(relocationExpenses.id, existingFuelExpense.id));
  }
}

export async function syncTransitReceiptsToExpensesAction() {
  await syncTransitReceiptsToExpensesInternal();
  revalidatePath("/");
  return { success: true };
}

export async function getRelocationProfileAction() {
  const profile = await db.query.relocationProfile.findFirst();
  if (profile) return profile;

  const [created] = await db
    .insert(relocationProfile)
    .values({
      moveDate: (await getSavedTrip()).arrivalAt.slice(0, 10),
      originCity: "Warsaw",
      originCountry: "Poland",
      destinationCity: "Valencia",
      destinationCountry: "Spain",
      petsCount: 2,
      petsType: "cats",
      petNames: "Mimi & Gucio",
      vehicleModel: "Skoda Octavia Combi",
      vehicleMaxPayloadKg: 450.0,
      trunkCapacityKg: 180.0,
      passengerWeightKg: 160.0,
      patrykMonthlyIncomePln: 26000.0,
      marlenaMonthlyIncomePln: 12000.0,
      warsawApartmentRentPln: 3000.0,
      warsawApartmentAdminFeePln: 800.0,
      warsawRyczaltTaxRate: 0.085,
      liquidReservesEur: 15000.0,
      exchangeRateEurPln: 4.30,
      hasCompletedOnboarding: true,
    })
    .returning();

  return created;
}

export async function updateRelocationProfileAction(formData: (Partial<RelocationProfileData> | Partial<NewRelocationProfile>) & { expectedPlanVersion?: number }) {
  return createSafeAction(z.looseObject({ moveDate: z.iso.date().optional(), expectedPlanVersion: planVersionSchema.optional(), roofBoxFitted: z.boolean().optional(),
    vehicleHeightWithBoxM: z.number().positive().nullable().optional(), roofLoadLimitKg: z.number().positive().optional(),
    roofBarsKg: z.number().nonnegative().optional(), roofBoxEmptyKg: z.number().nonnegative().optional(),
    roofBoxSpeedCapKmh: z.number().positive().optional(), loadedConsumptionLPer100Km: z.number().positive().optional(),
  }).superRefine((data, ctx) => {
    if (data.moveDate !== undefined && data.expectedPlanVersion === undefined) ctx.addIssue({ code: "custom", path: ["expectedPlanVersion"], message: "Reload the latest plan before saving the arrival date." });
  }), async () => {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required to update shared setup.");
  const { departureAt: _departure, arrivalAt: _arrival, expectedPlanVersion, ...profileInput } = formData as Partial<RelocationProfileData> & { expectedPlanVersion?: number };
  const result = await db.transaction(async tx => {
    const existing = await tx.query.relocationProfile.findFirst();
    const storedTrip = await tx.query.tripPlan.findFirst();
    if (!storedTrip) throw new Error("Household trip is missing");
    const isArrivalChange = profileInput.moveDate !== undefined && profileInput.moveDate !== storedTrip.arrivalAt.slice(0, 10);
    const currentTrip = profileInput.moveDate === undefined
      ? storedTrip
      : await claimPlanVersion(tx, planVersionSchema.parse(expectedPlanVersion), { shouldCapturePreviousPlan: isArrivalChange });
    const now = new Date().toISOString();
    let trip = currentTrip;
    if (isArrivalChange) {
      const date = z.iso.date().parse(profileInput.moveDate);
      const settings = readTripSettings(currentTrip);
      const pins = settings.pinnedAnchors.includes("days") ? ["arrival", "days"] : ["departure", "arrival"];
      const stays = await tx.select().from(tripOvernightStays).where(eq(tripOvernightStays.status, "locked"));
      const plan = computeSavedTrip({ ...settings, arrivalAt: `${date}${currentTrip.arrivalAt.slice(10)}`, pinnedAnchors: pins }, stays);
      [trip] = await tx.update(tripPlan).set({ ...plan, pinnedAnchors: plan.pinnedAnchors.join(","), updatedBy: partner, updatedAt: now }).where(eq(tripPlan.id, 1)).returning();
    }
    const updateData = { ...pruneUndefined(profileInput), moveDate: getTripArrival(trip).slice(0, 10), updatedAt: now, setupLastUpdatedBy: partner, setupLastUpdatedAt: now };
    const [profile] = existing
      ? await tx.update(relocationProfile).set(updateData).where(eq(relocationProfile.id, existing.id)).returning()
      : await tx.insert(relocationProfile).values(updateData).returning();
    return { ...profile, departureAt: trip.departureAt, arrivalAt: trip.arrivalAt, planVersion: trip.planVersion };
  });

  revalidatePath("/");
  return result;
  })(formData);
}

export async function saveRelocationProfileAction(formData: (RelocationProfileData | NewRelocationProfile) & { expectedPlanVersion?: number }) {
  return updateRelocationProfileAction(formData);
}

export async function completeOnboardingAction(formData?: (Partial<RelocationProfileData> | Partial<NewRelocationProfile>) & { expectedPlanVersion?: number }) {
  const payload = {
    ...(formData || {}),
    hasCompletedOnboarding: true,
  };
  return updateRelocationProfileAction(payload);
}

export async function saveSetupCoreAction(formData: Pick<RelocationProfileData, "moveDate" | "originCity" | "destinationCity"> & { expectedPlanVersion: number }) {
  return updateRelocationProfileAction({
    ...formData,
    setupCoreCompleted: true,
    hasCompletedOnboarding: true,
  });
}

async function requireTripPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error(TRIP_AUTH_ERROR);
  return partner;
}

export async function getTripStateAction() {
  return createSafeAction(z.object({}).strict(), async () => {
    await requireTripPartner();
    const [[plan], stays, checkins] = await db.batch([
      db.select().from(tripPlan), db.select().from(tripOvernightStays), db.select().from(tripCheckins).orderBy(tripCheckins.id),
    ]);
    if (!plan) throw new Error("Household trip is missing");
    return { plan, stays, checkins };
  })({});
}

/** An authenticated visit can adopt the new catalog for an untouched trip; startup stays additive. */
export async function upgradeTripConnectionAction(input: unknown) {
  const schema = z.object({ expectedRouteId: tripSettingsSchema.shape.activeRouteId, expectedEntryLeg: tripSettingsSchema.shape.entryLeg,
    expectedConnection: z.enum(["a72", "hermsdorf"]), expectedPlanVersion: planVersionSchema }).strict();
  return createSafeAction(schema, async expected => {
    const partner = await requireTripPartner();
    const result = await db.transaction(async tx => {
      const current = await tx.query.tripPlan.findFirst();
      if (!current) throw new Error("Household trip is missing");
      if (current.planVersion !== expected.expectedPlanVersion) throw new Error(PLAN_CHANGED_ERROR);
      if (current.germanConnection !== null || current.entryLeg !== "PL_S8_A4") return { hasChanged: false };
      const progress = await tx.select({ id: tripCheckins.id }).from(tripCheckins);
      const stays = await tx.select({ status: tripOvernightStays.status }).from(tripOvernightStays);
      if (progress.length > 0 || stays.some(stay => stay.status !== "cancelled")) return { hasChanged: false };
      assertRouteWrite({ storedRouteId: current.activeRouteId, requestedRouteId: current.activeRouteId, expectedRouteId: expected.expectedRouteId,
        storedEntryLeg: current.entryLeg, requestedEntryLeg: current.entryLeg, expectedEntryLeg: expected.expectedEntryLeg,
        storedConnection: "hermsdorf", requestedConnection: "a72", expectedConnection: expected.expectedConnection,
        hasProgress: false, hasAnyProgress: false, hasSavedStays: false, isConfirmed: false });
      await claimPlanVersion(tx, expected.expectedPlanVersion);
      const plan = computeSavedTrip({ ...readTripSettings(current), germanConnection: "a72" }, []);
      await tx.update(tripPlan).set({ ...plan, pinnedAnchors: plan.pinnedAnchors.join(","), updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripPlan.id, 1));
      await tx.update(relocationProfile).set({ moveDate: getTripArrival(plan).slice(0, 10) });
      return { hasChanged: true };
    });
    if (result.hasChanged) revalidatePath("/");
    return result;
  })(input);
}

export async function saveTripSettingsAction(input: unknown) {
  return saveCompleteTripAction(input);
}

export async function saveCompleteTripAction(input: unknown) {
  const writeSchema = tripSettingsSchema.extend({ expectedRouteId: tripSettingsSchema.shape.activeRouteId, expectedEntryLeg: tripSettingsSchema.shape.entryLeg, expectedConnection: z.enum(["a72", "hermsdorf"]), confirmRouteChange: z.boolean().optional(), expectedPlanVersion: planVersionSchema,
    shouldRestorePrevious: z.boolean().optional(), isArrivalConfirmed: z.boolean().optional(),
    tonightStop: z.object({ nightIndex: z.number().int().positive(), nodeId: z.string(), remainingDrivingMinutes: z.number().positive().max(1440).optional() }).optional(),
    cancelNights: z.array(z.number().int().positive()).default([]), upserts: z.array(overnightStaySchema).default([]) });
  const schema = writeSchema.superRefine(({ expectedRouteId: _expected, expectedEntryLeg: _expectedEntry, expectedConnection: _expectedConnection, confirmRouteChange: _confirmed, expectedPlanVersion: _version, shouldRestorePrevious: _restore, isArrivalConfirmed: _arrival, cancelNights, upserts, tonightStop, ...settings }, ctx) => {
    const isMatchingStop = upserts.length === 1 && upserts[0].nightIndex === tonightStop?.nightIndex && upserts[0].nodeId === tonightStop?.nodeId && cancelNights.length === 0;
    if (tonightStop && !isMatchingStop) ctx.addIssue({ code: "custom", path: ["tonightStop"], message: "Save only the stopping town whose preview was checked." });
    try { computeSavedTrip(settings, []); }
    catch (error) { ctx.addIssue({ code: "custom", path: ["pinnedAnchors"], message: error instanceof Error ? error.message : "Invalid trip settings" }); }
  });
  return createSafeAction(schema, async ({ expectedRouteId, expectedEntryLeg, expectedConnection, confirmRouteChange, expectedPlanVersion, cancelNights, upserts, tonightStop, shouldRestorePrevious, isArrivalConfirmed, ...requested }) => {
    const partner = await requireTripPartner();
    const saved = await db.transaction(async tx => {
      const current = await tx.query.tripPlan.findFirst();
      if (!current) throw new Error("Household trip is missing");
      const settings = settingsForCompleteSave(requested, current, { shouldRestore: shouldRestorePrevious === true });
      const progress = await tx.select({ routeId: tripCheckins.routeId }).from(tripCheckins);
      const allStays = await tx.select().from(tripOvernightStays);
      assertRouteWrite({ storedRouteId: current.activeRouteId, requestedRouteId: settings.activeRouteId, expectedRouteId,
        storedConnection: current.germanConnection ?? "hermsdorf", requestedConnection: settings.germanConnection ?? "hermsdorf", expectedConnection,
        hasSavedStays: allStays.some(stay => stay.status !== "cancelled"),
        storedEntryLeg: current.entryLeg, requestedEntryLeg: settings.entryLeg, expectedEntryLeg, hasAnyProgress: progress.length > 0,
        hasProgress: progress.some(row => row.routeId == null || row.routeId === current.activeRouteId), isConfirmed: confirmRouteChange === true });
      await claimPlanVersion(tx, expectedPlanVersion);
      if (shouldRestorePrevious) return restorePreviousTrip(tx, current, allStays, partner, { isArrivalConfirmed: isArrivalConfirmed === true });
      if (tonightStop) await assertTonightStopWrite(tx, settings, allStays, tonightStop);
      await cancelHeldNights(tx, allStays, cancelNights, partner);
      const stays = allStays.filter(stay => stay.status === "locked");
      const plan = computeSavedTrip(settings, stays);
      await assertDayRulesWrite(tx, current, settings, allStays);
      const [row] = await tx.update(tripPlan).set({ ...plan, pinnedAnchors: plan.pinnedAnchors.join(","), updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripPlan.id, 1)).returning();
      if (!row) throw new Error("Household trip is missing");
      for (const stay of upserts) await writeSuggestedStay(tx, row, stay, partner);
      await tx.update(relocationProfile).set({ moveDate: getTripArrival(row).slice(0, 10) });
      return row;
    });
    revalidatePath("/");
    return saved;
  })(input);
}

type TripTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function settingsForCompleteSave(requested: TripSettings, current: typeof tripPlan.$inferSelect, { shouldRestore }: { shouldRestore: boolean }) {
  if (shouldRestore) {
    if (!current.previousPlan) throw new Error(NO_PREVIOUS_PLAN_ERROR);
    return current.previousPlan.settings;
  }
  return withStoredDayRules(requested, current);
}

async function cancelHeldNights(tx: TripTransaction, stays: typeof tripOvernightStays.$inferSelect[], nights: number[], partner: "Patryk" | "Marlena") {
  for (const nightIndex of nights) {
    const stay = stays.find(row => row.nightIndex === nightIndex);
    if (stay?.status !== "suggested") throw new Error("Only held stops can be released by a trip adjustment");
    await tx.update(tripOvernightStays).set({ status: "cancelled", updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripOvernightStays.nightIndex, nightIndex));
  }
}

async function restorePreviousTrip(tx: TripTransaction, current: typeof tripPlan.$inferSelect, stays: typeof tripOvernightStays.$inferSelect[], partner: "Patryk" | "Marlena", confirmation: { isArrivalConfirmed: boolean }) {
  const previous = current.previousPlan;
  if (!previous) throw new Error(NO_PREVIOUS_PLAN_ERROR);
  const checkins = checkinsForRoute(await tx.select().from(tripCheckins), current.activeRouteId);
  const profile = await tx.query.relocationProfile.findFirst();
  const preview = previewPreviousPlan({ settings: readTripSettings(current), stays, previous, checkins, position: currentPosition(checkins), now: serverNow(), daylight: getDaylight,
    vehicleHeightM: profile?.vehicleHeightWithBoxM ?? undefined });
  if (!preview.canSave) throw new Error(PREVIOUS_PLAN_REFUSED_ERROR);
  if (preview.hasArrivalChange && !confirmation.isArrivalConfirmed) throw new Error(PREVIOUS_ARRIVAL_UNCONFIRMED_ERROR);
  const computed = computeSavedTrip(previous.settings, previous.stays.filter(stay => stay.status === "locked"));
  await tx.delete(tripOvernightStays);
  for (const stay of previous.stays) await tx.insert(tripOvernightStays).values({ ...stay, updatedBy: partner, updatedAt: new Date().toISOString() });
  const [row] = await tx.update(tripPlan).set({ ...computed, pinnedAnchors: computed.pinnedAnchors.join(","), updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripPlan.id, 1)).returning();
  await tx.update(relocationProfile).set({ moveDate: getTripArrival(row).slice(0, 10) });
  return row;
}

async function assertTonightStopWrite(tx: TripTransaction, settings: TripSettings, stays: typeof tripOvernightStays.$inferSelect[], stop: { nightIndex: number; nodeId: string; remainingDrivingMinutes?: number }) {
  const checkins = checkinsForRoute(await tx.select().from(tripCheckins), settings.activeRouteId);
  const profile = await tx.query.relocationProfile.findFirst();
  const preview = findTonightStops({ settings, stays, checkins, position: currentPosition(checkins), now: serverNow(), daylight: getDaylight,
    vehicleHeightM: profile?.vehicleHeightWithBoxM ?? undefined, remainingDrivingMinutes: stop.remainingDrivingMinutes });
  if (!preview.choices.some(choice => choice.nightIndex === stop.nightIndex && choice.node.id === stop.nodeId)) throw new Error(TONIGHT_STOP_REFUSED_ERROR);
}

/** A direct save that leaves out the dated day rules keeps the stored ones; `null` or `[]` clears them. */
function withStoredDayRules<T extends Pick<TripSettings, "dayDrivingAllowances" | "dayDepartureTimes">>(requested: T, current: typeof tripPlan.$inferSelect): T {
  return { ...requested, dayDrivingAllowances: requested.dayDrivingAllowances === undefined ? current.dayDrivingAllowances : requested.dayDrivingAllowances,
    dayDepartureTimes: requested.dayDepartureTimes === undefined ? current.dayDepartureTimes : requested.dayDepartureTimes };
}

const isSameRules = (stored: unknown, requested: unknown): boolean => JSON.stringify(stored ?? []) === JSON.stringify(requested ?? []);

async function assertDayRulesWrite(tx: TripTransaction, current: typeof tripPlan.$inferSelect, settings: z.infer<typeof tripSettingsSchema>, stays: typeof tripOvernightStays.$inferSelect[]) {
  const isDepartureChanged = !isSameRules(current.dayDepartureTimes, settings.dayDepartureTimes);
  if (isSameRules(current.dayDrivingAllowances, settings.dayDrivingAllowances) && !isDepartureChanged) return;
  const checkins = await tx.select().from(tripCheckins);
  const profile = await tx.query.relocationProfile.findFirst();
  const routeCheckins = checkinsForRoute(checkins, settings.activeRouteId);
  const preview = previewDepartureException({ settings, saved: readTripSettings(current), stays, position: currentPosition(routeCheckins), checkins: routeCheckins,
    previousDepartureAt: current.departureAt, now: serverNow(), daylight: getDaylight, vehicleHeightM: profile?.vehicleHeightWithBoxM ?? undefined });
  if (preview.canSave) return;
  throw new Error(isDepartureChanged ? DEPARTURE_TIME_REFUSED_ERROR : DRIVING_HOURS_REFUSED_ERROR);
}

async function writeSuggestedStay(tx: TripTransaction, plan: typeof tripPlan.$inferSelect, stay: z.infer<typeof overnightStaySchema>, partner: "Patryk" | "Marlena") {
  const route = composeRoute(plan.activeRouteId, plan.entryLeg, plan.germanConnection ?? "hermsdorf");
  if (stay.nightIndex >= plan.days || !route.nodes.some(node => node.id === stay.nodeId && node.kind !== "origin" && node.kind !== "destination")) throw new Error(STAY_OFF_ROUTE_ERROR);
  const existing = await tx.query.tripOvernightStays.findFirst({ where: eq(tripOvernightStays.nightIndex, stay.nightIndex) });
  if (existing?.status === "locked") throw new Error(BOOKED_STAY_CHANGE_ERROR);
  const bookingUrl = stay.bookingUrl === undefined && existing?.nodeId !== stay.nodeId ? null : stay.bookingUrl;
  const values = { ...stay, bookingUrl, status: "suggested" as const, updatedBy: partner, updatedAt: new Date().toISOString() };
  const [result] = await tx.insert(tripOvernightStays).values(values).onConflictDoUpdate({ target: tripOvernightStays.nightIndex, set: values }).returning();
  return result;
}

export async function upsertOvernightStayAction(input: unknown) {
  return createSafeAction(overnightStaySchema.extend({ expectedPlanVersion: planVersionSchema }), async ({ expectedPlanVersion, ...stay }) => {
    const partner = await requireTripPartner();
    const row = await db.transaction(async tx => {
      const plan = await claimPlanVersion(tx, expectedPlanVersion);
      return writeSuggestedStay(tx, plan, stay, partner);
    });
    revalidatePath("/");
    return { ...row, planVersion: expectedPlanVersion + 1 };
  })(input);
}

export async function saveOvernightBookingAction(input: unknown) {
  return createSafeAction(overnightStaySchema.extend({ expectedPlanVersion: planVersionSchema }), async ({ expectedPlanVersion, ...stay }) => {
    const partner = await requireTripPartner();
    const row = await db.transaction(async tx => {
      const plan = await claimPlanVersion(tx, expectedPlanVersion);
      const saved = await writeSuggestedStay(tx, plan, stay, partner);
      const profile = await tx.query.relocationProfile.findFirst();
      if (profile?.roofBoxFitted && profile.vehicleHeightWithBoxM && saved.garageHeightLimitM && saved.garageHeightLimitM < profile.vehicleHeightWithBoxM + VEHICLE_HEIGHT_MARGIN_M) throw new Error(GARAGE_TOO_LOW_ERROR);
      const stays = await tx.select().from(tripOvernightStays);
      const computed = computeSavedTrip(readTripSettings(plan), stays.filter(row => row.status === "locked" || row.nightIndex === stay.nightIndex));
      await tx.update(tripPlan).set({ ...computed, pinnedAnchors: computed.pinnedAnchors.join(","), updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripPlan.id, 1));
      const [booked] = await tx.update(tripOvernightStays).set({ status: "locked" }).where(eq(tripOvernightStays.nightIndex, stay.nightIndex)).returning();
      return booked;
    });
    revalidatePath("/");
    return row;
  })(input);
}

export async function lockOvernightStayAction(input: unknown) {
  return createSafeAction(nightSchema.extend({ expectedPlanVersion: planVersionSchema }), async ({ nightIndex, expectedPlanVersion }) => {
    const partner = await requireTripPartner();
    const result = await db.transaction(async tx => {
      const plan = await claimPlanVersion(tx, expectedPlanVersion);
      const stays = await tx.select().from(tripOvernightStays);
      const stay = stays.find(row => row.nightIndex === nightIndex);
      if (!plan || !stay || stay.status === "cancelled") throw new Error("Suggested stay is missing");
      const profile = await tx.query.relocationProfile.findFirst();
      if (profile?.roofBoxFitted && profile.vehicleHeightWithBoxM && stay.garageHeightLimitM && stay.garageHeightLimitM < profile.vehicleHeightWithBoxM + VEHICLE_HEIGHT_MARGIN_M) throw new Error(GARAGE_TOO_LOW_ERROR);
      const computed = computeSavedTrip(readTripSettings(plan), stays.filter(row => row.status === "locked" || row.nightIndex === nightIndex));
      await tx.update(tripPlan).set({ ...computed, pinnedAnchors: computed.pinnedAnchors.join(","), updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripPlan.id, 1));
      const [row] = await tx.update(tripOvernightStays).set({ status: "locked", updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripOvernightStays.nightIndex, nightIndex)).returning();
      return row;
    });
    revalidatePath("/");
    return result;
  })(input);
}

export async function cancelOvernightStayAction(input: unknown) {
  return createSafeAction(nightSchema.extend({ expectedPlanVersion: planVersionSchema }), async ({ nightIndex, expectedPlanVersion }) => {
    const partner = await requireTripPartner();
    const row = await db.transaction(async tx => {
      const plan = await claimPlanVersion(tx, expectedPlanVersion);
      const [stay] = await tx.update(tripOvernightStays).set({ status: "cancelled", updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripOvernightStays.nightIndex, nightIndex)).returning();
      if (!stay) throw new Error("Stay is missing");
      const stays = await tx.select().from(tripOvernightStays).where(eq(tripOvernightStays.status, "locked"));
      const computed = computeSavedTrip(readTripSettings(plan), stays);
      await tx.update(tripPlan).set({ ...computed, pinnedAnchors: computed.pinnedAnchors.join(","), updatedBy: partner, updatedAt: new Date().toISOString() }).where(eq(tripPlan.id, 1));
      return stay;
    });
    revalidatePath("/");
    return row;
  })(input);
}

export async function recordCheckinAction(input: unknown) {
  return createSafeAction(checkinSchema, async checkin => {
    const partner = await requireTripPartner();
    const [row] = await db.transaction(async tx => {
      const plan = await tx.query.tripPlan.findFirst();
      if (!plan) throw new Error("Household trip is missing");
      const routeId = stampCheckinRoute(checkin, plan);
      return tx.insert(tripCheckins).values({ ...checkin, germanConnection: checkin.germanConnection ?? "hermsdorf", routeId, createdBy: partner }).returning();
    });
    revalidatePath("/");
    return row;
  })(input);
}

export async function undoCheckinAction(input: unknown) {
  return createSafeAction(undoCheckinSchema, async ({ id }) => {
    await requireTripPartner();
    const [row] = await db.delete(tripCheckins).where(eq(tripCheckins.id, id)).returning();
    if (!row) throw new Error("Check-in is missing");
    revalidatePath("/");
    return { id: row.id };
  })(input);
}
