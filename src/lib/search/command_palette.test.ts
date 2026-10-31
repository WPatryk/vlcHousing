import { describe, it, expect } from "vitest";
import {
  buildSearchIndex,
  searchIndex,
  normalizeSearchText,
  groupSearchResults,
  SearchItem,
} from "./command_palette_index";
import { Property, CargoBox, Milestone, WarsawApartmentItem, PetTransitStep, RelocationExpense } from "@/db/schema";

const mockProperties: Property[] = [
  {
    id: 1,
    title: "Spacious 3-bed Attic in Ruzafa with Terrace",
    neighborhood: "Ruzafa",
    district: "Eixample",
    price: 1450,
    status: "interested",
    assignedTo: "Both",
    listingType: "rent",
    address: "Carrer de Cadis 22",
    propertyType: "penthouse",
    hasTerrace: true,
    totalSqm: 95,
  } as Property,
  {
    id: 2,
    title: "Renovated Flat in El Botànic near Turia Park",
    neighborhood: "El Botànic",
    district: "Extramurs",
    price: 1200,
    status: "visited",
    assignedTo: "Patryk",
    listingType: "rent",
    address: "Carrer de Quart 88",
    propertyType: "apartment",
    hasBalcony: true,
    totalSqm: 80,
  } as Property,
];

const mockCargoBoxes: CargoBox[] = [
  {
    id: 101,
    boxNumber: "Box #04",
    title: "Kitchen Electronics & Blender",
    channel: "Car Trunk",
    trackingCode: "TRK-WAW-04",
    carrierName: "Car Trunk",
    destinationRoom: "Kitchen",
    assignedTo: "Marlena",
    status: "packed",
    priority: "high",
  } as CargoBox,
  {
    id: 102,
    boxNumber: "Box #12",
    title: "Home Office Monitors & CalDigit Hub",
    channel: "Courier Freight",
    trackingCode: "DPD-998877",
    carrierName: "DPD",
    destinationRoom: "Office",
    assignedTo: "Patryk",
    status: "planning",
    priority: "high",
  } as CargoBox,
];

const mockMilestones: Milestone[] = [
  {
    id: 201,
    title: "Sign Valencia Rental Agreement (LAU 5-yr)",
    description: "Review LAU clauses, 1m fianza cap and zero agency fee",
    phase: "Phase 2: Cargo & Rentals",
    phaseId: 2,
    track: "housing",
    targetDate: "2026-10-28",
    priority: "high",
    status: "in_progress",
    assignedTo: "Both",
  } as Milestone,
  {
    id: 202,
    title: "Submit Empadronamiento at Valencia Ayuntamiento",
    description: "Bring rental lease and passports for municipal census",
    phase: "Phase 4: Valencia Landing",
    phaseId: 4,
    track: "admin_legal",
    targetDate: "2026-11-20",
    priority: "high",
    status: "pending",
    assignedTo: "Patryk",
  } as Milestone,
];

const mockWarsawItems: WarsawApartmentItem[] = [
  {
    id: 301,
    itemName: "IKEA Stockholm Leather Sofa",
    room: "Living Room",
    category: "Furniture",
    condition: "good",
    isEssential: true,
  } as WarsawApartmentItem,
  {
    id: 302,
    itemName: "Dębowe Łóżko Sypialniane 180x200",
    room: "Bedroom",
    category: "Furniture",
    condition: "brand_new",
    isEssential: true,
  } as WarsawApartmentItem,
];

const mockPetSteps: PetTransitStep[] = [
  {
    id: 401,
    stepCode: "RABIES_VACC",
    title: "Rabies Booster & 21-day EU Travel Clearance",
    description: "Update pet passport with 15-digit microchip validation",
    complianceRule: "Regulation EU 576/2013",
    status: "completed",
    assignedTo: "Marlena",
  } as PetTransitStep,
];

const mockExpenses: RelocationExpense[] = [
  {
    id: 501,
    name: "Transit Fuel & French Tolls",
    amountEur: 420,
    category: "fuel_tolls",
    payer: "Patryk",
    paymentStatus: "estimated",
  } as RelocationExpense,
];

