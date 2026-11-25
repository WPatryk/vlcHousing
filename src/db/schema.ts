import { sqliteTable, text, integer, real, unique, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { THING_PRIORITIES } from "../lib/shopping/things";
import { PAPER_KINDS } from "../lib/papers/kinds";
import { FILM_VENUES, IDEA_TYPES } from "../lib/ideas";

export const properties = sqliteTable("properties", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),

  listingType: text("listing_type").default("rent"), // 'rent' | 'sale'
  source: text("source"), // 'idealista', 'fotocasa', 'pisos.com', 'spotahome', 'habitaclia', 'agent', 'other'
  sourceUrl: text("source_url"),
  referenceCode: text("reference_code"),
  status: text("status").default("interested"), // 'interested', 'contacted', 'visited', 'applied', 'accepted', 'rejected', 'purchased', 'rented'
  assignedTo: text("assigned_to").default("Both"), // 'Patryk' | 'Marlena' | 'Both'

  title: text("title").notNull(),
  description: text("description"),
  price: real("price").notNull(), // Monthly rent or purchase price
  pricePerSqm: real("price_per_sqm"),

  // Rental specific
  depositMonths: real("deposit_months").default(1.0), // Fianza (1 month for habitual, 2 for seasonal)
  additionalGuaranteeMonths: real("additional_guarantee_months").default(0.0), // Max 2 months by law for habitual
  agencyFee: real("agency_fee").default(0.0), // 0€ by Ley 12/2023 for habitual
  contractType: text("contract_type").default("habitual"), // 'habitual' | 'temporal' | 'room'
  minStayMonths: integer("min_stay_months").default(12),
  availableFrom: text("available_from"),
  utilitiesIncluded: integer("utilities_included", { mode: "boolean" }).default(false),
  communityIncluded: integer("community_included", { mode: "boolean" }).default(true),

  // Location
  address: text("address"),
  neighborhood: text("neighborhood"),
  district: text("district"),
  postalCode: text("postal_code"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  floorNumber: integer("floor_number"),

  // Property Details
  propertyType: text("property_type").default("apartment"), // 'apartment', 'penthouse', 'duplex', 'studio', 'room'
  totalSqm: real("total_sqm"),
  usefulSqm: real("useful_sqm"),
  bedrooms: integer("bedrooms"),
  bathrooms: real("bathrooms"),

  // Features
  hasElevator: integer("has_elevator", { mode: "boolean" }).default(false),
  hasParking: integer("has_parking", { mode: "boolean" }).default(false),
  hasStorageRoom: integer("has_storage_room", { mode: "boolean" }).default(false),
  hasTerrace: integer("has_terrace", { mode: "boolean" }).default(false),
  hasBalcony: integer("has_balcony", { mode: "boolean" }).default(false),
  hasAc: integer("has_ac", { mode: "boolean" }).default(false),
  hasHeating: integer("has_heating", { mode: "boolean" }).default(false),
  isExterior: integer("is_exterior", { mode: "boolean" }).default(true),
  isFurnished: integer("is_furnished", { mode: "boolean" }).default(true),
  allowsPets: integer("allows_pets", { mode: "boolean" }).default(false),

  // Costs
  communityFees: real("community_fees").default(0.0),
  ibiAnnual: real("ibi_annual").default(0.0),
  estimatedUtilities: real("estimated_utilities").default(150.0),

  // Evaluation & Notes
  personalScore: integer("personal_score"), // 0-100
  calculatedScore: real("calculated_score"),
  pros: text("pros"),
  cons: text("cons"),
  privateNotes: text("private_notes"),
  viewingDate: text("viewing_date"),

  // Contacts
  agentName: text("agent_name"),
  agentPhone: text("agent_phone"),
  agentEmail: text("agent_email"),
  agencyName: text("agency_name"),
});

