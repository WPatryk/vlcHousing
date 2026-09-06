import { initializeDatabase, createAllTables, client, db } from "./index";
import {
  properties,
  cargoBoxes,
  cargoItems,
  milestones,
  petTransitSteps,
  relocationExpenses,
  neighborhoods,
  warsawApartmentItems,
  transitLogs,
  transitReceipts,
  relocationProfile,
} from "./schema";
import {
  getDefaultFuelEntries,
  getDefaultTollWaypoints,
  getDefaultStints,
} from "@/lib/calculators/transit_expense_log";

export async function seedDatabase() {
  console.log("Ensuring database schema tables exist...");
  await createAllTables(client);

  console.log("Checking if data already exists...");
  await seedRelocationProfileIfEmpty();
  await seedWarsawInventoryIfEmpty();
  await seedTransitDataIfEmpty();

  const existingMilestones = await db.select().from(milestones);
  if (existingMilestones.length > 0) {
    console.log(`Database already seeded with ${existingMilestones.length} milestones. Skipping full overwrite.`);
    return;
  }

  console.log("Seeding canonical relocation domain data...");

  // 1. Neighborhoods
  await db.insert(neighborhoods).values([
    {
      name: "Ruzafa (L'Eixample)",
      district: "Eixample",
      atmosphere: "Trendy, bohemian, vibrant dining & cafe culture, close to Central Park",
      safetyRating: 5,
      expatFriendly: true,
      avgPricePerSqm: 2950,
      avgRentPerSqm: 14.5,
      notes: "Top choice for walkable lifestyle, close to train station and center.",
    },
    {
      name: "Benimaclet",
      district: "Benimaclet",
      atmosphere: "Village vibe, youthful, relaxed plazas, direct tram to beach and metro to center",
      safetyRating: 5,
      expatFriendly: true,
      avgPricePerSqm: 2300,
      avgRentPerSqm: 12.0,
      notes: "Great community feel, very quiet side streets, good cycling lanes.",
    },
    {
      name: "El Botànic (Extramurs)",
      district: "Extramurs",
      atmosphere: "Historic, adjacent to botanical gardens and Turia park, quiet residential",
      safetyRating: 5,
      expatFriendly: true,
      avgPricePerSqm: 2750,
      avgRentPerSqm: 13.5,
      notes: "Direct access to Turia riverbed park, ideal for dog walks.",
    },
    {
      name: "El Carmen (Ciutat Vella)",
      district: "Ciutat Vella",
      atmosphere: "Historic heart, narrow alleys, vibrant squares, medieval architecture",
      safetyRating: 4,
      expatFriendly: true,
      avgPricePerSqm: 3200,
      avgRentPerSqm: 15.0,
      notes: "High character, but parking can be difficult.",
    },
  ]).onConflictDoNothing();

  // 2. Properties (Rentals Primary)
  await db.insert(properties).values([
    {
      title: "Modern 2BR Flat with Terrace in Ruzafa",
      listingType: "rent",
      source: "idealista",
      sourceUrl: "https://www.idealista.com/inmueble/98234123/",
      status: "visited",
      assignedTo: "Both",
      price: 1200,
      depositMonths: 1.0,
      additionalGuaranteeMonths: 2.0,
      agencyFee: 0.0,
      contractType: "habitual",
      neighborhood: "Ruzafa (L'Eixample)",
      district: "Eixample",
      address: "Carrer de Cadis 42",
      postalCode: "46006",
      floorNumber: 4,
      propertyType: "apartment",
      totalSqm: 88,
      usefulSqm: 78,
      bedrooms: 2,
      bathrooms: 1,
      hasElevator: true,
      hasTerrace: true,
      hasAc: true,
      isExterior: true,
      isFurnished: true,
      allowsPets: true,
      communityFees: 60,
      ibiAnnual: 380,
      estimatedUtilities: 140,
      personalScore: 92,
      calculatedScore: 90.5,
      pros: "Large sunny terrace (18m2)\nCentral AC + heat pump\nPet friendly landlord\nElevator in building",
      cons: "Street parking only (garage rented separately for €110/mo)",
      privateNotes: "Landlord accepts sworn translated Polish payslips. Viewing conducted on Nov 12.",
      viewingDate: "2026-11-12",
      agentName: "Carlos Martinez",
      agentPhone: "+34 612 345 678",
      agencyName: "Ruzafa Living Real Estate",
    },
    {
      title: "Sunny Renovated Penthouse in Benimaclet",
      listingType: "rent",
      source: "fotocasa",
      sourceUrl: "https://www.fotocasa.es/es/alquiler/vivienda/valencia-capital/terraza/18273645/d",
      status: "interested",
      assignedTo: "Patryk",
      price: 1050,
      depositMonths: 1.0,
      additionalGuaranteeMonths: 1.0,
      agencyFee: 0.0,
      contractType: "habitual",
      neighborhood: "Benimaclet",
      district: "Benimaclet",
      address: "Carrer del Baró de San Petrillo 18",
      postalCode: "46020",
      floorNumber: 5,
      propertyType: "penthouse",
      totalSqm: 76,
      usefulSqm: 68,
      bedrooms: 2,
      bathrooms: 1,
      hasElevator: true,
      hasBalcony: true,
      hasTerrace: true,
      hasAc: true,
      isExterior: true,
      isFurnished: true,
      allowsPets: true,
      communityFees: 45,
      ibiAnnual: 320,
      estimatedUtilities: 125,
      personalScore: 88,
      calculatedScore: 86.0,
      pros: "Very quiet neighborhood\nDirect sunlight all day\nLow community fees",
      cons: "Smaller second bedroom (office setup only)",
      privateNotes: "Awaiting landlord response on pet size policy.",
      agentName: "Lucía Fernandez",
      agentPhone: "+34 654 987 321",
      agencyName: "Benimaclet Homes",
    },
    {
      title: "Bright 3BR near Turia Gardens in El Botànic",
      listingType: "rent",
      source: "habitaclia",
      status: "contacted",
      assignedTo: "Marlena",
      price: 1350,
      depositMonths: 1.0,
      additionalGuaranteeMonths: 1.0,
      agencyFee: 0.0,
      contractType: "habitual",
      neighborhood: "El Botànic (Extramurs)",
      district: "Extramurs",
      address: "Gran Via de Ferran el Catòlic 64",
      postalCode: "46008",
      floorNumber: 3,
      propertyType: "apartment",
      totalSqm: 105,
      usefulSqm: 95,
      bedrooms: 3,
      bathrooms: 2,
      hasElevator: true,
      hasBalcony: true,
      hasAc: true,
      hasHeating: true,
      isExterior: true,
      isFurnished: true,
      allowsPets: true,
      communityFees: 75,
      ibiAnnual: 460,
      estimatedUtilities: 160,
      personalScore: 85,
      calculatedScore: 84.0,
      pros: "300 meters from Turia riverbed\n2 full bathrooms\nSpacious layout",
      cons: "Higher rent price",
      agentName: "Javier Gomez",
      agencyName: "Valencia Turia Properties",
    },
  ]);

  // 3. Cargo Boxes & Inventory
  const [box1, box2, box3, box4, box7, box15, box20] = await Promise.all([
    db.insert(cargoBoxes).values({
      boxNumber: "Box #01 (Trunk)",
      channel: "Car Trunk",
      title: "Work Mac, Monitors & Peripherals",
      carrierName: "Car",
      weightKg: 18.0,
      volumeM3: 0.25,
      destinationRoom: "Home Office",
      assignedTo: "Patryk",
      priority: "high",
      status: "packed",
      estimatedValueEur: 3200,
      notes: "MacBook Pro, 27-inch 4K monitor in original padded box, ergonomic keyboard.",
    }).returning({ id: cargoBoxes.id }),

    db.insert(cargoBoxes).values({
      boxNumber: "Box #02 (Trunk)",
      channel: "Car Trunk",
      title: "Document Safe & NIE / Relocation Dossier",
      carrierName: "Car",
      weightKg: 8.5,
      volumeM3: 0.1,
      destinationRoom: "Living Room",
      assignedTo: "Marlena",
      priority: "high",
      status: "packed",
      estimatedValueEur: 500,
      notes: "Original Passports, Polish IDs, Sworn translations of payslips, Pet Passports, Rental contracts.",
    }).returning({ id: cargoBoxes.id }),

    db.insert(cargoBoxes).values({
      boxNumber: "Box #03 (Trunk)",
      channel: "Car Trunk",
      title: "Pet Road Essentials & Medical Kit",
      carrierName: "Car",
      weightKg: 6.0,
      volumeM3: 0.15,
      destinationRoom: "Living Room",
      assignedTo: "Marlena",
      priority: "high",
      status: "packed",
      estimatedValueEur: 200,
      notes: "Pet travel carrier, portable water dispenser, calming treats, vet records, leash & harness.",
    }).returning({ id: cargoBoxes.id }),

    db.insert(cargoBoxes).values({
      boxNumber: "Box #04 (DPD)",
      channel: "Courier Freight",
      title: "Winter Wardrobe & Outerwear",
      carrierName: "DPD",
      trackingCode: "DPD #0192837192",
      trackingUrl: "https://track.dpd.com/p/0192837192",
      weightKg: 19.2,
      volumeM3: 0.35,
      destinationRoom: "Master Bedroom",
      assignedTo: "Marlena",
      priority: "medium",
      status: "in_transit",
      estimatedValueEur: 1200,
      notes: "Heavy coats, boots, winter knitwear. Scheduled delivery in Valencia Nov 19.",
    }).returning({ id: cargoBoxes.id }),

    db.insert(cargoBoxes).values({
      boxNumber: "Box #07 (DPD)",
      channel: "Courier Freight",
      title: "Kitchenware & Espresso Machine",
      carrierName: "DPD",
      trackingCode: "DPD #0192837195",
      trackingUrl: "https://track.dpd.com/p/0192837195",
      weightKg: 14.5,
      volumeM3: 0.28,
      destinationRoom: "Kitchen",
      assignedTo: "Both",
      priority: "high",
      status: "in_transit",
      estimatedValueEur: 850,
      notes: "Sage Barista Express espresso machine (double-bubble wrapped), favorite pans, Japanese chef knives.",
    }).returning({ id: cargoBoxes.id }),

    db.insert(cargoBoxes).values({
      boxNumber: "Item #15 (OLX)",
      channel: "Sell WAW",
      title: "Living Room Sofa (OLX Active)",
      carrierName: "OLX",
      trackingCode: "OLX-PL-982137",
      trackingUrl: "https://www.olx.pl/d/oferta/kanapa-naroznik-CID628-ID982137.html",
      weightKg: 55.0,
      volumeM3: 1.8,
      destinationRoom: "Living Room",
      assignedTo: "Patryk",
      priority: "medium",
      status: "listed",
      estimatedValueEur: 350,
      notes: "Listed on OLX Warsaw for 1,500 PLN (~€350). Buyer pickup scheduled for Oct 28.",
    }).returning({ id: cargoBoxes.id }),

    db.insert(cargoBoxes).values({
      boxNumber: "Item #20 (IKEA)",
      channel: "Buy VLC",
      title: "King Mattress & Ergonomic Pillows (IKEA Alfafar)",
      carrierName: "IKEA",
      weightKg: 35.0,
      volumeM3: 0.8,
      destinationRoom: "Master Bedroom",
      assignedTo: "Marlena",
      priority: "high",
      status: "planning",
      estimatedValueEur: 450,
      notes: "Pre-selected IKEA Vågstranda pocket spring mattress 180x200cm. Pick up from IKEA Alfafar.",
    }).returning({ id: cargoBoxes.id }),
  ]);

  // Insert Cargo items
  await db.insert(cargoItems).values([
    { boxId: box1[0].id, itemName: "MacBook Pro 16 M3 Max", category: "Electronics", isFragile: true, isCritical: true, assignedTo: "Patryk" },
    { boxId: box1[0].id, itemName: "Dell UltraSharp 27 4K Display", category: "Electronics", isFragile: true, isCritical: true, assignedTo: "Patryk" },
    { boxId: box2[0].id, itemName: "Original Passports & Polish IDs", category: "Documents", isFragile: false, isCritical: true, assignedTo: "Both" },
    { boxId: box2[0].id, itemName: "Sworn Spanish Translations of Nóminas", category: "Documents", isFragile: false, isCritical: true, assignedTo: "Patryk" },
    { boxId: box3[0].id, itemName: "EU Pet Passport & Rabies Certificate", category: "Documents", isFragile: false, isCritical: true, assignedTo: "Marlena" },
    { boxId: box4[0].id, itemName: "Winter Wool Coats & Cashmere Sweaters", category: "Clothing", isFragile: false, isCritical: false, assignedTo: "Marlena" },
    { boxId: box7[0].id, itemName: "Sage Barista Espresso Machine", category: "Kitchenware", isFragile: true, isCritical: false, assignedTo: "Both" },
  ]);

  // 4. Milestones (Relocation Pipeline)
  await db.insert(milestones).values([
    // Phase 1: Warsaw Exit (T-90)
    {
      phase: "Phase 1: Warsaw Exit",
      phaseId: 1,
      track: "housing",
      title: "Gather 3 last Polish payslips + sworn Spanish translation for Seguro de Impago",
      description: "Required by Spanish landlords & default insurers (ARAG/Caser) to prove solvency under 35% DTI ratio.",
      targetDate: "2026-10-25",
      completedDate: "2026-10-24",
      priority: "high",
      status: "completed",
      assignedTo: "Patryk",
      isPriorityT30: true,
      location: "Warsaw, Poland",
    },
    {
      phase: "Phase 1: Warsaw Exit",
      phaseId: 1,
      track: "admin_legal",
      title: "Formal notice to Warsaw landlord (1-month lease termination window)",
      description: "Send written contract termination notice to current Polish landlord in accordance with Polish lease.",
      targetDate: "2026-10-15",
      completedDate: "2026-10-14",
      priority: "high",
      status: "completed",
      assignedTo: "Both",
      location: "Warsaw, Poland",
    },
    {
      phase: "Phase 1: Warsaw Exit",
      phaseId: 1,
      track: "finance",
      title: "Review Polish B2B / tax standing with accountant for cross-border move",
      description: "Ensure Polish tax compliance and evaluate Certificate of Fiscal Residence / A1 posting options.",
      targetDate: "2026-10-20",
      completedDate: "2026-10-20",
      priority: "medium",
      status: "completed",
      assignedTo: "Patryk",
    },

    // Phase 2: Cargo & Rentals (T-30 - Active)
    {
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "pet_transit",
      title: "Book pre-flight Polish vet clinical check & EU Pet Passport stamp",
      description: "Mandatory clinical examination stamped in Section X of EU Pet Passport within 24-48h of departure.",
      targetDate: "2026-11-10",
      priority: "high",
      status: "in_progress",
      assignedTo: "Marlena",
      isPriorityT30: true,
      location: "Klinika Weterynaryjna Warszawa",
    },
    {
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "road_trip",
      title: "Order Bip&Go / Fulli electronic toll transponder for French/Spanish highways",
      description: "Transponder mounted on windshield for 30 km/h non-stop Liber-t lanes in France & Via-T in Spain.",
      targetDate: "2026-11-01",
      priority: "high",
      status: "pending",
      assignedTo: "Patryk",
      isPriorityT30: true,
    },
    {
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "housing",
      title: "Schedule and confirm Valencia apartment viewing appointments",
      description: "Coordinate with estate agents in Ruzafa, Benimaclet, and El Botànic for arrival viewing week.",
      targetDate: "2026-11-05",
      priority: "high",
      status: "in_progress",
      assignedTo: "Both",
      isPriorityT30: true,
      location: "Valencia, Spain",
    },
    {
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "cargo",
      title: "Finalize DPD Courier freight collection date in Warsaw",
      description: "Dispatch heavy clothing & kitchen boxes ahead of road trip departure.",
      targetDate: "2026-11-08",
      priority: "medium",
      status: "pending",
      assignedTo: "Patryk",
      isPriorityT30: true,
    },

    // Phase 3: Road & Pet Transit (T-0)
    {
      phase: "Phase 3: Road & Pet Transit",
      phaseId: 3,
      track: "road_trip",
      title: "Route A Leg 1: Warsaw ➔ Nuremberg (780 km, secure garage)",
      description: "Drive via PL A2 and DE A10/A9. Overnight at business hotel with secure underground parking.",
      targetDate: "2026-11-15",
      priority: "high",
      status: "pending",
      assignedTo: "Patryk",
      location: "Nuremberg, Germany",
    },
    {
      phase: "Phase 3: Road & Pet Transit",
      phaseId: 3,
      track: "road_trip",
      title: "Route A Leg 2: Nuremberg ➔ Valence (730 km, gated hotel)",
      description: "Drive via DE A5 into France A36/A39/A7 bypass Lyon. Overnight at hotel with closed perimeter gate.",
      targetDate: "2026-11-16",
      priority: "high",
      status: "pending",
      assignedTo: "Both",
      location: "Valence, France",
    },
    {
      phase: "Phase 3: Road & Pet Transit",
      phaseId: 3,
      track: "road_trip",
      title: "Route A Leg 3: Valence ➔ Girona (620 km, CCTV monitored garage)",
      description: "Drive down French A9 to Spanish border (La Jonquera). Overnight in Girona with underground parking.",
      targetDate: "2026-11-17",
      priority: "high",
      status: "pending",
      assignedTo: "Both",
      location: "Girona, Spain",
    },
    {
      phase: "Phase 3: Road & Pet Transit",
      phaseId: 3,
      track: "road_trip",
      title: "Route A Leg 4: Girona ➔ Valencia (450 km toll-free AP-7)",
      description: "Final leg down the Mediterranean AP-7 highway directly to Valencia property.",
      targetDate: "2026-11-18",
      priority: "high",
      status: "pending",
      assignedTo: "Both",
      location: "Valencia, Spain",
    },

    // Phase 4: Valencia Landing (Day 1–30)
    {
      phase: "Phase 4: Valencia Landing",
      phaseId: 4,
      track: "admin_legal",
      title: "Book appointment for Empadronamiento at Ayuntamiento de Valencia",
      description: "Register municipal residency to unlock Spanish healthcare (SIP), public transit passes, and DGT matriculation.",
      targetDate: "2026-11-20",
      priority: "high",
      status: "pending",
      assignedTo: "Both",
      isPriorityT30: true,
      location: "Ajuntament de València",
    },
    {
      phase: "Phase 4: Valencia Landing",
      phaseId: 4,
      track: "pet_transit",
      title: "Register pet in RIVIA database at local Valencia veterinary clinic",
      description: "Mandatory registration under Valencian Law 2/2023 within 30 days of arrival.",
      targetDate: "2026-11-22",
      priority: "high",
      status: "pending",
      assignedTo: "Marlena",
      location: "Valencia, Spain",
    },
    {
      phase: "Phase 4: Valencia Landing",
      phaseId: 4,
      track: "admin_legal",
      title: "Submit DGT Modelo 06 for 100% vehicle matriculation tax exemption",
      description: "File tax exemption with Agencia Tributaria within 60 days of Empadronamiento.",
      targetDate: "2026-11-25",
      priority: "high",
      status: "pending",
      assignedTo: "Patryk",
      location: "Agencia Tributaria Valencia",
    },
  ]);

  // 5. Pet Transit Dossier Steps
  await db.insert(petTransitSteps).values([
    {
      stepCode: "microchip",
      title: "ISO 11784/11785 15-Digit Microchip",
      description: "Standard 15-digit transponder readable by ISO 11785 scanner.",
      complianceRule: "Must be implanted and recorded BEFORE or same day as rabies shot (Reg EU 576/2013).",
      status: "completed",
      completedDate: "2026-06-10",
      assignedTo: "Marlena",
      sortOrder: 1,
    },
    {
      stepCode: "rabies_vaccine",
      title: "Rabies Vaccination & 21-Day Waiting Rule",
      description: "Administered after microchip. Must wait 21 days for primary shot before travel.",
      complianceRule: "Valid starting Day 21 post-injection; Spain allows no derogation for unvaccinated pets.",
      status: "completed",
      completedDate: "2026-06-10",
      assignedTo: "Marlena",
      sortOrder: 2,
    },
    {
      stepCode: "eu_passport",
      title: "EU Pet Passport (Krajowa Izba Weterynaryjna)",
      description: "Official EU passport issued by registered Polish veterinarian.",
      complianceRule: "Contains chip number, rabies stickers, vet signature & owner identity.",
      status: "completed",
      completedDate: "2026-06-10",
      assignedTo: "Marlena",
      sortOrder: 3,
    },
    {
      stepCode: "carrier_booking",
      title: "IATA-Compliant Soft Travel Carrier",
      description: "Carrier max 55x40x23cm for in-cabin (PETC) or rigid crate for cargo hold.",
      complianceRule: "Pet must be able to stand, turn around, and lie down comfortably.",
      status: "in_progress",
      assignedTo: "Marlena",
      sortOrder: 4,
    },
    {
      stepCode: "vet_clinical_check",
      title: "Pre-Travel Vet Clinical Exam & Section X Stamp",
      description: "Polish authorized vet confirms pet is fit for travel and stamps Section X.",
      complianceRule: "Completed within 24 to 48 hours prior to scheduled departure.",
      status: "pending",
      targetDate: "2026-11-10",
      assignedTo: "Marlena",
      sortOrder: 5,
    },
    {
      stepCode: "rivia_register",
      title: "RIVIA Valencian Animal Identification Register",
      description: "Local Valencia vet scans microchip and enters pet into RIVIA database.",
      complianceRule: "Mandatory within 30 days of establishing residence under Valencian Law 2/2023.",
      status: "pending",
      targetDate: "2026-11-22",
      assignedTo: "Marlena",
      sortOrder: 6,
    },
    {
      stepCode: "seguro_rc",
      title: "Dog Civil Liability Insurance (Seguro de Responsabilidad Civil)",
      description: "Mandatory lifetime liability coverage for dogs under Spain's Ley 7/2023.",
      complianceRule: "Can be added to Home Contents policy or contracted standalone (€25-€50/yr).",
      status: "pending",
      targetDate: "2026-11-25",
      assignedTo: "Both",
      sortOrder: 7,
    },
  ]).onConflictDoNothing();

  // 6. Relocation Expenses (Runway)
  await db.insert(relocationExpenses).values([
    {
      category: "rental_deposit",
      name: "Valencia Apartment Fianza & Garantía Adicional (3m Deposit)",
      amountEur: 3600,
      paymentStatus: "estimated",
      payer: "Both",
      dueDate: "2026-11-18",
      notes: "1 month legal Fianza deposited into EVha + 2 months max Garantía Adicional.",
    },
    {
      category: "rental_deposit",
      name: "First Month Advance Rent",
      amountEur: 1200,
      paymentStatus: "estimated",
      payer: "Both",
      dueDate: "2026-11-18",
      notes: "November / December prorated first month rent.",
    },
    {
      category: "freight_courier",
      name: "DPD Express Courier Freight (4 Large Boxes / 70kg)",
      amountEur: 340,
      paymentStatus: "booked",
      payer: "Patryk",
      dueDate: "2026-11-08",
      notes: "Warsaw to Valencia door-to-door freight with tracking.",
    },
    {
      category: "fuel_tolls",
      name: "Route A Fuel Budget (2,650 km @ 7.5L/100km)",
      amountEur: 350,
      paymentStatus: "estimated",
      payer: "Patryk",
      notes: "Blended fuel price ~€1.72/L across PL, DE, FR, ES.",
    },
    {
      category: "fuel_tolls",
      name: "French Motorway Tolls (A36, A39, A7, A9) + Polish A2",
      amountEur: 125,
      paymentStatus: "estimated",
      payer: "Patryk",
      notes: "Polish A2 (138 PLN) + French autoroutes (~€92). Spanish AP-7 is €0 toll-free.",
    },
    {
      category: "fuel_tolls",
      name: "Bip&Go Electronic Toll Badge + Shipping to Warsaw",
      amountEur: 18,
      paymentStatus: "paid",
      payer: "Patryk",
      paidDate: "2026-10-20",
    },
    {
      category: "hotels_transit",
      name: "Transit Hotels (3 Nights with Private Secure Parking)",
      amountEur: 320,
      paymentStatus: "estimated",
      payer: "Both",
      notes: "Nuremberg, Valence, and Girona secure overnight stops.",
    },
    {
      category: "pet_transit",
      name: "Pet Passport, Pre-Travel Vet Clinical Exam & Airline/Train Fee",
      amountEur: 165,
      paymentStatus: "paid",
      payer: "Marlena",
      paidDate: "2026-06-10",
    },
    {
      category: "furniture_ikea",
      name: "IKEA Valencia Furniture & Living Essentials Starter Buffer",
      amountEur: 800,
      paymentStatus: "estimated",
      payer: "Both",
      notes: "King mattress, ergonomic desk chair, terrace setup.",
    },
    {
      category: "car_matriculation",
      name: "Spanish Vehicle Matriculation (ITV Import + DGT Fee + Plates)",
      amountEur: 280,
      paymentStatus: "estimated",
      payer: "Patryk",
      notes: "Import ITV (~€120), DGT Fee 1.1 (€99.77), Acrylic plates (€30), DGT sticker (€5). Modelo 06 is €0 exempt.",
    },
    {
      category: "admin_fees",
      name: "Sworn Spanish Translations of Polish Nóminas & Documents",
      amountEur: 140,
      paymentStatus: "paid",
      payer: "Marlena",
      paidDate: "2026-10-22",
    },
  ]);

  // 7. Warsaw Apartment Handover & Retained Inventory
  await seedWarsawInventoryIfEmpty();

  console.log("Database seeded successfully with all canonical relocation data!");
}

