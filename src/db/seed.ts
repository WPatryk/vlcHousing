import { initializeDatabase, createAllTables, client, db } from "./index";
import {
  relocationExpenses,
  relocationProfile,
} from "./schema";

export async function seedDatabase() {
  console.log("Ensuring database schema tables exist...");
  await initializeDatabase();

  console.log("Checking if data already exists...");
  await seedRelocationProfileIfEmpty();

  if ((await db.select().from(relocationExpenses).limit(1)).length > 0) {
    console.log("Database already seeded. Skipping full overwrite.");
    return;
  }

  console.log("Seeding canonical relocation domain data...");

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
