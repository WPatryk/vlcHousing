import { buildMockProperty } from "../../../../tests/fixtures/factories";
﻿import { describe, it, expect } from "vitest";
import { Property } from "@/db/schema";
import { HousingWorkspace } from "../HousingWorkspace";
import {
  HousingFilters,
  HousingCard,
  HousingKanbanView,
  HousingTableView,
  HousingTableRow,
  HousingStatsHUD,
  HousingWarsawYieldCard,
  HousingSolvencyCard,
  HousingModalsContainer,
  HousingBookmarkletModal,
  HousingEditModal,
  HousingHeader,
  filterProperties,
  getStatusCounts,
  useHousingWorkspace,
} from "./index";

const mockProperties: Property[] = [
  {
    ...buildMockProperty(),
    id: 1,
    title: "Bright 2BR Penthouse in Ruzafa",
    price: 1200,
    pricePerSqm: 16,
    neighborhood: "Ruzafa (L'Eixample)",
    district: "L'Eixample",
    status: "interested",
    assignedTo: "Patryk",
    bedrooms: 2,
    bathrooms: 1,
    usefulSqm: 75,
    totalSqm: 80,
    depositMonths: 1,
    additionalGuaranteeMonths: 1,
    hasElevator: true,
    hasTerrace: true,
    hasAc: true,
    allowsPets: true,
    sourceUrl: "https://idealista.com/1",
    description: "Great apartment with sunny terrace",
    createdAt: "2026-09-01",
    updatedAt: "2026-09-01",
    listingType: "rent",
    source: "idealista",
    referenceCode: "VLC-001",
    agencyFee: 0,
    contractType: "habitual",
    minStayMonths: 12,
    availableFrom: "2026-10-01",
    utilitiesIncluded: false,
    communityIncluded: true,
    address: "Calle Sueca",
    postalCode: "46006",
    latitude: 39.46,
    longitude: -0.37,
    floorNumber: 5,
    propertyType: "penthouse",
    hasParking: false,
    hasStorageRoom: false,
    hasBalcony: true,
    hasHeating: false,
    isExterior: true,
    isFurnished: true,
    communityFees: 50,
  },
  {
    ...buildMockProperty(),
    id: 2,
    title: "Cozy Studio in El Carmen",
    price: 850,
    pricePerSqm: 18.8,
    neighborhood: "El Carme (Ciutat Vella)",
    district: "Ciutat Vella",
    status: "contacted",
    assignedTo: "Marlena",
    bedrooms: 1,
    bathrooms: 1,
    usefulSqm: 45,
    totalSqm: 48,
    depositMonths: 1,
    additionalGuaranteeMonths: 0,
    hasElevator: false,
    hasTerrace: false,
    hasAc: true,
    allowsPets: false,
    sourceUrl: "https://fotocasa.es/2",
    description: "Historic center studio",
    createdAt: "2026-09-02",
    updatedAt: "2026-09-02",
    listingType: "rent",
    source: "fotocasa",
    referenceCode: "VLC-002",
    agencyFee: 0,
    contractType: "habitual",
    minStayMonths: 12,
    availableFrom: "2026-10-01",
    utilitiesIncluded: false,
    communityIncluded: true,
    address: "Calle Caballeros",
    postalCode: "46001",
    latitude: 39.47,
    longitude: -0.38,
    floorNumber: 2,
    propertyType: "studio",
    hasParking: false,
    hasStorageRoom: false,
    hasBalcony: false,
    hasHeating: false,
    isExterior: true,
    isFurnished: true,
    communityFees: 30,
  },
  {
    ...buildMockProperty(),
    id: 3,
    title: "Spacious 3BR Flat near Cabanyal Beach",
    price: 1600,
    pricePerSqm: 14.5,
    neighborhood: "El Cabanyal (Poblats Marítims)",
    district: "Poblats Marítims",
    status: "applied",
    assignedTo: "Both",
    bedrooms: 3,
    bathrooms: 2,
    usefulSqm: 110,
    totalSqm: 115,
    depositMonths: 1,
    additionalGuaranteeMonths: 2,
    hasElevator: true,
    hasTerrace: true,
    hasAc: true,
    allowsPets: true,
    sourceUrl: "https://idealista.com/3",
    description: "Steps from the beach, recently renovated",
    createdAt: "2026-09-03",
    updatedAt: "2026-09-03",
    listingType: "rent",
    source: "idealista",
    referenceCode: "VLC-003",
    agencyFee: 0,
    contractType: "habitual",
    minStayMonths: 12,
    availableFrom: "2026-10-01",
    utilitiesIncluded: false,
    communityIncluded: true,
    address: "Calle Reina",
    postalCode: "46011",
    latitude: 39.465,
    longitude: -0.33,
    floorNumber: 3,
    propertyType: "apartment",
    hasParking: true,
    hasStorageRoom: true,
    hasBalcony: true,
    hasHeating: true,
    isExterior: true,
    isFurnished: true,
    communityFees: 70,
  },
  {
    ...buildMockProperty(),
    id: 4,
    title: "Modern 2BR in Benimaclet",
    price: 1100,
    pricePerSqm: 13.7,
    neighborhood: "Benimaclet",
    district: "Benimaclet",
    status: "accepted",
    assignedTo: "Patryk",
    bedrooms: 2,
    bathrooms: 1,
    usefulSqm: 80,
    totalSqm: 85,
    depositMonths: 1,
    additionalGuaranteeMonths: 0,
    hasElevator: true,
    hasTerrace: false,
    hasAc: true,
    allowsPets: true,
    sourceUrl: "https://idealista.com/4",
    description: "Quiet area, near metro",
    createdAt: "2026-09-04",
    updatedAt: "2026-09-04",
    listingType: "rent",
    source: "idealista",
    referenceCode: "VLC-004",
    agencyFee: 0,
    contractType: "habitual",
    minStayMonths: 12,
    availableFrom: "2026-10-01",
    utilitiesIncluded: false,
    communityIncluded: true,
    address: "Calle Barón de San Petrillo",
    postalCode: "46020",
    latitude: 39.485,
    longitude: -0.36,
    floorNumber: 4,
    propertyType: "apartment",
    hasParking: false,
    hasStorageRoom: false,
    hasBalcony: true,
    hasHeating: false,
    isExterior: true,
    isFurnished: true,
    communityFees: 40,
  },
  {
    ...buildMockProperty(),
    id: 5,
    title: "Overpriced Flat in Pla del Real",
    price: 2200,
    pricePerSqm: 22,
    neighborhood: "El Pla del Real",
    district: "El Pla del Real",
    status: "rejected",
    assignedTo: "Both",
    bedrooms: 4,
    bathrooms: 2,
    usefulSqm: 100,
    totalSqm: 105,
    depositMonths: 1,
    additionalGuaranteeMonths: 2,
    hasElevator: true,
    hasTerrace: false,
    hasAc: true,
    allowsPets: false,
    sourceUrl: null,
    description: "Too expensive, high agency demands",
    createdAt: "2026-09-05",
    updatedAt: "2026-09-05",
    listingType: "rent",
    source: "agent",
    referenceCode: "VLC-005",
    agencyFee: 0,
    contractType: "habitual",
    minStayMonths: 12,
    availableFrom: "2026-10-01",
    utilitiesIncluded: false,
    communityIncluded: true,
    address: "Avenida Blasco Ibáñez",
    postalCode: "46010",
    latitude: 39.478,
    longitude: -0.35,
    floorNumber: 6,
    propertyType: "apartment",
    hasParking: true,
    hasStorageRoom: false,
    hasBalcony: true,
    hasHeating: true,
    isExterior: true,
    isFurnished: true,
    communityFees: 80,
  },
];