export const viewings = sqliteTable("viewings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  propertyId: integer("property_id").references(() => properties.id, { onDelete: "cascade" }),
  viewingDate: text("viewing_date").notNull(),
  attendees: text("attendees").default("Both"),
  firstImpression: text("first_impression"),
  noiseLevel: text("noise_level"),
  naturalLight: text("natural_light"),
  wouldMakeOffer: integer("would_make_offer", { mode: "boolean" }),
  maxWillingToPay: real("max_willing_to_pay"),
  notes: text("notes"),
});

export const cargoBoxes = sqliteTable("cargo_boxes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  boxNumber: text("box_number").notNull(), // 'Box #04', 'Trunk-1', etc.
  channel: text("channel").notNull(), // 'Car Trunk' | 'Courier Freight' | 'Sell WAW' | 'Buy VLC'
  title: text("title").notNull(),
  trackingCode: text("tracking_code"), // 'DPD #0192837192', etc.
  trackingUrl: text("tracking_url"),
  carrierName: text("carrier_name"), // 'DPD', 'FedEx', 'Car', 'OLX', 'IKEA'
  weightKg: real("weight_kg").default(0.0),
  volumeM3: real("volume_m3").default(0.0),
  destinationRoom: text("destination_room").default("Living Room"),
  assignedTo: text("assigned_to").default("Both"), // 'Patryk' | 'Marlena' | 'Both'
  priority: text("priority").default("medium"), // 'high' | 'medium' | 'low'
  status: text("status").default("planning"), // 'planning', 'packing', 'packed', 'loaded', 'in_transit', 'delivered', 'unpacked', 'listed', 'sold'
  estimatedValueEur: real("estimated_value_eur").default(0.0),
  notes: text("notes"),
  placement: text("placement").notNull().default("trunk"), // 'trunk' | 'cabin' | 'roof_box' (car-borne boxes only)
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const cargoItems = sqliteTable("cargo_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  boxId: integer("box_id").references(() => cargoBoxes.id, { onDelete: "cascade" }),
  itemName: text("item_name").notNull(),
  category: text("category").default("General"), // 'Electronics', 'Clothing', 'Kitchenware', 'Documents', 'Bedding', 'Furniture', 'Pet Supplies'
  isFragile: integer("is_fragile", { mode: "boolean" }).default(false),
  isCritical: integer("is_critical", { mode: "boolean" }).default(false),
  quantity: integer("quantity").default(1),
  assignedTo: text("assigned_to").default("Both"),
  notes: text("notes"),
});

