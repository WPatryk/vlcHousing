"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Property } from "@/db/schema";
import { showToast } from "@/lib/ui/toast_store";
import {
  calculateWarsawRentalYield,
  calculateHouseholdIncome,
  calculateCombinedSolvencyWithRentalIncome,
  DEFAULT_RYCZALT_TAX_RATE,
  DEFAULT_EXCHANGE_RATE,
} from "@/lib/calculators/warsaw_rental_yield";
import { VALENCIA_NEIGHBORHOODS } from "@/lib/maps/route_map_data";
import {
  addPropertyAction,
  updatePropertyStatusAction,
  updatePropertyAction,
  deletePropertyAction,
  deletePropertiesBulkAction,
  schedulePropertyViewingAction,
  updateRelocationProfileAction,
} from "@/app/actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { CurrencyMode, ViewMode, HousingFiltersState, HousingWorkspaceProps } from "./types";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { filterProperties, getStatusCounts } from "./filterProperties";

export function useHousingWorkspace({
  properties,
  selectedPartner,
  profile,
  onNavigateTab,
  onOpenSettings,
}: HousingWorkspaceProps) {
  const { language } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>("dual");
  const [fastUrlInput, setFastUrlInput] = useState("");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<number[]>([]);
  const [isBookmarkletModalOpen, setIsBookmarkletModalOpen] = useState(false);
  const [inquiryProperty, setInquiryProperty] = useState<Property | null>(null);
  const [viewingProperty, setViewingProperty] = useState<Property | null>(null);
  const [isSolvencyModalOpen, setIsSolvencyModalOpen] = useState(false);
  const [solvencyProperty, setSolvencyProperty] = useState<Property | null>(null);
  const [isLauModalOpen, setIsLauModalOpen] = useState(false);
  const [lauAuditProperty, setLauAuditProperty] = useState<Property | null>(null);

  const [filters, setFilters] = useState<HousingFiltersState>({
    searchQuery: "",
    status: "all",
    partner: "all",
    selectedNeighborhood: null,
  });

  const [warsawGrossPln, setWarsawGrossPln] = useState<number>(
    profile?.housingWarsawGrossPln ?? profile?.warsawApartmentRentPln ?? 3000
  );
  const [warsawCzynszPln, setWarsawCzynszPln] = useState<number>(
    profile?.housingWarsawCzynszPln ?? profile?.warsawApartmentAdminFeePln ?? 800
  );
  const [warsawTaxRate, setWarsawTaxRate] = useState<number>(
    profile?.housingWarsawTaxRate ?? profile?.warsawRyczaltTaxRate ?? DEFAULT_RYCZALT_TAX_RATE
  );
  const [warsawReservePln, setWarsawReservePln] = useState<number>(
    profile?.housingWarsawReservePln ?? 0
  );
  const [exchangeRate, setExchangeRate] = useState<number>(
    profile?.housingExchangeRate ?? profile?.exchangeRateEurPln ?? DEFAULT_EXCHANGE_RATE
  );
  const [includeWarsawInSolvency, setIncludeWarsawInSolvency] = useState<boolean>(
    profile?.housingIncludeWarsawInSolvency ?? true
  );
  const [patrykIncome, setPatrykIncome] = useState<number>(
    profile?.housingPatrykIncome ?? profile?.patrykNetIncome ?? 2500
  );
  const [patrykCurrency, setPatrykCurrency] = useState<"EUR" | "PLN">(
    profile?.housingPatrykCurrency ?? "EUR"
  );
  const [marlenaIncome, setMarlenaIncome] = useState<number>(
    profile?.housingMarlenaIncome ?? profile?.marlenaNetIncome ?? 1700
  );
  const [marlenaCurrency, setMarlenaCurrency] = useState<"EUR" | "PLN">(
    profile?.housingMarlenaCurrency ?? "EUR"
  );
  const [simDebts, setSimDebts] = useState<number>(profile?.housingDebts ?? 0);
  const [debtsCurrency, setDebtsCurrency] = useState<"EUR" | "PLN">(
    profile?.housingDebtsCurrency ?? "EUR"
  );

  const saveSimulatorSettings = (settings: Partial<RelocationProfileData>) => {
    startTransition(async () => {
      const result = await updateRelocationProfileAction(settings);
      if (!result.success) throw new Error(result.error);
    });
  };

  const warsawYieldResult = calculateWarsawRentalYield({
    grossRentPln: warsawGrossPln,
    czynszAdminFeePln: warsawCzynszPln,
    ryczaltTaxRate: warsawTaxRate,
    maintenanceReservePln: warsawReservePln,
    exchangeRate,
  });

  const householdIncomeResult = calculateHouseholdIncome({
    patrykIncome,
    patrykCurrency,
    marlenaIncome,
    marlenaCurrency,
    debtsAmount: simDebts,
    debtsCurrency,
    exchangeRate,
  });

  const solvencyResult = calculateCombinedSolvencyWithRentalIncome({
    monthlyRentEur: 1200,
    baseNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
    warsawRentalYieldEur: warsawYieldResult.netMonthlySurplusEur,
    includeWarsawYield: includeWarsawInSolvency,
    existingMonthlyDebtsEur: householdIncomeResult.debtsEur,
    dtiThreshold: 0.35,
  });

  const baselineSolvency = calculateCombinedSolvencyWithRentalIncome({
    monthlyRentEur: 1200,
    baseNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
    warsawRentalYieldEur: warsawYieldResult.netMonthlySurplusEur,
    includeWarsawYield: false,
    existingMonthlyDebtsEur: householdIncomeResult.debtsEur,
    dtiThreshold: 0.35,
  });

  const filteredProperties = filterProperties(properties, filters, selectedPartner);
  const statusCounts = getStatusCounts(properties);

  const handleStatusChange = (id: number, newStatus: string) => {
    const prop = properties.find((p) => p.id === id);
    const oldStatus = prop?.status || "saved";
    const title = prop?.title || `Property #${id}`;
    startTransition(async () => {
      await updatePropertyStatusAction(id, newStatus);
      router.refresh();
    });
    showToast({
      message: `"${title}" updated to ${newStatus}`,
      type: "info",
      action: {
        label: "Undo",
        onClick: async () => {
          startTransition(async () => {
            await updatePropertyStatusAction(id, oldStatus);
            router.refresh();
          });
        },
      },
    });
  };

  const handleDeleteProperty = (id: number) => {
    if (
      window.confirm(
        language === "pl" ? "Usunąć to mieszkanie z listy?" : "Delete this property listing?"
      )
    ) {
      startTransition(async () => {
        await deletePropertyAction(id);
        setSelectedPropertyIds((prev) => prev.filter((item) => item !== id));
      });
    }
  };

  const handleDeleteBulk = () => {
    if (
      selectedPropertyIds.length > 0 &&
      window.confirm(
        language === "pl"
          ? `Usunąć ${selectedPropertyIds.length} mieszkań?`
          : `Delete ${selectedPropertyIds.length} properties?`
      )
    ) {
      startTransition(async () => {
        await deletePropertiesBulkAction(selectedPropertyIds);
        setSelectedPropertyIds([]);
      });
    }
  };

  const selectedNeighborhoodId = filters.selectedNeighborhood
    ? VALENCIA_NEIGHBORHOODS.find(
        (n) =>
          n.name.toLowerCase() === filters.selectedNeighborhood?.toLowerCase() ||
          (n.shortName && n.shortName.toLowerCase() === filters.selectedNeighborhood?.toLowerCase()) ||
          n.id === filters.selectedNeighborhood?.toLowerCase()
      )?.id || null
    : null;

  return {
    viewMode,
    setViewMode,
    currencyMode,
    setCurrencyMode,
    fastUrlInput,
    setFastUrlInput,
    handleFastIngest: () => {
      if (fastUrlInput.trim()) setIsAddModalOpen(true);
    },
    filters,
    setFilters,
    handleFilterChange: <K extends keyof HousingFiltersState>(
      k: K,
      v: HousingFiltersState[K]
    ) => setFilters((p) => ({ ...p, [k]: v })),
    handleResetFilters: () =>
      setFilters({ searchQuery: "", status: "all", partner: "all", selectedNeighborhood: null }),
    handleClearNeighborhoodFilter: () => setFilters((p) => ({ ...p, selectedNeighborhood: null })),
    filteredProperties,
    statusCounts,
    selectedPropertyIds,
    handleToggleSelect: (id: number) =>
      setSelectedPropertyIds((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
      ),
    handleToggleSelectAll: () =>
      setSelectedPropertyIds(
        selectedPropertyIds.length === filteredProperties.length && filteredProperties.length > 0
          ? []
          : filteredProperties.map((p) => p.id)
      ),
    handleDeleteBulk,
    handleClearSelection: () => setSelectedPropertyIds([]),
    selectedNeighborhoodId,
    viewProps: {
      currencyMode,
      exchangeRate,
      warsawYieldEur: warsawYieldResult.netMonthlySurplusEur,
      householdNetIncomeEur: householdIncomeResult.totalHouseholdIncomeEur,
      householdDebtsEur: householdIncomeResult.debtsEur,
      includeWarsawInSolvency,
      onStatusChange: handleStatusChange,
      onEdit: (prop: Property) => {
        setEditingProperty(prop);
        setIsEditModalOpen(true);
      },
      onDelete: handleDeleteProperty,
      onSolvencyDossier: (prop: Property) => {
        setSolvencyProperty(prop);
        setIsSolvencyModalOpen(true);
      },
      onLandlordInquiry: (prop: Property) => setInquiryProperty(prop),
      onScheduleViewing: (prop: Property) => setViewingProperty(prop),
      onAuditLau: (prop: Property) => {
        setLauAuditProperty(prop);
        setIsLauModalOpen(true);
      },
      isPending,
    },
    statsProps: {
      properties,
      warsawGrossPln,
      onWarsawGrossPlnChange: (value: number) => {
        setWarsawGrossPln(value);
        saveSimulatorSettings({ housingWarsawGrossPln: value });
      },
      warsawCzynszPln,
      onWarsawCzynszPlnChange: (value: number) => {
        setWarsawCzynszPln(value);
        saveSimulatorSettings({ housingWarsawCzynszPln: value });
      },
      warsawTaxRate,
      onWarsawTaxRateChange: (value: number) => {
        setWarsawTaxRate(value);
        saveSimulatorSettings({ housingWarsawTaxRate: value });
      },
      warsawReservePln,
      onWarsawReservePlnChange: (value: number) => {
        setWarsawReservePln(value);
        saveSimulatorSettings({ housingWarsawReservePln: value });
      },
      exchangeRate,
      onExchangeRateChange: (value: number) => {
        setExchangeRate(value);
        saveSimulatorSettings({ housingExchangeRate: value });
      },
      warsawYieldResult,
      patrykIncome,
      onPatrykIncomeChange: (value: number) => {
        setPatrykIncome(value);
        saveSimulatorSettings({ housingPatrykIncome: value });
      },
      patrykCurrency,
      onPatrykCurrencyChange: (value: "EUR" | "PLN") => {
        setPatrykCurrency(value);
        saveSimulatorSettings({ housingPatrykCurrency: value });
      },
      marlenaIncome,
      onMarlenaIncomeChange: (value: number) => {
        setMarlenaIncome(value);
        saveSimulatorSettings({ housingMarlenaIncome: value });
      },
      marlenaCurrency,
      onMarlenaCurrencyChange: (value: "EUR" | "PLN") => {
        setMarlenaCurrency(value);
        saveSimulatorSettings({ housingMarlenaCurrency: value });
      },
      simDebts,
      onSimDebtsChange: (value: number) => {
        setSimDebts(value);
        saveSimulatorSettings({ housingDebts: value });
      },
      debtsCurrency,
      onDebtsCurrencyChange: (value: "EUR" | "PLN") => {
        setDebtsCurrency(value);
        saveSimulatorSettings({ housingDebtsCurrency: value });
      },
      includeWarsawInSolvency,
      onIncludeWarsawInSolvencyChange: (value: boolean) => {
        setIncludeWarsawInSolvency(value);
        saveSimulatorSettings({ housingIncludeWarsawInSolvency: value });
      },
      householdIncomeResult,
      solvencyResult,
      baselineSolvency,
      profile,
      onNavigateTab,
      onOpenSettings,
    },
    modalsProps: {
      isAddModalOpen,
      onCloseAddModal: () => {
        setIsAddModalOpen(false);
        setFastUrlInput("");
      },
      fastUrlInput,
      onSaveIngestedProperty: async (data: any) => {
        startTransition(async () => {
          await addPropertyAction(data);
          router.refresh();
        });
      },
      isEditModalOpen,
      editingProperty,
      onCloseEditModal: () => {
        setIsEditModalOpen(false);
        setEditingProperty(null);
      },
      onSaveEditedProperty: (id: number, data: any) =>
        startTransition(async () => {
          await updatePropertyAction(id, data);
          setIsEditModalOpen(false);
          setEditingProperty(null);
          router.refresh();
        }),
      onDeleteProperty: (id: number) => {
        handleDeleteProperty(id);
        setIsEditModalOpen(false);
        setEditingProperty(null);
      },
      isBookmarkletModalOpen,
      onCloseBookmarkletModal: () => setIsBookmarkletModalOpen(false),
      inquiryProperty,
      onCloseInquiryModal: () => setInquiryProperty(null),
      onMarkPropertyContacted: (id: number) =>
        startTransition(async () => {
          await updatePropertyStatusAction(id, "contacted");
          router.refresh();
        }),
      viewingProperty,
      onCloseViewingModal: () => setViewingProperty(null),
      onScheduleViewing: async (formData: any) => {
        startTransition(async () => {
          await schedulePropertyViewingAction(formData);
          router.refresh();
        });
      },
      isSolvencyModalOpen,
      solvencyProperty,
      onCloseSolvencyModal: () => setIsSolvencyModalOpen(false),
      isLauModalOpen,
      lauAuditProperty,
      onCloseLauModal: () => setIsLauModalOpen(false),
      isPending,
      profile,
      onNavigateTab,
      onOpenSettings,
    },
    setIsAddModalOpen,
    setIsBookmarkletModalOpen,
    setSolvencyProperty,
    setIsSolvencyModalOpen,
    setLauAuditProperty,
    setIsLauModalOpen,
  };
}