export async function seedWarsawInventoryIfEmpty() {
  const existingItems = await db.select().from(warsawApartmentItems);
  if (existingItems.length > 0) {
    return;
  }

  console.log("Seeding Warsaw apartment inventory items...");
  await db.insert(warsawApartmentItems).values([
    // Kitchen
    {
      itemName: "BOSCH Built-in Dishwasher Serie 4 SilencePlus",
      room: "Kitchen",
      category: "Appliances",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 2200,
      isEssential: true,
      notes: "SN: SMV4HTX31E, full working order, manual in cabinet",
    },
    {
      itemName: "Samsung NoFrost Combi Refrigerator 203cm",
      room: "Kitchen",
      category: "Appliances",
      quantity: 1,
      condition: "brand_new",
      estimatedValuePln: 3400,
      isEssential: true,
      notes: "Model RB38T600ESA, warranty active until 2028",
    },
    {
      itemName: "Electrolux Induction Hob 4-Zone with Bridge Function",
      room: "Kitchen",
      category: "Appliances",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 1600,
      isEssential: true,
      notes: "Glass ceramic surface without cracks",
    },
    {
      itemName: "Custom Fitted Kitchen Cabinets & Quartz Countertop",
      room: "Kitchen",
      category: "Fixtures",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 14000,
      isEssential: true,
      notes: "Blum soft-close hinges, LED under-cabinet task lighting",
    },
    {
      itemName: "WMF Cutlery & Cookware Starter Set 30pc",
      room: "Kitchen",
      category: "Kitchenware",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 850,
      isEssential: false,
      notes: "Cromargan stainless steel 18/10",
    },

    // Living Room
    {
      itemName: "Solid Oak Extendable Dining Table (140-200cm) + 4 Chairs",
      room: "Living Room",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 3200,
      isEssential: true,
      notes: "Oiled natural oak finish, felt pads under chair legs",
    },
    {
      itemName: "Comfort 3-Seater Grey Sofa with Storage & Sleeping Bed",
      room: "Living Room",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 2800,
      isEssential: true,
      notes: "Hydrophobic easy-clean fabric, clean condition",
    },
    {
      itemName: "LG 55-inch 4K OLED Smart TV (C3 Series)",
      room: "Living Room",
      category: "Electronics",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 4500,
      isEssential: false,
      notes: "Mounted on Vogel's swivel bracket, Magic Remote included",
    },
    {
      itemName: "IKEA Bestå Media Console & Floating Bookcases",
      room: "Living Room",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 1100,
      isEssential: false,
      notes: "White matte finish with push-to-open doors",
    },

    // Bedroom
    {
      itemName: "Upholstered King Bed 180x200cm + Hilding Pocket Mattress",
      room: "Bedroom",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 3900,
      isEssential: true,
      notes: "Includes waterproof breathable mattress protector",
    },
    {
      itemName: "Pax Sliding Wardrobe 200x236cm with Glass Doors & Drawers",
      room: "Bedroom",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 3200,
      isEssential: true,
      notes: "Internal lighting and soft-closing rails",
    },
    {
      itemName: "Bedside Tables with Touch LED Reading Lamps",
      room: "Bedroom",
      category: "Furniture",
      quantity: 2,
      condition: "good",
      estimatedValuePln: 600,
      isEssential: false,
      notes: "Integrated USB charging ports",
    },

    // Bathroom
    {
      itemName: "Electrolux PerfectCare 700 Washer-Dryer 8/5kg",
      room: "Bathroom",
      category: "Appliances",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 2600,
      isEssential: true,
      notes: "DualCare steam cycle, inlet filter cleaned",
    },
    {
      itemName: "Grohe Rainshower SmartControl Thermostatic Shower System",
      room: "Bathroom",
      category: "Fixtures",
      quantity: 1,
      condition: "brand_new",
      estimatedValuePln: 1800,
      isEssential: true,
      notes: "Newly installed chrome fixture, descaled",
    },
    {
      itemName: "Illuminated Anti-Fog LED Bathroom Mirror Cabinet",
      room: "Bathroom",
      category: "Fixtures",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 950,
      isEssential: true,
      notes: "Internal 230V razor socket & demister pad",
    },

    // Hallway
    {
      itemName: "Custom Built-in Coat & Shoe Wardrobe with Full-Length Mirror",
      room: "Hallway",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 2400,
      isEssential: true,
      notes: "Capacious shoe organizer (16 pairs) + top storage cubby",
    },
    {
      itemName: "Gerda Anti-Burglary Entrance Door & Class C Security Locks",
      room: "Hallway",
      category: "Fixtures",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 3500,
      isEssential: true,
      notes: "3 full sets of system keys + security ownership card",
    },

    // Balcony
    {
      itemName: "Teak Balcony Bistro Table & 2 Folding Armchairs",
      room: "Balcony",
      category: "Furniture",
      quantity: 1,
      condition: "fair",
      estimatedValuePln: 450,
      isEssential: false,
      notes: "Freshly oiled teak, waterproof winter cover included",
    },
  ]);
}

