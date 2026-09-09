import { Property } from "@/db/schema";
import { HousingFiltersState } from "./types";
import { VALENCIA_NEIGHBORHOODS, isPropertyInNeighborhood } from "@/lib/maps/route_map_data";

export function filterProperties(
  properties: Property[],
  filters: HousingFiltersState,
  selectedPartner: string
): Property[] {
  return properties.filter((p) => {
    const activePartner = selectedPartner !== "all" ? selectedPartner : filters.partner;
    if (activePartner !== "all") {
      const assigned = (p.assignedTo || "Both").toLowerCase();
      const target = activePartner.toLowerCase();
      if (assigned !== target && assigned !== "both") return false;
    }
    if (filters.status !== "all" && (p.status || "interested") !== filters.status) return false;
    if (filters.minPrice !== undefined && (p.price || 0) < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && (p.price || 0) > filters.maxPrice) return false;
    if (filters.minBedrooms !== undefined && (p.bedrooms || 0) < filters.minBedrooms) return false;
    if (filters.minSqm !== undefined && (p.usefulSqm || p.totalSqm || 0) < filters.minSqm) return false;
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      const matches =
        (p.title || "").toLowerCase().includes(q) ||
        (p.neighborhood || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q);
      if (!matches) return false;
    }
    if (filters.selectedNeighborhood) {
      const target = VALENCIA_NEIGHBORHOODS.find(
        (n) =>
          n.name.toLowerCase() === filters.selectedNeighborhood?.toLowerCase() ||
          (n.shortName && n.shortName.toLowerCase() === filters.selectedNeighborhood?.toLowerCase()) ||
          n.id === filters.selectedNeighborhood?.toLowerCase()
      );
      if (target && !isPropertyInNeighborhood(p.neighborhood, target)) return false;
      if (!target && !(p.neighborhood || "").toLowerCase().includes(filters.selectedNeighborhood.toLowerCase())) return false;
    }
    return true;
  });
}

export function getStatusCounts(properties: Property[]): Record<string, number> {
  return properties.reduce<Record<string, number>>((acc, p) => {
    const s = p.status || "interested";
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
}
