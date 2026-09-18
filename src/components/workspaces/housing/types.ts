import { Property } from "@/db/schema";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";

export type CurrencyMode = "dual" | "eur" | "pln";

export type ViewMode = "grid" | "kanban" | "table";

export type HousingSortColumn =
  | "title"
  | "price"
  | "neighborhood"
  | "usefulSqm"
  | "deposit"
  | "status"
  | "assignedTo";

export type HousingSortDirection = "asc" | "desc";

export interface HousingFiltersState {
  searchQuery: string;
  status: string;
  partner: string;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  minSqm?: number;
  selectedNeighborhood?: string | null;
}

export interface HousingWorkspaceProps {
  properties: Property[];
  selectedPartner: string;
  profile?: RelocationProfileData;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}