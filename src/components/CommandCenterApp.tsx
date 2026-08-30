"use client";

import React, { useState } from "react";
import {
  Property,
  CargoBox,
  Milestone,
  PetTransitStep,
  RelocationExpense,
  Neighborhood,
  WarsawApartmentItem,
} from "@/db/schema";
import { VariantB_EditorialAtelier } from "./variants/VariantB_EditorialAtelier";

interface CommandCenterAppProps {
  properties: Property[];
  cargoBoxes: CargoBox[];
  milestones: Milestone[];
  petSteps: PetTransitStep[];
  expenses: RelocationExpense[];
  neighborhoods: Neighborhood[];
  warsawItems?: WarsawApartmentItem[];
}

export function CommandCenterApp(props: CommandCenterAppProps) {
  const [selectedPartner, setSelectedPartner] = useState<string>("all");

  return (
    <VariantB_EditorialAtelier
      {...props}
      selectedPartner={selectedPartner}
      onSelectPartner={setSelectedPartner}
    />
  );
}
