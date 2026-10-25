import type {
  Property,
  CargoBox,
  RelocationExpense,
  Milestone,
  RelocationProfile,
  WarsawApartmentItem,
} from "@/db/schema";

export type TimelineTask = Milestone;
export type WarsawInventoryItem = WarsawApartmentItem;

/**
 * Builds a valid mock Property entity with sensible defaults and optional overrides.
 */
export function buildMockProperty(overrides: Partial<Property> = {}): Property {
  return {
    id: 1,
    createdAt: "2026-09-01T12:00:00.000Z",
    updatedAt: "2026-09-01T12:00:00.000Z",
    listingType: "rent",
    source: "idealista",
    sourceUrl: "https://www.idealista.com/inmueble/101234567/",
    referenceCode: "ID-101234",
    status: "interested",
    assignedTo: "Both",
    title: "Modern 2-Bed Apartment in Ruzafa",
    description: "Spacious renovated apartment with natural light and balcony",
    price: 1350,
    pricePerSqm: 15.88,
    depositMonths: 1.0,
    additionalGuaranteeMonths: 1.0,
    agencyFee: 0.0,
    contractType: "habitual",
    minStayMonths: 12,
    availableFrom: "2026-11-01",
    utilitiesIncluded: false,
    communityIncluded: true,
    address: "Carrer de Sueca 42",
    neighborhood: "Ruzafa",
    district: "Eixample",
    postalCode: "46006",
    latitude: 39.4612,
    longitude: -0.3734,
    floorNumber: 3,
    propertyType: "apartment",
    totalSqm: 85,
    usefulSqm: 78,
    bedrooms: 2,
    bathrooms: 1,
    hasElevator: true,
    hasParking: false,
    hasStorageRoom: false,
    hasTerrace: false,
    hasBalcony: true,
    hasAc: true,
    hasHeating: true,
    isExterior: true,
    isFurnished: true,
    allowsPets: true,
    communityFees: 60.0,
    ibiAnnual: 320.0,
    estimatedUtilities: 150.0,
    personalScore: 88,
    calculatedScore: 86.5,
    pros: "Great terrace, renovated kitchen, quiet street",
    cons: "No parking space",
    privateNotes: "Owner open to pets with pet deposit",
    viewingDate: "2026-10-15T16:00:00.000Z",
    agentName: "Carlos Gestor",
    agentPhone: "+34 612 345 678",
    agentEmail: "carlos@inmovalencia.es",
    agencyName: "InmoValencia",
    ...overrides,
  };
}

/**
 * Builds a valid mock CargoBox entity with sensible defaults and optional overrides.
 */
export function buildMockCargoBox(overrides: Partial<CargoBox> = {}): CargoBox {
  return {
    id: 1,
    boxNumber: "Box #01",
    channel: "Car Trunk",
    title: "Patryk Work & Audio Station",
    trackingCode: "DPD-9988776655",
    trackingUrl: "https://track.dpd.com/parcel/DPD-9988776655",
    carrierName: "Car",
    weightKg: 18.5,
    volumeM3: 0.08,
    destinationRoom: "Office",
    assignedTo: "Patryk",
    priority: "high",
    status: "packed",
    estimatedValueEur: 1200.0,
    notes: "Fragile electronics and audio interfaces",
    placement: "trunk",
    createdAt: "2026-09-01T12:00:00.000Z",
    ...overrides,
  };
}

/**
 * Builds a valid mock RelocationExpense entity with sensible defaults and optional overrides.
 */
export function buildMockExpense(overrides: Partial<RelocationExpense> = {}): RelocationExpense {
  return {
    id: 1,
    category: "rental_deposit",
    name: "Ruzafa Apartment Fianza & Guarantee",
    amountEur: 2700.0,
    amountOriginal: 2700.0,
    currencyOriginal: "EUR",
    exchangeRateUsed: 4.30,
    paymentStatus: "estimated",
    payer: "Both",
    dueDate: "2026-11-01",
    paidDate: null,
    notes: "1 month statutory fianza + 1 month additional guarantee",
    ...overrides,
  };
}

/**
 * Builds a valid mock TimelineTask / Milestone entity with sensible defaults and optional overrides.
 */
export function buildMockTask(overrides: Partial<TimelineTask> = {}): TimelineTask {
  return {
    id: 1,
    phase: "Phase 1: Warsaw Exit",
    phaseId: 1,
    track: "housing",
    title: "Sign Valencia Habitual Rental Agreement",
    description: "Review LAU compliance clauses and execute contract",
    targetDate: "2026-10-25",
    completedDate: null,
    priority: "high",
    status: "in_progress",
    assignedTo: "Both",
    isPriorityT30: true,
    icsUid: "milestone-task-001@vlchousing.app",
    location: "Valencia, Spain",
    createdAt: "2026-09-01T12:00:00.000Z",
    ...overrides,
  };
}