export const milestones = sqliteTable("milestones", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  phase: text("phase").notNull(), // 'Phase 1: Warsaw Exit' | 'Phase 2: Cargo & Rentals' | 'Phase 3: Road & Pet Transit' | 'Phase 4: Valencia Landing'
  phaseId: integer("phase_id").notNull(), // 1, 2, 3, 4
  track: text("track").notNull(), // 'housing' | 'cargo' | 'pet_transit' | 'road_trip' | 'admin_legal' | 'finance'
  title: text("title").notNull(),
  description: text("description"),
  targetDate: text("target_date").notNull(),
  completedDate: text("completed_date"),
  priority: text("priority").default("medium"), // 'high' | 'medium' | 'low'
  status: text("status").default("pending"), // 'pending' | 'in_progress' | 'completed' | 'blocked'
  assignedTo: text("assigned_to").default("Both"), // 'Patryk' | 'Marlena' | 'Both'
  isPriorityT30: integer("is_priority_t30", { mode: "boolean" }).default(false),
  icsUid: text("ics_uid"),
  location: text("location"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const petTransitSteps = sqliteTable("pet_transit_steps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  stepCode: text("step_code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  targetDate: text("target_date"),
  completedDate: text("completed_date"),
  status: text("status").default("pending"), // 'pending' | 'in_progress' | 'completed'
  assignedTo: text("assigned_to").default("Marlena"),
  complianceRule: text("compliance_rule"),
  notes: text("notes"),
  sortOrder: integer("sort_order").default(0),
  daysFromFlight: integer("days_from_flight"),
  updatedAt: text("updated_at").notNull().default(""),
});

export const pets = sqliteTable("pets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  chipNumber: text("chip_number"),
  chipOn: text("chip_on"),
  rabiesOn: text("rabies_on"),
  rabiesValidUntil: text("rabies_valid_until"),
  isRabiesBooster: integer("is_rabies_booster", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const petTravel = sqliteTable("pet_travel", {
  id: integer("id").primaryKey(),
  flightOn: text("flight_on").notNull(),
  updatedAt: text("updated_at").notNull().default(""),
});

export const relocationExpenses = sqliteTable("relocation_expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  category: text("category").notNull(), // 'rental_deposit' | 'freight_courier' | 'fuel_tolls' | 'hotels_transit' | 'pet_transit' | 'furniture_ikea' | 'car_matriculation' | 'admin_fees' | 'other'
  name: text("name").notNull(),
  amountEur: real("amount_eur").notNull(),
  amountOriginal: real("amount_original"),
  currencyOriginal: text("currency_original").default("EUR"),
  exchangeRateUsed: real("exchange_rate_used").default(4.30),
  paymentStatus: text("payment_status").default("estimated"), // 'estimated' | 'booked' | 'paid'
  payer: text("payer").default("Both"), // 'Patryk' | 'Marlena' | 'Both'
  dueDate: text("due_date"),
  paidDate: text("paid_date"),
  notes: text("notes"),
});

export const neighborhoods = sqliteTable("neighborhoods", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  district: text("district"),
  atmosphere: text("atmosphere"),
  safetyRating: integer("safety_rating"),
  expatFriendly: integer("expat_friendly", { mode: "boolean" }),
  avgPricePerSqm: real("avg_price_per_sqm"),
  avgRentPerSqm: real("avg_rent_per_sqm"),
  notes: text("notes"),
});

export const warsawApartmentItems = sqliteTable("warsaw_apartment_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemName: text("item_name").notNull(),
  room: text("room").notNull(), // 'Kitchen' | 'Living Room' | 'Bedroom' | 'Bathroom' | 'Hallway' | 'Balcony'
  category: text("category").default("Furniture"), // 'Furniture' | 'Appliances' | 'Kitchenware' | 'Electronics' | 'Fixtures' | 'Other'
  quantity: integer("quantity").default(1),
  condition: text("condition").default("good"), // 'brand_new' | 'good' | 'fair' | 'needs_repair'
  estimatedValuePln: real("estimated_value_pln").default(0.0),
  isEssential: integer("is_essential", { mode: "boolean" }).default(true),
  notes: text("notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const transitLogs = sqliteTable("transit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  legNumber: integer("leg_number").notNull().default(1),
  driver: text("driver").notNull().default("Patryk"), // 'Patryk' | 'Marlena' | 'Both'
  departureTime: text("departure_time").notNull(),
  arrivalTime: text("arrival_time"),
  startLocation: text("start_location").notNull(),
  endLocation: text("end_location").notNull(),
  startKm: real("start_km").notNull().default(0.0),
  endKm: real("end_km").notNull().default(0.0),
  restStopDurationMinutes: integer("rest_stop_duration_minutes").default(0),
  notes: text("notes"),
  gpsLatitude: real("gps_latitude"),
  gpsLongitude: real("gps_longitude"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const transitReceipts = sqliteTable("transit_receipts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  category: text("category").notNull().default("fuel"), // 'fuel' | 'toll' | 'other'
  timestamp: text("timestamp").notNull(),
  locationOrHighway: text("location_or_highway").notNull(),
  country: text("country").notNull().default("FR"), // 'PL' | 'DE' | 'FR' | 'ES'
  amountEur: real("amount_eur").notNull(),
  currencyOriginal: text("currency_original").default("EUR"),
  amountOriginal: real("amount_original"),
  liters: real("liters"),
  pricePerLiterEur: real("price_per_liter_eur"),
  odometerKm: real("odometer_km"),
  receiptRef: text("receipt_ref"),
  isElectronicBadge: integer("is_electronic_badge", { mode: "boolean" }).default(false),
  payer: text("payer").default("Both"), // 'Patryk' | 'Marlena' | 'Both'
  notes: text("notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const relocationProfile = sqliteTable("relocation_profile", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  moveDate: text("move_date").notNull().default("2026-11-06"),
  originCity: text("origin_city").notNull().default("Warsaw"),
  originCountry: text("origin_country").notNull().default("Poland"),
  destinationCity: text("destination_city").notNull().default("Valencia"),
  destinationCountry: text("destination_country").notNull().default("Spain"),
  petsCount: integer("pets_count").notNull().default(2),
  petsType: text("pets_type").notNull().default("cats"),
  petNames: text("pet_names").default("Mimi & Gucio"),
  roofBoxFitted: integer("roof_box_fitted", { mode: "boolean" }).notNull().default(true),
  vehicleHeightWithBoxM: real("vehicle_height_with_box_m"),
  roofLoadLimitKg: real("roof_load_limit_kg").notNull().default(75),
  roofBarsKg: real("roof_bars_kg").notNull().default(5),
  roofBoxEmptyKg: real("roof_box_empty_kg").notNull().default(15),
  roofBoxSpeedCapKmh: real("roof_box_speed_cap_kmh").notNull().default(130),
  loadedConsumptionLPer100Km: real("loaded_consumption_l_per_100_km").notNull().default(8.5),
  vehicleModel: text("vehicle_model").notNull().default("Skoda Octavia Combi"),
  vehicleMaxPayloadKg: real("vehicle_max_payload_kg").notNull().default(450.0),
  trunkCapacityKg: real("trunk_capacity_kg").notNull().default(180.0),
  passengerWeightKg: real("passenger_weight_kg").notNull().default(160.0),
  patrykMonthlyIncomePln: real("patryk_monthly_income_pln").notNull().default(26000.0),
  marlenaMonthlyIncomePln: real("marlena_monthly_income_pln").notNull().default(12000.0),
  patrykIncomeRegime: text("patryk_income_regime").notNull().default("b2b_ryczalt"),
  patrykIncomeCurrency: text("patryk_income_currency").notNull().default("PLN"),
  patrykGrossIncome: real("patryk_gross_income").notNull().default(25000.0),
  patrykNetIncome: real("patryk_net_income").notNull().default(4626.0),
  patrykRyczaltRate: real("patryk_ryczalt_rate").notNull().default(0.12),
  patrykZusSocialPln: real("patryk_zus_social_pln").notNull().default(1600.0),
  patrykHealthPln: real("patryk_health_pln").notNull().default(700.0),
  patrykTaxForm: text("patryk_tax_form").notNull().default("ryczalt"),
  patrykDeductibleCostsPln: real("patryk_deductible_costs_pln").notNull().default(0.0),
  patrykZusType: text("patryk_zus_type").notNull().default("standard"),
  patrykReserves: real("patryk_reserves").notNull().default(5000.0),
  patrykReservesCurrency: text("patryk_reserves_currency").notNull().default("EUR"),
  marlenaIncomeRegime: text("marlena_income_regime").notNull().default("flat_net"),
  marlenaIncomeCurrency: text("marlena_income_currency").notNull().default("EUR"),
  marlenaGrossIncome: real("marlena_gross_income").notNull().default(1700.0),
  marlenaNetIncome: real("marlena_net_income").notNull().default(1700.0),
  marlenaRyczaltRate: real("marlena_ryczalt_rate").notNull().default(0.12),
  marlenaZusSocialPln: real("marlena_zus_social_pln").notNull().default(1600.0),
  marlenaHealthPln: real("marlena_health_pln").notNull().default(700.0),
  marlenaTaxForm: text("marlena_tax_form").notNull().default("ryczalt"),
  marlenaDeductibleCostsPln: real("marlena_deductible_costs_pln").notNull().default(0.0),
  marlenaZusType: text("marlena_zus_type").notNull().default("standard"),
  marlenaReserves: real("marlena_reserves").notNull().default(5000.0),
  marlenaReservesCurrency: text("marlena_reserves_currency").notNull().default("EUR"),
  jointReserves: real("joint_reserves").notNull().default(5000.0),
  jointReservesCurrency: text("joint_reserves_currency").notNull().default("EUR"),
  valenciaBurnAmount: real("valencia_burn_amount").notNull().default(2350.0),
  valenciaBurnCurrency: text("valencia_burn_currency").notNull().default("EUR"),
  warsawApartmentRentPln: real("warsaw_apartment_rent_pln").notNull().default(3000.0),
  warsawApartmentRentCurrency: text("warsaw_apartment_rent_currency").notNull().default("PLN"),
  warsawApartmentAdminFeePln: real("warsaw_apartment_admin_fee_pln").notNull().default(800.0),
  warsawApartmentAdminFeeCurrency: text("warsaw_apartment_admin_fee_currency").notNull().default("PLN"),
  warsawRyczaltTaxRate: real("warsaw_ryczalt_tax_rate").notNull().default(0.085),
  liquidReservesEur: real("liquid_reserves_eur").notNull().default(15000.0),
  exchangeRateEurPln: real("exchange_rate_eur_pln").notNull().default(4.30),
  housingWarsawGrossPln: real("housing_warsaw_gross_pln").notNull().default(3000.0),
  housingWarsawCzynszPln: real("housing_warsaw_czynsz_pln").notNull().default(800.0),
  housingWarsawTaxRate: real("housing_warsaw_tax_rate").notNull().default(0.085),
  housingWarsawReservePln: real("housing_warsaw_reserve_pln").notNull().default(0.0),
  housingExchangeRate: real("housing_exchange_rate").notNull().default(4.30),
  housingIncludeWarsawInSolvency: integer("housing_include_warsaw_in_solvency", { mode: "boolean" }).notNull().default(true),
  housingPatrykIncome: real("housing_patryk_income").notNull().default(2500.0),
  housingPatrykCurrency: text("housing_patryk_currency").notNull().default("EUR"),
  housingMarlenaIncome: real("housing_marlena_income").notNull().default(1700.0),
  housingMarlenaCurrency: text("housing_marlena_currency").notNull().default("EUR"),
  housingDebts: real("housing_debts").notNull().default(0.0),
  housingDebtsCurrency: text("housing_debts_currency").notNull().default("EUR"),
  splitRatioPatrykPercent: real("split_ratio_patryk_percent").notNull().default(50.0),
  hasCompletedOnboarding: integer("has_completed_onboarding", { mode: "boolean" }).notNull().default(false),
  setupCoreCompleted: integer("setup_core_completed", { mode: "boolean" }).notNull().default(false),
  setupLastUpdatedBy: text("setup_last_updated_by"),
  setupLastUpdatedAt: text("setup_last_updated_at"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

export type RelocationProfile = typeof relocationProfile.$inferSelect;
export type NewRelocationProfile = typeof relocationProfile.$inferInsert;
export type Property = typeof properties.$inferSelect;
export type NewProperty = typeof properties.$inferInsert;
export type CargoBox = typeof cargoBoxes.$inferSelect;
export type NewCargoBox = typeof cargoBoxes.$inferInsert;
export type CargoItem = typeof cargoItems.$inferSelect;
export type NewCargoItem = typeof cargoItems.$inferInsert;
export type Milestone = typeof milestones.$inferSelect;
export type NewMilestone = typeof milestones.$inferInsert;
export type PetTransitStep = typeof petTransitSteps.$inferSelect;
export type NewPetTransitStep = typeof petTransitSteps.$inferInsert;
export type Pet = typeof pets.$inferSelect;
export type RelocationExpense = typeof relocationExpenses.$inferSelect;
export type NewRelocationExpense = typeof relocationExpenses.$inferInsert;
export type Neighborhood = typeof neighborhoods.$inferSelect;
export type WarsawApartmentItem = typeof warsawApartmentItems.$inferSelect;
export type NewWarsawApartmentItem = typeof warsawApartmentItems.$inferInsert;
export type TransitLog = typeof transitLogs.$inferSelect;
export type NewTransitLog = typeof transitLogs.$inferInsert;
export type TransitReceipt = typeof transitReceipts.$inferSelect;
export type NewTransitReceipt = typeof transitReceipts.$inferInsert;


export const tripPlan = sqliteTable("trip_plan", {
  previousPlan: text("previous_plan", { mode: "json" }),
  dayDrivingAllowances: text("day_driving_allowances", { mode: "json" }),
  dayDepartureTimes: text("day_departure_times", { mode: "json" }),
  planVersion: integer("plan_version").notNull().default(0),
  hotelNightRateEur: real("hotel_night_rate_eur").notNull().default(100),
  id: integer("id").primaryKey().$type<1>(),
  activeRouteId: text("active_route_id").notNull(), entryLeg: text("entry_leg").notNull(),
  germanConnection: text("german_connection", { enum: ["a72", "hermsdorf"] }),
  departureAt: text("departure_at").notNull(), arrivalAt: text("arrival_at").notNull(), days: integer("days").notNull(),
  pinnedAnchors: text("pinned_anchors").notNull(),
  scheduledArrivalAt: text("scheduled_arrival_at").notNull(), slackMinutes: integer("slack_minutes").notNull(),
  preferredBlockMinutes: real("preferred_block_minutes").notNull(), maxBlockMinutes: real("max_block_minutes").notNull(),
  maxBlocksPerDay: integer("max_blocks_per_day").notNull(), maxDailyDrivingMinutes: real("max_daily_driving_minutes").notNull(),
  dayElapsedWarnMinutes: real("day_elapsed_warn_minutes").notNull(), midBlockStopMinutes: real("mid_block_stop_minutes").notNull(),
  mainBreakMinutes: real("main_break_minutes").notNull(), earliestStartLocalTime: text("earliest_start_local_time").notNull(),
  darkness: text("darkness", { enum: ["warn", "forbid", "ignore"] }).notNull(), paceKmh: real("pace_kmh").notNull(), speedCapKmh: real("speed_cap_kmh"),
  equipment3pmsf: text("equipment_3pmsf", { enum: ["yes", "no", "unknown"] }).notNull(),
  carriesSocksOrChains: integer("carries_socks_or_chains", { mode: "boolean" }).notNull(),
  updatedBy: text("updated_by", { enum: ["Patryk", "Marlena"] }), updatedAt: text("updated_at").notNull(),
});
export const tripOvernightStays = sqliteTable("trip_overnight_stays", {
  nightIndex: integer("night_index").primaryKey(), nodeId: text("node_id").notNull(),
  status: text("status", { enum: ["suggested", "locked", "cancelled"] }).notNull(),
  hotelName: text("hotel_name"), address: text("address"), phone: text("phone"), bookingRef: text("booking_ref"), bookingUrl: text("booking_url"),
  nightRateEur: real("night_rate_eur"), parkingFeeEur: real("parking_fee_eur"), garageHeightLimitM: real("garage_height_limit_m"),
  parkingSecurityType: text("parking_security_type"), notes: text("notes"),
  updatedBy: text("updated_by", { enum: ["Patryk", "Marlena"] }).notNull(), updatedAt: text("updated_at").notNull(),
});
export const tripCheckins = sqliteTable("trip_checkins", {
  id: integer("id").primaryKey({ autoIncrement: true }), nodeId: text("node_id"), kmFromStart: real("km_from_start").notNull(),
  source: text("source", { enum: ["tap", "gps", "odometer"] }).notNull(), odometerKm: real("odometer_km"),
  lat: real("lat"), lng: real("lng"), accuracyM: real("accuracy_m"), at: text("at").notNull(),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(), routeId: text("route_id"),
  germanConnection: text("german_connection", { enum: ["a72", "hermsdorf"] }).notNull().default("hermsdorf"),
});

export const moneyCategories = sqliteTable("money_categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  parentId: integer("parent_id").references((): AnySQLiteColumn => moneyCategories.id),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull(),
  isHidden: integer("is_hidden", { mode: "boolean" }).notNull().default(false),
});

export const moneyExpenses = sqliteTable("money_expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  amountCents: integer("amount_cents").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  spentOn: text("spent_on").notNull(),
  note: text("note"),
  paidBy: text("paid_by", { enum: ["joint", "Patryk", "Marlena"] }).notNull(),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  clientRequestId: text("client_request_id").unique(),
  billId: integer("bill_id").references((): AnySQLiteColumn => moneyBills.id),
  billDueOn: text("bill_due_on"),
}, (table) => [uniqueIndex("money_expenses_bill_due").on(table.billId, table.billDueOn)]);

export const moneyBills = sqliteTable("money_bills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  paidBy: text("paid_by", { enum: ["joint", "Patryk", "Marlena"] }).notNull().default("joint"),
  frequency: text("frequency", { enum: ["monthly", "yearly"] }).notNull(),
  dayOfMonth: integer("day_of_month").notNull(),
  month: integer("month"),
  amountCents: integer("amount_cents"),
  startsOn: text("starts_on").notNull(),
  endsOn: text("ends_on"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const moneyExpenseChanges = sqliteTable("money_expense_changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  expenseId: integer("expense_id").notNull().references(() => moneyExpenses.id),
  changedBy: text("changed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  changedAt: text("changed_at").notNull(),
  action: text("action", { enum: ["add", "edit", "delete", "restore"] }).notNull(),
  oldValues: text("old_values"),
  newValues: text("new_values"),
});

export const moneyPlan = sqliteTable("money_plan", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  month: text("month").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  amountCents: integer("amount_cents").notNull(),
}, (table) => [unique().on(table.month, table.categoryId)]);

export const moneyIncomeSetups = sqliteTable("money_income_setups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: text("person", { enum: ["Patryk", "Marlena"] }).notNull(),
  validFrom: text("valid_from").notNull(),
  taxForm: text("tax_form", { enum: ["ryczalt", "skala"] }).notNull(),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  ryczaltRatePercent: real("ryczalt_rate_percent"),
  socialZusCents: integer("social_zus_cents").notNull(),
  healthCents: integer("health_cents").notNull(),
}, (table) => [unique().on(table.person, table.validFrom)]);

export const moneyIncomeEntries = sqliteTable("money_income_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  month: text("month").notNull(),
  person: text("person", { enum: ["Patryk", "Marlena"] }).notNull(),
  grossCents: integer("gross_cents").notNull(),
  exchangeRate: real("exchange_rate"),
  costsCents: integer("costs_cents").notNull().default(0),
  socialZusCents: integer("social_zus_cents").notNull().default(0),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
}, (table) => [unique().on(table.month, table.person)]);

export const moneyIncomeSplit = sqliteTable("money_income_split", {
  id: integer("id").primaryKey(),
  basis: text("basis", { enum: ["average12", "lastMonth"] }).notNull(),
});

export const moneyClosedMonths = sqliteTable("money_closed_months", {
  month: text("month").primaryKey(),
  basis: text("basis", { enum: ["average12", "lastMonth"] }).notNull(),
  monthCount: integer("month_count").notNull(),
  patrykAverageNetCents: integer("patryk_average_net_cents").notNull(),
  marlenaAverageNetCents: integer("marlena_average_net_cents").notNull(),
  patrykShare: real("patryk_share").notNull(),
  marlenaShare: real("marlena_share").notNull(),
  closedBy: text("closed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  closedAt: text("closed_at").notNull(),
});

export const moneyWarsawRent = sqliteTable("money_warsaw_rent", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  validFrom: text("valid_from").notNull().unique(),
  rentCents: integer("rent_cents").notNull(),
  adminFeeCents: integer("admin_fee_cents").notNull(),
  taxRatePercent: real("tax_rate_percent").notNull(),
});

export const moneyOpeningBalance = sqliteTable("money_opening_balance", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  owedOn: text("owed_on").notNull(),
  owedBy: text("owed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  updatedAt: text("updated_at").notNull().default(""),
});

export const moneyPaybacks = sqliteTable("money_paybacks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  paidOn: text("paid_on").notNull(),
  paidBy: text("paid_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  note: text("note"),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull(),
  clientRequestId: text("client_request_id").unique(),
  updatedAt: text("updated_at").notNull().default(""),
});

export const moneyHistory = sqliteTable("money_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  month: text("month").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  amountCents: integer("amount_cents").notNull(),
}, (table) => [unique().on(table.month, table.categoryId)]);

export const moneySettleChanges = sqliteTable("money_settle_changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["payback", "opening"] }).notNull(),
  rowId: integer("row_id").notNull(),
  changedBy: text("changed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  changedAt: text("changed_at").notNull(),
  action: text("action", { enum: ["add", "edit", "delete", "restore"] }).notNull(),
  oldValues: text("old_values"),
  newValues: text("new_values"),
});

export const moneyBalanceChecks = sqliteTable("money_balance_checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  checkedOn: text("checked_on").notNull(),
  balanceCents: integer("balance_cents").notNull(),
  paidInCents: integer("paid_in_cents").notNull(),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  assignedTo: text("assigned_to", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  dueOn: text("due_on"),
  repeat: text("repeat", { enum: ["weekly", "monthly", "yearly"] }),
  repeatAnchorOn: text("repeat_anchor_on"),
  note: text("note"),
  doneAt: text("done_at"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const todoItems = sqliteTable("todo_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  todoId: integer("todo_id").notNull().references(() => todos.id),
  title: text("title").notNull(),
  isDone: integer("is_done", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const papers = sqliteTable("papers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  kind: text("kind", { enum: PAPER_KINDS }),
  assignedTo: text("assigned_to", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  doneAt: text("done_at"),
  deadlineOn: text("deadline_on"),
  appointmentOn: text("appointment_on"),
  appointmentTime: text("appointment_time"),
  appointmentAddress: text("appointment_address"),
  appointmentLink: text("appointment_link"),
  note: text("note"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const paperItems = sqliteTable("paper_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  paperId: integer("paper_id").notNull().references(() => papers.id),
  title: text("title").notNull(),
  isDone: integer("is_done", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  date: text("date").notNull(),
  startTime: text("start_time"),
  assignedTo: text("assigned_to", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  note: text("note"),
  repeat: text("repeat", { enum: ["weekly", "monthly", "yearly"] }),
  reminder: text("reminder", { enum: ["none", "1h", "1d", "7d"] }).notNull().default("1d"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const shoppingItems = sqliteTable("shopping_items", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  amount: text("amount"),
  shop: text("shop"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  boughtAt: text("bought_at"),
  boughtBy: text("bought_by", { enum: ["Patryk", "Marlena"] }),
});
export type ShoppingItem = typeof shoppingItems.$inferSelect;

export const shoppingThings = sqliteTable("shopping_things", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull(),
  link: text("link"),
  priority: text("priority", { enum: THING_PRIORITIES }).notNull(),
  note: text("note"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  boughtExpenseId: integer("bought_expense_id").references(() => moneyExpenses.id),
});
export type ShoppingThing = typeof shoppingThings.$inferSelect;

export const ideas = sqliteTable("ideas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  type: text("type", { enum: IDEA_TYPES }).notNull(),
  timing: text("timing"),
  place: text("place"),
  note: text("note"),
  link: text("link"),
  doneOn: text("done_on"),
  plannedOn: text("planned_on"),
  plannedTime: text("planned_time"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export type Idea = typeof ideas.$inferSelect;

export const restaurants = sqliteTable("restaurants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  cuisine: text("cuisine"),
  area: text("area"),
  price: integer("price"),
  wantedBy: text("wanted_by", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  note: text("note"),
  doneOn: text("done_on"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export type Restaurant = typeof restaurants.$inferSelect;

export const films = sqliteTable("films", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  venue: text("venue", { enum: FILM_VENUES }).notNull(),
  service: text("service"),
  wantedBy: text("wanted_by", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  note: text("note"),
  doneOn: text("done_on"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export type Film = typeof films.$inferSelect;
