/**
 * Relocation Capital Runway & Partner Financial Split Calculator
 * Computes multi-partner expenses, individual vs shared contributions, dynamic split ratios, and settlement balances.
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
  splitRatioPatrykPercent: number;
  splitRatioMarlenaPercent: number;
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
 * Pure helper computing Patryk's net income percentage share.
 * Returns 50.0 if combined income is <= 0.
 */
export function calculateIncomeProportionalSplit(
  patrykNetEur: number,
  marlenaNetEur: number
): number {
  const total = patrykNetEur + marlenaNetEur;
  if (total <= 0) return 50.0;
  const patrykRatio = (patrykNetEur / total) * 100;
  return Math.round(patrykRatio * 10) / 10;
}

/**
 * Calculates multi-partner financial contributions and net settlement balance (who owes whom)
 * with support for custom split ratios (default 50/50).
 */
export function calculatePartnerSettlement(
  expenses: RelocationExpenseItem[],
  exchangeRate: number = 4.30,
  splitRatioPatrykPercent: number = 50.0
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

  // Clamped ratio between 0% and 100%
  const safePatrykRatio = typeof splitRatioPatrykPercent === "number" && !isNaN(splitRatioPatrykPercent)
    ? Math.max(0, Math.min(100, splitRatioPatrykPercent))
    : 50.0;
  const safeMarlenaRatio = Math.round((100 - safePatrykRatio) * 10) / 10;

  // Individual expenses are divided based on selected ratio
  const totalIndividualPaid = patrykPaidEur + marlenaPaidEur;
  const patrykTargetShareEur = Math.round(totalIndividualPaid * (safePatrykRatio / 100) * 100) / 100;
  const marlenaTargetShareEur = Math.round(totalIndividualPaid * (safeMarlenaRatio / 100) * 100) / 100;

  // Settlement balance: what Patryk paid minus his target share
  const netSettlementBalanceEur = Math.round((patrykPaidEur - patrykTargetShareEur) * 100) / 100;
  const netSettlementBalancePln = Math.round(netSettlementBalanceEur * exchangeRate * 100) / 100;

  let debtor: "Patryk" | "Marlena" | "None" = "None";
  let creditor: "Patryk" | "Marlena" | "None" = "None";
  let settlementSummaryText = "All shared expenses are evenly balanced (€0.00).";

  if (netSettlementBalanceEur > 0) {
    debtor = "Marlena";
    creditor = "Patryk";
    const absEur = netSettlementBalanceEur.toFixed(2);
    const absPln = Math.abs(netSettlementBalancePln).toFixed(2);
    settlementSummaryText = `Marlena owes Patryk €${absEur} (${absPln} PLN) to equalize individual relocation payments.`;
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
    splitRatioPatrykPercent: safePatrykRatio,
    splitRatioMarlenaPercent: safeMarlenaRatio,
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