/**
 * Builds a valid mock RelocationProfile entity with sensible defaults and optional overrides.
 */
export function buildMockProfile(overrides: Partial<RelocationProfile> = {}): RelocationProfile {
  return {
    id: 1,
    moveDate: "2026-11-15",
    originCity: "Warsaw",
    originCountry: "Poland",
    destinationCity: "Valencia",
    destinationCountry: "Spain",
    petsCount: 2,
    petsType: "cats",
    petNames: "Mimi & Gucio",
    roofBoxFitted: true, vehicleHeightWithBoxM: null, roofLoadLimitKg: 75, roofBarsKg: 5, roofBoxEmptyKg: 15, roofBoxSpeedCapKmh: 130, loadedConsumptionLPer100Km: 8.5,
    vehicleModel: "Skoda Octavia Combi",
    vehicleMaxPayloadKg: 450.0,
    trunkCapacityKg: 180.0,
    passengerWeightKg: 160.0,
    patrykMonthlyIncomePln: 26000.0,
    marlenaMonthlyIncomePln: 12000.0,
    patrykIncomeRegime: "b2b_ryczalt",
    patrykTaxForm: "ryczalt",
    patrykDeductibleCostsPln: 0.0,
    patrykZusType: "standard",
    patrykIncomeCurrency: "PLN",
    patrykGrossIncome: 25000.0,
    patrykNetIncome: 4626.0,
    patrykRyczaltRate: 0.12,
    patrykZusSocialPln: 1600.0,
    patrykHealthPln: 700.0,
    patrykReserves: 5000.0,
    patrykReservesCurrency: "EUR",
    marlenaIncomeRegime: "flat_net",
    marlenaTaxForm: "ryczalt",
    marlenaDeductibleCostsPln: 0.0,
    marlenaZusType: "standard",
    marlenaIncomeCurrency: "EUR",
    marlenaGrossIncome: 1700.0,
    marlenaNetIncome: 1700.0,
    marlenaRyczaltRate: 0.12,
    marlenaZusSocialPln: 1600.0,
    marlenaHealthPln: 700.0,
    marlenaReserves: 5000.0,
    marlenaReservesCurrency: "EUR",
    jointReserves: 5000.0,
    jointReservesCurrency: "EUR",
    valenciaBurnAmount: 2350.0,
    valenciaBurnCurrency: "EUR",
    warsawApartmentRentPln: 3000.0,
    warsawApartmentRentCurrency: "PLN",
    warsawApartmentAdminFeePln: 800.0,
    warsawApartmentAdminFeeCurrency: "PLN",
    warsawRyczaltTaxRate: 0.085,
    liquidReservesEur: 15000.0,
    exchangeRateEurPln: 4.30,
    housingWarsawGrossPln: 3000.0,
    housingWarsawCzynszPln: 800.0,
    housingWarsawTaxRate: 0.085,
    housingWarsawReservePln: 0.0,
    housingExchangeRate: 4.30,
    housingIncludeWarsawInSolvency: true,
    housingPatrykIncome: 2500.0,
    housingPatrykCurrency: "EUR",
    housingMarlenaIncome: 1700.0,
    housingMarlenaCurrency: "EUR",
    housingDebts: 0.0,
    housingDebtsCurrency: "EUR",
    splitRatioPatrykPercent: 50.0,
    hasCompletedOnboarding: true,
    setupCoreCompleted: true,
    setupLastUpdatedBy: "Patryk",
    setupLastUpdatedAt: "2026-09-01T12:00:00.000Z",
    createdAt: "2026-09-01T12:00:00.000Z",
    updatedAt: "2026-09-01T12:00:00.000Z",
    ...overrides,
  };
}

/**
 * Builds a valid mock WarsawInventoryItem entity with sensible defaults and optional overrides.
 */
export function buildMockHandoverItem(overrides: Partial<WarsawInventoryItem> = {}): WarsawInventoryItem {
  return {
    id: 1,
    itemName: "Dining Table Oak",
    room: "Living Room",
    category: "Furniture",
    quantity: 1,
    condition: "good",
    estimatedValuePln: 1800.0,
    isEssential: true,
    notes: "Solid oak expandable table with 4 chairs",
    createdAt: "2026-09-01T12:00:00.000Z",
    ...overrides,
  };
}