export async function seedTransitDataIfEmpty() {
  const existingLogs = await db.select().from(transitLogs);
  if (existingLogs.length === 0) {
    console.log("Seeding canonical Route A stint logs...");
    const stints = getDefaultStints();
    await db.insert(transitLogs).values(
      stints.map((s) => ({
        legNumber: s.legNumber,
        driver: s.driver,
        departureTime: s.departureTime,
        arrivalTime: s.arrivalTime || null,
        startLocation: s.startLocation,
        endLocation: s.endLocation,
        startKm: s.startKm,
        endKm: s.endKm,
        restStopDurationMinutes: s.restStopDurationMinutes || 0,
        notes: s.notes || null,
      }))
    );
  }

  const existingReceipts = await db.select().from(transitReceipts);
  if (existingReceipts.length === 0) {
    console.log("Seeding canonical Route A fuel and toll receipts...");
    const fuels = getDefaultFuelEntries();
    const tolls = getDefaultTollWaypoints();

    await db.insert(transitReceipts).values([
      ...fuels.map((f) => ({
        category: "fuel",
        timestamp: f.timestamp,
        locationOrHighway: f.location,
        country: f.country,
        amountEur: f.totalCostEur,
        currencyOriginal: "EUR",
        amountOriginal: f.totalCostEur,
        liters: f.liters,
        pricePerLiterEur: f.pricePerLiterEur,
        odometerKm: f.odometerKm || 0,
        receiptRef: f.receiptRef || null,
        isElectronicBadge: false,
        payer: f.payer || "Both",
        notes: `Fuel Fill-up: ${f.liters}L @ €${f.pricePerLiterEur}/L`,
      })),
      ...tolls.map((t) => ({
        category: "toll",
        timestamp: t.timestamp,
        locationOrHighway: t.highwayName,
        country: t.country,
        amountEur: t.amountEur,
        currencyOriginal: t.currencyOriginal || "EUR",
        amountOriginal: t.amountOriginal || t.amountEur,
        liters: null,
        pricePerLiterEur: null,
        odometerKm: null,
        receiptRef: t.receiptRef || null,
        isElectronicBadge: t.isElectronicBadge || false,
        payer: t.payer || "Both",
        notes: t.isElectronicBadge ? "Télépéage Liber-t / Fulli transponder" : "Manual toll barrier",
      })),
    ]);
  }
}

export async function seedRelocationProfileIfEmpty() {
  const existingProfiles = await db.select().from(relocationProfile);
  if (existingProfiles.length > 0) {
    return;
  }

  console.log("Seeding canonical relocation profile...");
  await db.insert(relocationProfile).values({
    moveDate: "2026-11-15",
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
  });
}

if (require.main === module || process.argv[1]?.includes("seed.ts")) {
  seedDatabase()
    .then(() => {
      console.log("Seed script completed.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed script failed:", err);
      process.exit(1);
    });
}