describe("command_palette_index", () => {
  describe("normalizeSearchText", () => {
    it("converts text to lowercase and trims whitespace", () => {
      expect(normalizeSearchText("  Valencia HOUSING  ")).toBe("valencia housing");
    });

    it("strips Polish and Spanish diacritics correctly", () => {
      expect(normalizeSearchText("Zażółć gęślą jaźń")).toBe("zazolc gesla jazn");
      expect(normalizeSearchText("Empadronamiento Padrón Español")).toBe("empadronamiento padron espanol");
      expect(normalizeSearchText("Botànic & Ruzafa")).toBe("botanic & ruzafa");
      expect(normalizeSearchText("Plaça de l'Ajuntament")).toBe("placa de l'ajuntament");
      expect(normalizeSearchText("Dębowe Łóżko")).toBe("debowe lozko");
    });

    it("handles empty or falsy inputs gracefully", () => {
      expect(normalizeSearchText("")).toBe("");
      expect(normalizeSearchText(null as unknown as string)).toBe("");
      expect(normalizeSearchText(undefined as unknown as string)).toBe("");
    });
  });

  describe("buildSearchIndex", () => {
    it("builds a unified index containing all data domains", () => {
      const index = buildSearchIndex({
        properties: mockProperties,
        cargoBoxes: mockCargoBoxes,
        milestones: mockMilestones,
        warsawItems: mockWarsawItems,
        petSteps: mockPetSteps,
        expenses: mockExpenses,
      });

      expect(index.length).toBeGreaterThan(25);

      const categories = new Set(index.map((i) => i.category));
      expect(categories.has("workspaces")).toBe(true);
      expect(categories.has("properties")).toBe(true);
      expect(categories.has("cargo")).toBe(true);
      expect(categories.has("timeline")).toBe(true);
      expect(categories.has("dossiers")).toBe(true);
      expect(categories.has("actions")).toBe(true);
      expect(categories.has("handover")).toBe(true);
      expect(categories.has("pet")).toBe(true);
    });

    it("includes all 9 workspace navigation tabs with shortcuts", () => {
      const index = buildSearchIndex({});
      const workspaces = index.filter((i) => i.category === "workspaces");
      expect(workspaces.length).toBe(9);
      expect(workspaces.some((w) => w.titleEn.includes("Find a home"))).toBe(true);
      expect(workspaces.some((w) => w.shortcut === "2")).toBe(true);
      expect(workspaces.some((w) => w.shortcut === "9")).toBe(true);
    });

    it("includes all statutory dossiers with A4 badges", () => {
      const index = buildSearchIndex({});
      const dossiers = index.filter((i) => i.category === "dossiers");
      expect(dossiers.length).toBeGreaterThanOrEqual(10);
      expect(dossiers.some((d) => d.id === "dossier_padron_dossier")).toBe(true);
      expect(dossiers.some((d) => d.id === "dossier_sip_healthcare_dossier")).toBe(true);
      expect(dossiers.some((d) => d.id === "dossier_sepa_mandate")).toBe(true);
    });

    it("includes essential quick actions (languages, partner filters, settings)", () => {
      const index = buildSearchIndex({});
      const actions = index.filter((i) => i.category === "actions");
      expect(actions.some((a) => a.id === "action_lang_pl")).toBe(true);
      expect(actions.some((a) => a.id === "action_lang_en")).toBe(true);
      expect(actions.some((a) => a.id === "action_partner_patryk")).toBe(true);
      expect(actions.some((a) => a.id === "action_partner_marlena")).toBe(true);
      expect(actions.some((a) => a.id === "action_partner_all")).toBe(true);
      expect(actions.some((a) => a.id === "action_open_settings")).toBe(true);
      expect(actions.some((a) => a.id === "action_open_diagnostics")).toBe(true);
      expect(actions.some((a) => a.id === "action_open_master_dossier")).toBe(true);
    });

    it("handles empty object input gracefully", () => {
      const index = buildSearchIndex({});
      expect(index.length).toBeGreaterThan(0);
    });
  });

  describe("searchIndex query matching & ranking", () => {
    const index = buildSearchIndex({
      properties: mockProperties,
      cargoBoxes: mockCargoBoxes,
      milestones: mockMilestones,
      warsawItems: mockWarsawItems,
      petSteps: mockPetSteps,
      expenses: mockExpenses,
    });

    it("matches exact property title and neighborhood", () => {
      const results = searchIndex(index, "Ruzafa");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].item.titleEn).toContain("Ruzafa");
      expect(results[0].item.category).toBe("properties");
    });

    it("handles diacritic-insensitive search (Botanic matches Botànic, Padron matches Padrón)", () => {
      const botanicResults = searchIndex(index, "botanic");
      expect(botanicResults.some((r) => r.item.titleEn.includes("Botànic"))).toBe(true);

      const padronResults = searchIndex(index, "padron");
      expect(padronResults.some((r) => r.item.titleEn.includes("Empadronamiento") || r.item.titlePl.includes("Zameldowanie"))).toBe(true);

      const lozkoResults = searchIndex(index, "lozko");
      expect(lozkoResults.some((r) => r.item.titlePl.includes("Łóżko"))).toBe(true);
    });

    it("matches cargo boxes by box number and tracking code", () => {
      const boxResults = searchIndex(index, "Box #04");
      expect(boxResults.length).toBeGreaterThan(0);
      expect(boxResults[0].item.titleEn).toContain("Box #04");

      const dpdResults = searchIndex(index, "DPD-998877");
      expect(dpdResults.length).toBeGreaterThan(0);
      expect(dpdResults[0].item.titleEn).toContain("Box #12");
    });

    it("matches Polish search keywords", () => {
      const sofaResults = searchIndex(index, "sofa");
      expect(sofaResults.some((r) => r.item.titleEn.includes("Sofa"))).toBe(true);

      const kotyResults = searchIndex(index, "koty");
      expect(kotyResults.some((r) => r.item.category === "pet" || r.item.category === "workspaces")).toBe(true);
    });

    it("filters results by partner correctly", () => {
      const patrykResults = searchIndex(index, "Quart", { partner: "Patryk" });
      expect(patrykResults.length).toBeGreaterThan(0);

      // Marlena should not see Patryk-only items
      const marlenaResults = searchIndex(index, "Quart", { partner: "Marlena" });
      expect(marlenaResults.length).toBe(0);

      // Both partner items are visible to everyone
      const bothResults = searchIndex(index, "Ruzafa", { partner: "Marlena" });
      expect(bothResults.length).toBeGreaterThan(0);
    });

    it("returns default top items on empty query", () => {
      const defaultResults = searchIndex(index, "");
      expect(defaultResults.length).toBeGreaterThan(0);
      expect(defaultResults.some((r) => r.item.category === "workspaces")).toBe(true);
      expect(defaultResults.some((r) => r.item.category === "actions")).toBe(true);
    });

    it("respects category filter option", () => {
      const results = searchIndex(index, "Rent", { category: "dossiers" });
      expect(results.every((r) => r.item.category === "dossiers")).toBe(true);
    });

    it("respects limit option", () => {
      const results = searchIndex(index, "", { limit: 5 });
      expect(results.length).toBeLessThanOrEqual(5);
    });

    it("handles multi-token AND queries", () => {
      const results = searchIndex(index, "Ruzafa Terrace");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].item.titleEn).toContain("Ruzafa");
    });

    it("returns empty array for non-matching queries", () => {
      const results = searchIndex(index, "NonExistentTermXYZ999");
      expect(results).toEqual([]);
    });

    it("sanitizes queries with punctuation and symbols", () => {
      const results = searchIndex(index, "€1450");
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe("groupSearchResults", () => {
    it("groups search results into structured category buckets", () => {
      const index = buildSearchIndex({
        properties: mockProperties,
        cargoBoxes: mockCargoBoxes,
        milestones: mockMilestones,
        warsawItems: mockWarsawItems,
        petSteps: mockPetSteps,
      });

      const results = searchIndex(index, "");
      const grouped = groupSearchResults(results);

      expect(grouped).toBeDefined();
      expect(Array.isArray(grouped.workspaces)).toBe(true);
      expect(Array.isArray(grouped.actions)).toBe(true);
      expect(Array.isArray(grouped.properties)).toBe(true);
      expect(Array.isArray(grouped.cargo)).toBe(true);
      expect(Array.isArray(grouped.timeline)).toBe(true);
      expect(Array.isArray(grouped.handover)).toBe(true);
      expect(Array.isArray(grouped.pet)).toBe(true);
      expect(Array.isArray(grouped.dossiers)).toBe(true);
    });
  });
});

it("keeps rent cents in both search titles without adding decimals to whole rents", () => {
  const items = buildSearchIndex({ properties: [{ ...mockProperties[0], price: 1050.50 }, mockProperties[1]] });
  const rent = items.find(item => item.id === "property_1");
  expect(rent?.titleEn).toContain("€1,050.50/month");
  expect(rent?.titlePl).toContain("€1050,50/mies.");
  expect(items.find(item => item.id === "property_2")?.titleEn).toContain("€1,200/month");
});