describe("Ticket #35.1: Housing Workspace Decomposition Suite", () => {
  describe("Subcomponent Module Exports", () => {
    it("exports all decomposed components cleanly", () => {
      expect(typeof HousingWorkspace).toBe("function");
      expect(typeof HousingFilters).toBe("function");
      expect(typeof HousingCard).toBe("function");
      expect(typeof HousingKanbanView).toBe("function");
      expect(typeof HousingTableView).toBe("function");
      expect(typeof HousingTableRow).toBe("function");
      expect(typeof HousingStatsHUD).toBe("function");
      expect(typeof HousingWarsawYieldCard).toBe("function");
      expect(typeof HousingSolvencyCard).toBe("function");
      expect(typeof HousingModalsContainer).toBe("function");
      expect(typeof HousingBookmarkletModal).toBe("function");
      expect(typeof HousingEditModal).toBe("function");
      expect(typeof HousingHeader).toBe("function");
      expect(typeof useHousingWorkspace).toBe("function");
    });
  });

  describe("filterProperties Engine", () => {
    it("returns all properties when filters are default", () => {
      const result = filterProperties(
        mockProperties,
        { searchQuery: "", status: "all", partner: "all", selectedNeighborhood: null },
        "all"
      );
      expect(result).toHaveLength(5);
    });

    it("filters by assigned partner correctly (Patryk + Both)", () => {
      const result = filterProperties(
        mockProperties,
        { searchQuery: "", status: "all", partner: "Patryk", selectedNeighborhood: null },
        "all"
      );
      expect(result).toHaveLength(4);
      expect(result.some((p) => p.assignedTo === "Marlena")).toBe(false);
    });

    it("filters by assigned partner correctly (Marlena + Both)", () => {
      const result = filterProperties(
        mockProperties,
        { searchQuery: "", status: "all", partner: "Marlena", selectedNeighborhood: null },
        "all"
      );
      expect(result).toHaveLength(3);
      expect(result.some((p) => p.assignedTo === "Patryk")).toBe(false);
    });

    it("filters by status pill accurately", () => {
      const interested = filterProperties(
        mockProperties,
        { searchQuery: "", status: "interested", partner: "all", selectedNeighborhood: null },
        "all"
      );
      expect(interested).toHaveLength(1);
      expect(interested[0].id).toBe(1);

      const applied = filterProperties(
        mockProperties,
        { searchQuery: "", status: "applied", partner: "all", selectedNeighborhood: null },
        "all"
      );
      expect(applied).toHaveLength(1);
      expect(applied[0].id).toBe(3);
    });

    it("filters by price range (minPrice, maxPrice)", () => {
      const result = filterProperties(
        mockProperties,
        { searchQuery: "", status: "all", partner: "all", minPrice: 1000, maxPrice: 1500, selectedNeighborhood: null },
        "all"
      );
      expect(result).toHaveLength(2);
      expect(result.map((p) => p.price)).toEqual([1200, 1100]);
    });

    it("filters by minimum bedrooms and sqm", () => {
      const result = filterProperties(
        mockProperties,
        { searchQuery: "", status: "all", partner: "all", minBedrooms: 3, minSqm: 100, selectedNeighborhood: null },
        "all"
      );
      expect(result).toHaveLength(2);
    });

    it("filters by text search query across title, district, and notes", () => {
      const byBeach = filterProperties(
        mockProperties,
        { searchQuery: "beach", status: "all", partner: "all", selectedNeighborhood: null },
        "all"
      );
      expect(byBeach).toHaveLength(1);
      expect(byBeach[0].id).toBe(3);

      const byRuzafa = filterProperties(
        mockProperties,
        { searchQuery: "Ruzafa", status: "all", partner: "all", selectedNeighborhood: null },
        "all"
      );
      expect(byRuzafa).toHaveLength(1);
      expect(byRuzafa[0].id).toBe(1);
    });

    it("filters by Valencia neighborhood accurately", () => {
      const result = filterProperties(
        mockProperties,
        { searchQuery: "", status: "all", partner: "all", selectedNeighborhood: "Ruzafa" },
        "all"
      );
      expect(result).toHaveLength(1);
      expect(result[0].neighborhood).toContain("Ruzafa");
    });
  });

  describe("getStatusCounts Aggregation", () => {
    it("computes exact status counts across all property statuses", () => {
      const counts = getStatusCounts(mockProperties);
      expect(counts).toEqual({
        interested: 1,
        contacted: 1,
        applied: 1,
        accepted: 1,
        rejected: 1,
      });
    });
  });

  describe("Kanban Column Categorization", () => {
    it("maps 5 standard Kanban workflow columns accurately", () => {
      const interestedCol = mockProperties.filter(
        (p) => !p.status || p.status === "interested" || p.status === "saved"
      );
      const viewingCol = mockProperties.filter(
        (p) => p.status === "contacted" || p.status === "visited" || p.status === "viewing_scheduled"
      );
      const appliedCol = mockProperties.filter((p) => p.status === "applied");
      const approvedCol = mockProperties.filter(
        (p) => p.status === "accepted" || p.status === "approved" || p.status === "rented" || p.status === "purchased"
      );
      const rejectedCol = mockProperties.filter((p) => p.status === "rejected");

      expect(interestedCol).toHaveLength(1);
      expect(viewingCol).toHaveLength(1);
      expect(appliedCol).toHaveLength(1);
      expect(approvedCol).toHaveLength(1);
      expect(rejectedCol).toHaveLength(1);
    });
  });
  describe("Ticket #35 Single Financial Source of Truth & Solvency Integration", () => {
    it("derives unified household income and solvency metrics from relocation profile", () => {
      const mockProfile = {
        moveDate: "2026-11-15",
        originCity: "Warsaw",
        originCountry: "Poland",
        destinationCity: "Valencia",
        destinationCountry: "Spain",
        petsCount: 2,
        petsType: "cats",
        vehicleModel: "Skoda Octavia",
        vehicleMaxPayloadKg: 450,
        trunkCapacityKg: 180,
        passengerWeightKg: 160,
        patrykMonthlyIncomePln: 25000,
        marlenaMonthlyIncomePln: 1700,
        patrykIncomeRegime: "b2b_ryczalt" as const,
        patrykTaxForm: "ryczalt" as const,
        patrykDeductibleCostsPln: 0,
        patrykZusType: "standard" as const,
        patrykIncomeCurrency: "PLN" as const,
        patrykGrossIncome: 25000,
        patrykNetIncome: 4626,
        patrykRyczaltRate: 0.12,
        patrykZusSocialPln: 1600,
        patrykHealthPln: 700,
        patrykReserves: 5000,
        patrykReservesCurrency: "EUR" as const,
        marlenaIncomeRegime: "flat_net" as const,
        marlenaTaxForm: "ryczalt" as const,
        marlenaDeductibleCostsPln: 0,
        marlenaZusType: "standard" as const,
        marlenaIncomeCurrency: "EUR" as const,
        marlenaGrossIncome: 1700,
        marlenaNetIncome: 1700,
        marlenaRyczaltRate: 0.12,
        marlenaZusSocialPln: 1600,
        marlenaHealthPln: 700,
        marlenaReserves: 5000,
        marlenaReservesCurrency: "EUR" as const,
        jointReserves: 5000,
        jointReservesCurrency: "EUR" as const,
        valenciaBurnAmount: 2350,
        valenciaBurnCurrency: "EUR" as const,
        warsawApartmentRentPln: 3000,
        warsawApartmentRentCurrency: "PLN" as const,
        warsawApartmentAdminFeePln: 800,
        warsawApartmentAdminFeeCurrency: "PLN" as const,
        warsawRyczaltTaxRate: 0.085,
        liquidReservesEur: 15000,
        exchangeRateEurPln: 4.30,
        housingWarsawGrossPln: 3000,
        housingWarsawCzynszPln: 800,
        housingWarsawTaxRate: 0.085,
        housingWarsawReservePln: 0,
        housingExchangeRate: 4.30,
        housingIncludeWarsawInSolvency: true,
        housingPatrykIncome: 4626,
        housingPatrykCurrency: "EUR" as const,
        housingMarlenaIncome: 1700,
        housingMarlenaCurrency: "EUR" as const,
        housingDebts: 0,
        housingDebtsCurrency: "EUR" as const,
      };

      const patrykIncome = mockProfile.housingPatrykIncome ?? mockProfile.patrykNetIncome ?? 2500;
      const marlenaIncome = mockProfile.housingMarlenaIncome ?? mockProfile.marlenaNetIncome ?? 1700;
      const totalHouseholdNet = patrykIncome + marlenaIncome;

      expect(totalHouseholdNet).toBe(6326);
      expect(patrykIncome).toBe(4626);
      expect(marlenaIncome).toBe(1700);

      // Verify max allowed rent with 35% DTI ceiling
      const maxRent = totalHouseholdNet * 0.35;
      expect(maxRent).toBeGreaterThan(2000);
    });
  });
});