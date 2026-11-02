import type { TranslationSchema } from "@/lib/i18n/translations";

type HousingCopy = TranslationSchema["housing"];

export const PROPERTY_STATUSES = ["interested", "contacted", "visited", "applied", "accepted", "rejected"] as const;

const STATUS_KEYS: Record<string, keyof HousingCopy> = {
  interested: "statusPending",
  saved: "statusPending",
  contacted: "statusContacted",
  visited: "statusViewing",
  applied: "statusApplied",
  accepted: "statusAccepted",
  approved: "statusAccepted",
  rejected: "statusRejected",
};

export function propertyStatusLabel(status: string, copy: HousingCopy): string {
  const key = STATUS_KEYS[status];
  return key ? copy[key] : status;
}

const FIELD_ERROR_KEYS: Record<string, keyof HousingCopy> = {
  title: "errorTitle",
  price: "errorPrice",
  neighborhood: "errorNeighborhood",
  usefulSqm: "errorUsefulSqm",
  bedrooms: "errorBedrooms",
  bathrooms: "errorBathrooms",
  guaranteeMonths: "errorGuaranteeMonths",
  assignedTo: "errorAssignedTo",
  viewingDate: "errorViewingDate",
  viewingTime: "errorViewingTime",
};

export function housingFieldError(field: string, copy: HousingCopy): string {
  return copy[FIELD_ERROR_KEYS[field]];
}
