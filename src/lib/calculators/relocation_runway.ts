/**
 * Relocation Capital Runway & Partner Financial Split Calculator
 * Computes multi-partner expenses, individual vs shared contributions, and settlement balances.
 */

export interface RelocationExpenseItem {
  id: number;
  category: string;
  name: string;
  amountEur: number;
  paymentStatus?: string | null;
  payer?: string | null; // 'Patryk' | 'Marlena' | 'Both'
}

export interface PartnerSplitResult {
  totalExpensesEur: number;
  totalExpensesPln: number;
  patrykPaidEur: number;
  marlenaPaidEur: number;
  jointPaidEur: number;
  sharedTotalEur: number;
  patrykTargetShareEur: number;
  marlenaTargetShareEur: number;
  netSettlementBalanceEur: number; // >0: Marlena owes Patryk, <0: Patryk owes Marlena, 0: Settled
  netSettlementBalancePln: number;
  debtor: "Patryk" | "Marlena" | "None";
  creditor: "Patryk" | "Marlena" | "None";
  settlementSummaryText: string;
}

export interface CategorySummary {
  category: string;
  categoryLabel: string;
  totalEur: number;
  totalPln: number;
  itemCount: number;
  percentageOfTotal: number;
}

export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  rental_deposit: "🏠 Rental Move-In Deposit",
  freight_courier: "🚚 DPD Freight Courier",
  fuel_tolls: "⛽ Fuel & Motorway Tolls",
  hotels_transit: "🏨 Transit Hotels",
  pet_transit: "🐾 Pet Transit & Vet",
  furniture_ikea: "🛒 IKEA Living Starter",
  car_matriculation: "🚗 Vehicle Matriculation",
  admin_fees: "📁 Translations & Admin",
  other: "📦 Other Relocation Costs",
};

/**
 * Calculates multi-partner financial contributions and net settlement balance (who owes whom).
 */
export function calculatePartnerSettlement(
  expenses: RelocationExpenseItem[],
  exchangeRate: number = 4.30
): PartnerSplitResult {
  let totalExpensesEur = 0;
  let patrykPaidEur = 0;
  let marlenaPaidEur = 0;
  let jointPaidEur = 0;

  for (const exp of expenses) {
    const amt = exp.amountEur || 0;
    totalExpensesEur += amt;

    const payer = (exp.payer || "Both").toLowerCase();
    if (payer === "patryk") {
      patrykPaidEur += amt;
    } else if (payer === "marlena") {
      marlenaPaidEur += amt;
    } else {
      jointPaidEur += amt;
    }
  }

  // Shared expenses are divided equally between both partners (50/50)
  // Target share for each partner is half of total expenses (assuming equal split of all relocation costs)
  const totalIndividualPaid = patrykPaidEur + marlenaPaidEur;
  const patrykTargetShareEur = Math.round((totalIndividualPaid / 2) * 100) / 100;
  const marlenaTargetShareEur = patrykTargetShareEur;

  // Settlement balance: what Patryk paid minus his target share
  const netSettlementBalanceEur = Math.round((patrykPaidEur - patrykTargetShareEur) * 100) / 100;
  const netSettlementBalancePln = Math.round(netSettlementBalanceEur * exchangeRate * 100) / 100;

  let debtor: "Patryk" | "Marlena" | "None" = "None";
  let creditor: "Patryk" | "Marlena" | "None" = "None";
  let settlementSummaryText = "All shared expenses are evenly balanced (€0.00).";

  if (netSettlementBalanceEur > 0) {
    debtor = "Marlena";
    creditor = "Patryk";
    settlementSummaryText = `Marlena owes Patryk €${netSettlementBalanceEur.toFixed(2)} (${Math.abs(netSettlementBalancePln).toFixed(2)} PLN) to equalize individual relocation payments.`;
  } else if (netSettlementBalanceEur < 0) {
    debtor = "Patryk";
    creditor = "Marlena";
    const absEur = Math.abs(netSettlementBalanceEur).toFixed(2);
    const absPln = Math.abs(netSettlementBalancePln).toFixed(2);
    settlementSummaryText = `Patryk owes Marlena €${absEur} (${absPln} PLN) to equalize individual relocation payments.`;
  }

  return {
    totalExpensesEur: Math.round(totalExpensesEur * 100) / 100,
    totalExpensesPln: Math.round(totalExpensesEur * exchangeRate * 100) / 100,
    patrykPaidEur: Math.round(patrykPaidEur * 100) / 100,
    marlenaPaidEur: Math.round(marlenaPaidEur * 100) / 100,
    jointPaidEur: Math.round(jointPaidEur * 100) / 100,
    sharedTotalEur: Math.round(jointPaidEur * 100) / 100,
    patrykTargetShareEur,
    marlenaTargetShareEur,
    netSettlementBalanceEur,
    netSettlementBalancePln,
    debtor,
    creditor,
    settlementSummaryText,
  };
}

/**
 * Groups expenses by category and computes EUR/PLN distributions.
 */
export function calculateCategorySummaries(
  expenses: RelocationExpenseItem[],
  exchangeRate: number = 4.30
): CategorySummary[] {
  const totals: Record<string, { totalEur: number; count: number }> = {};
  let grandTotalEur = 0;

  for (const exp of expenses) {
    const amt = exp.amountEur || 0;
    grandTotalEur += amt;
    if (!totals[exp.category]) {
      totals[exp.category] = { totalEur: 0, count: 0 };
    }
    totals[exp.category].totalEur += amt;
    totals[exp.category].count += 1;
  }

  const results: CategorySummary[] = [];
  for (const [cat, data] of Object.entries(totals)) {
    const totalEur = Math.round(data.totalEur * 100) / 100;
    const totalPln = Math.round(totalEur * exchangeRate * 100) / 100;
    const percentageOfTotal = grandTotalEur > 0 ? Math.round((totalEur / grandTotalEur) * 100) : 0;

    results.push({
      category: cat,
      categoryLabel: EXPENSE_CATEGORY_LABELS[cat] || cat,
      totalEur,
      totalPln,
      itemCount: data.count,
      percentageOfTotal,
    });
  }

  return results.sort((a, b) => b.totalEur - a.totalEur);
}
