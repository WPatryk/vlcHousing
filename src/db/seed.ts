import { initializeDatabase, createAllTables, client, db } from "./index";
import {
  petTransitSteps,
  relocationExpenses,
  relocationProfile,
} from "./schema";

export async function seedDatabase() {
  console.log("Ensuring database schema tables exist...");
  await initializeDatabase();

  console.log("Checking if data already exists...");
  await seedRelocationProfileIfEmpty();

  const existingPetSteps = await db.select().from(petTransitSteps);
  if (existingPetSteps.length > 0) {
    console.log(`Database already seeded with ${existingPetSteps.length} pet steps. Skipping full overwrite.`);
    return;
  }

  console.log("Seeding canonical relocation domain data...");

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


  console.log("Database seeded successfully with all canonical relocation data!");
}

export async function seedRelocationProfileIfEmpty() {
  const existingProfiles = await db.select().from(relocationProfile);
  if (existingProfiles.length > 0) {
    return;
  }

  console.log("Seeding canonical relocation profile...");
  await db.insert(relocationProfile).values({
    moveDate: "2026-11-06",
    originCity: "Warsaw",
    originCountry: "Poland",
    destinationCity: "Valencia",
    destinationCountry: "Spain",
    petsCount: 2,
    petsType: "cats",
    petNames: "Mimi & Gucio",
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
