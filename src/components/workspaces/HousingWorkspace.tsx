"use client";

import React from "react";
import { TripWriteFeedback } from "@/components/transit/TripWriteFeedback";
import { ValenciaNeighborhoodMap } from "@/components/maps/ValenciaNeighborhoodMap";
import { HousingWorkspaceProps } from "./housing/types";
import { useHousingWorkspace } from "./housing/useHousingWorkspace";
import { HousingHeader } from "./housing/HousingHeader";
import { HousingStatsHUD } from "./housing/HousingStatsHUD";
import { HousingFilters } from "./housing/HousingFilters";
import { HousingKanbanView } from "./housing/HousingKanbanView";
import { HousingTableView } from "./housing/HousingTableView";
import { HousingCard } from "./housing/HousingCard";
import { HousingModalsContainer } from "./housing/HousingModalsContainer";

export function HousingWorkspace(props: HousingWorkspaceProps) {
  const ws = useHousingWorkspace(props);

  return (
    <div className="space-y-6">
      {/* Header Bar + Fast Ingestion */}
      <HousingHeader
        currencyMode={ws.currencyMode}
        onCurrencyModeChange={ws.setCurrencyMode}
        fastUrlInput={ws.fastUrlInput}
        onFastUrlInputChange={ws.setFastUrlInput}
        onFastIngest={ws.handleFastIngest}
        onOpenAddModal={() => { ws.setFastUrlInput(""); ws.setIsAddModalOpen(true); }}
        onOpenBookmarkletModal={() => ws.setIsBookmarkletModalOpen(true)}
        onOpenSolvencyModal={() => { ws.setSolvencyProperty(null); ws.setIsSolvencyModalOpen(true); }}
        onOpenLauModal={() => { ws.setLauAuditProperty(null); ws.setIsLauModalOpen(true); }}
      />

      {/* Interactive Valencia Map */}
      <ValenciaNeighborhoodMap
        properties={props.properties}
        selectedNeighborhoodId={ws.selectedNeighborhoodId}
        onSelectNeighborhood={(name) => ws.setFilters((prev) => ({ ...prev, selectedNeighborhood: name }))}
      />

      {/* Statistical Overview & Solvency Simulator HUD */}
      <TripWriteFeedback message={ws.simulatorSaveProblem} />
      <HousingStatsHUD {...ws.statsProps} />

      {/* Filter Bar & View Switcher */}
      <HousingFilters
        filters={ws.filters}
        onFilterChange={ws.handleFilterChange}
        onResetFilters={ws.handleResetFilters}
        viewMode={ws.viewMode}
        onViewModeChange={ws.setViewMode}
        totalCount={props.properties.length}
        filteredCount={ws.filteredProperties.length}
        statusCounts={ws.statusCounts}
      />

      {/* Main Views (Kanban / Grid / Table) */}
      {ws.viewMode === "kanban" ? (
        <HousingKanbanView {...ws.viewProps} properties={ws.filteredProperties} />
      ) : ws.viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ws.filteredProperties.map((prop) => (
            <HousingCard key={prop.id} {...ws.viewProps} property={prop} />
          ))}
        </div>
      ) : (
        <HousingTableView
          {...ws.viewProps}
          properties={ws.filteredProperties}
          selectedPropertyIds={ws.selectedPropertyIds}
          onToggleSelect={ws.handleToggleSelect}
          onToggleSelectAll={ws.handleToggleSelectAll}
          onDeleteBulk={ws.handleDeleteBulk}
          onClearSelection={ws.handleClearSelection}
          selectedNeighborhoodFilter={ws.filters.selectedNeighborhood}
          onClearNeighborhoodFilter={ws.handleClearNeighborhoodFilter}
        />
      )}

      {/* Modals Container */}
      <HousingModalsContainer {...ws.modalsProps} />
    </div>
  );
}
