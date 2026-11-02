"use client";

import React from "react";
import { Property } from "@/db/schema";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { PropertyIngestionModal } from "@/components/housing/PropertyIngestionModal";
import { InquiryGeneratorModal } from "@/components/housing/InquiryGeneratorModal";
import { ScheduleViewingModal } from "@/components/housing/ScheduleViewingModal";
import { SolvencyDossierModal } from "@/components/housing/SolvencyDossierModal";
import { LauContractAuditorModal } from "@/components/housing/LauContractAuditorModal";
import { HousingEditModal } from "./HousingEditModal";
import { HousingBookmarkletModal } from "./HousingBookmarkletModal";

export interface HousingModalsContainerProps {
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  fastUrlInput: string;
  onSaveIngestedProperty: (propertyData: any) => Promise<void>;
  isEditModalOpen: boolean;
  editingProperty: Property | null;
  onCloseEditModal: () => void;
  onSaveEditedProperty: (id: number, data: any) => void;
  onDeleteProperty: (id: number) => void;
  isBookmarkletModalOpen: boolean;
  onCloseBookmarkletModal: () => void;
  inquiryProperty: Property | null;
  onCloseInquiryModal: () => void;
  onMarkPropertyContacted: (id: number) => void;
  viewingProperty: Property | null;
  onCloseViewingModal: () => void;
  onScheduleViewing: (formData: any) => Promise<{ success: boolean }>;
  isSolvencyModalOpen: boolean;
  solvencyProperty: Property | null;
  onCloseSolvencyModal: () => void;
  isLauModalOpen: boolean;
  lauAuditProperty: Property | null;
  onCloseLauModal: () => void;
  isPending?: boolean;
  profile?: RelocationProfileData;
  onNavigateTab?: (tab: string) => void;
  onOpenSettings?: () => void;
}

export function HousingModalsContainer({
  isAddModalOpen,
  onCloseAddModal,
  fastUrlInput,
  onSaveIngestedProperty,
  isEditModalOpen,
  editingProperty,
  onCloseEditModal,
  onSaveEditedProperty,
  onDeleteProperty,
  isBookmarkletModalOpen,
  onCloseBookmarkletModal,
  inquiryProperty,
  onCloseInquiryModal,
  onMarkPropertyContacted,
  viewingProperty,
  onCloseViewingModal,
  onScheduleViewing,
  isSolvencyModalOpen,
  solvencyProperty,
  onCloseSolvencyModal,
  isLauModalOpen,
  lauAuditProperty,
  onCloseLauModal,
  isPending,
  profile,
  onNavigateTab,
  onOpenSettings,
}: HousingModalsContainerProps) {
  return (
    <>
      <PropertyIngestionModal
        isOpen={isAddModalOpen}
        onClose={onCloseAddModal}
        onSaveProperty={onSaveIngestedProperty}
        initialUrl={fastUrlInput}
      />

      <HousingBookmarkletModal
        isOpen={isBookmarkletModalOpen}
        onClose={onCloseBookmarkletModal}
      />

      <HousingEditModal
        property={editingProperty}
        isOpen={isEditModalOpen}
        onClose={onCloseEditModal}
        onSave={onSaveEditedProperty}
        onDelete={onDeleteProperty}
        isPending={isPending}
      />

      <InquiryGeneratorModal
        property={inquiryProperty}
        isOpen={Boolean(inquiryProperty)}
        onClose={onCloseInquiryModal}
        onMarkContacted={onMarkPropertyContacted}
      />

      <ScheduleViewingModal
        property={viewingProperty}
        isOpen={Boolean(viewingProperty)}
        onClose={onCloseViewingModal}
        onSchedule={onScheduleViewing}
        isPending={Boolean(isPending)}
      />

      <SolvencyDossierModal
        isOpen={isSolvencyModalOpen}
        onClose={onCloseSolvencyModal}
        initialTargetRent={solvencyProperty?.price || 1200}
        initialNeighborhood={solvencyProperty?.neighborhood || "Valencia"}
        initialPropertyTitle={solvencyProperty?.title || "Piso en Valencia"}
        initialPropertyAddress={solvencyProperty?.address || undefined}
        profile={profile}
        onNavigateTab={onNavigateTab}
        onOpenSettings={onOpenSettings}
      />

      <LauContractAuditorModal
        isOpen={isLauModalOpen}
        onClose={onCloseLauModal}
        initialRent={lauAuditProperty?.price || 1200}
        propertyTitle={
          lauAuditProperty
            ? `${lauAuditProperty.title} (${lauAuditProperty.neighborhood || "Valencia"})`
            : "Piso en Ruzafa / Valencia"
        }
      />
    </>
  );
}