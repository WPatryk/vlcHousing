/**
 * Centralized Client Form Validators
 * Pure domain validation for modal forms across all workspaces.
 */

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateHousingForm(input: {
  title?: string;
  price?: number | string;
  neighborhood?: string;
  usefulSqm?: number | string;
  bedrooms?: number | string;
  bathrooms?: number | string;
  guaranteeMonths?: number | string;
  assignedTo?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const title = (input.title || "").trim();
  if (!title || title.length < 2) {
    errors.title = "Listing title is required (min 2 chars)";
  }

  const price = Number(input.price);
  if (isNaN(price) || price <= 0) {
    errors.price = "Monthly rent must be greater than €0";
  }

  const neighborhood = (input.neighborhood || "").trim();
  if (!neighborhood) {
    errors.neighborhood = "Neighborhood is required";
  }

  if (input.usefulSqm !== undefined && input.usefulSqm !== null && input.usefulSqm !== "") {
    const usefulSqm = Number(input.usefulSqm);
    if (isNaN(usefulSqm) || usefulSqm <= 0) {
      errors.usefulSqm = "Area must be greater than 0 m²";
    }
  }

  if (input.bedrooms !== undefined && input.bedrooms !== null && input.bedrooms !== "") {
    const bedrooms = Number(input.bedrooms);
    if (isNaN(bedrooms) || bedrooms < 0) {
      errors.bedrooms = "Bedrooms must be 0 or more";
    }
  }

  if (input.bathrooms !== undefined && input.bathrooms !== null && input.bathrooms !== "") {
    const bathrooms = Number(input.bathrooms);
    if (isNaN(bathrooms) || bathrooms < 0) {
      errors.bathrooms = "Bathrooms must be 0 or more";
    }
  }

  if (input.guaranteeMonths !== undefined && input.guaranteeMonths !== null && input.guaranteeMonths !== "") {
    const guarantee = Number(input.guaranteeMonths);
    if (isNaN(guarantee) || guarantee < 0 || guarantee > 2) {
      errors.guaranteeMonths = "Additional guarantee cannot exceed 2 months (Ley 12/2023 cap)";
    }
  }

  if (input.assignedTo && !["Patryk", "Marlena", "Both"].includes(input.assignedTo)) {
    errors.assignedTo = "Assigned partner must be Patryk, Marlena, or Both";
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateViewingForm(input: {
  viewingDate?: string;
  viewingTime?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const viewingDate = (input.viewingDate || "").trim();
  if (!viewingDate || !/^\d{4}-\d{2}-\d{2}$/.test(viewingDate)) {
    errors.viewingDate = "Valid viewing date is required (YYYY-MM-DD)";
  }

  const viewingTime = (input.viewingTime || "").trim();
  if (!viewingTime) {
    errors.viewingTime = "Time slot is required";
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateHandoverItemForm(input: {
  itemName?: string;
  room?: string;
  quantity?: number | string;
  estimatedValuePln?: number | string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const itemName = (input.itemName || "").trim();
  if (!itemName || itemName.length < 2) {
    errors.itemName = "Item name is required (min 2 chars)";
  }

  const room = (input.room || "").trim();
  if (!room) {
    errors.room = "Room assignment is required";
  }

  const quantity = Number(input.quantity);
  if (isNaN(quantity) || quantity < 1) {
    errors.quantity = "Quantity must be at least 1";
  }

  if (input.estimatedValuePln !== undefined && input.estimatedValuePln !== null && input.estimatedValuePln !== "") {
    const val = Number(input.estimatedValuePln);
    if (isNaN(val) || val < 0) {
      errors.estimatedValuePln = "Estimated value cannot be negative";
    }
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateCargoBoxForm(input: {
  boxNumber?: string;
  title?: string;
  weightKg?: number | string;
  channel?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const boxNumber = (input.boxNumber || "").trim();
  if (!boxNumber) {
    errors.boxNumber = "Box number or ID is required";
  }

  const title = (input.title || "").trim();
  if (!title || title.length < 2) {
    errors.title = "Box description is required (min 2 chars)";
  }

  const weightKg = Number(input.weightKg);
  if (isNaN(weightKg) || weightKg <= 0) {
    errors.weightKg = "Weight must be greater than 0 kg";
  }

  const channel = (input.channel || "").trim();
  if (channel && !["Car Trunk", "Courier Freight", "Sell WAW", "Buy VLC"].includes(channel)) {
    errors.channel = "Invalid cargo channel";
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateRunwayExpenseForm(input: {
  name?: string;
  amountEur?: number | string;
  amountOriginal?: number | string;
  currencyOriginal?: string;
  exchangeRateUsed?: number | string;
  category?: string;
  payer?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const name = (input.name || "").trim();
  if (!name || name.length < 2) {
    errors.name = "Expense name is required (min 2 chars)";
  }

  const amountEur = Number(input.amountEur);
  if (isNaN(amountEur) || amountEur <= 0) {
    errors.amountEur = "Amount must be greater than €0";
  }

  const category = (input.category || "").trim();
  if (!category) {
    errors.category = "Category is required";
  }

  if (input.payer && !["Patryk", "Marlena", "Both"].includes(input.payer)) {
    errors.payer = "Payer must be Patryk, Marlena, or Both";
  }

  if (input.currencyOriginal && !["EUR", "PLN"].includes(input.currencyOriginal)) {
    errors.currencyOriginal = "Currency must be EUR or PLN";
  }

  if (input.exchangeRateUsed !== undefined && input.exchangeRateUsed !== null && input.exchangeRateUsed !== "") {
    const rate = Number(input.exchangeRateUsed);
    if (isNaN(rate) || rate <= 0) {
      errors.exchangeRateUsed = "Exchange rate must be greater than 0";
    }
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export function validateMeterReading(
  initialStr?: string,
  finalStr?: string
): {
  isValid: boolean;
  errors: Record<string, string>;
  warning?: string;
} {
  const errors: Record<string, string> = {};
  let warning: string | undefined = undefined;

  let initialNum: number | null = null;
  if (initialStr && initialStr.trim() !== "") {
    const parsed = parseFloat(initialStr.replace(",", "."));
    if (isNaN(parsed) || parsed < 0) {
      errors.initialReading = "Baseline reading must be a non-negative number";
    } else {
      initialNum = parsed;
    }
  }

  let finalNum: number | null = null;
  if (finalStr && finalStr.trim() !== "") {
    const parsed = parseFloat(finalStr.replace(",", "."));
    if (isNaN(parsed) || parsed < 0) {
      errors.finalReading = "Final reading must be a non-negative number";
    } else {
      finalNum = parsed;
    }
  }

  if (initialNum !== null && finalNum !== null && finalNum < initialNum) {
    warning = "Final reading is lower than baseline index";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warning,
  };
}
