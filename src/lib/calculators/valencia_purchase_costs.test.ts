import { describe, it, expect } from "vitest";
import {
  calculatePurchaseCosts,
  calculateMortgagePayment,
  calculateMonthlyOwnershipCosts,
} from "./valencia_purchase_costs";

describe("Valencia Property Purchase Calculator", () => {
  it("calculates 10% ITP and professional closing fees for second-hand property", () => {
    // €250,000 resale apartment in Valencia
    const result = calculatePurchaseCosts({
      purchasePrice: 250000,
      isNewProperty: false,
      mortgageAmount: 200000, // 80% LTV
    });

    expect(result.purchasePrice).toBe(250000);
    expect(result.taxType).toBe("ITP (10% resale property)");
    expect(result.taxAmount).toBe(25000); // 10% ITP
    expect(result.notaryFee).toBe(750); // 0.3%
    expect(result.registryFee).toBe(500); // 0.2%
    expect(result.gestoriaFee).toBe(600); // flat default
    expect(result.mortgageFeesTotal).toBe(2700); // 300 valuation + 400 gestoria + 2000 bank opening (1%)
    expect(result.totalFees).toBe(4550);
    expect(result.totalPurchaseCost).toBe(279550); // 250k + 25k + 4550
    expect(result.downpayment).toBe(50000); // 250k - 200k
    expect(result.totalCashNeeded).toBe(79550); // 50k downpayment + 25k tax + 4550 fees
  });

  it("calculates 10% IVA + 1.5% AJD for new build properties", () => {
    const result = calculatePurchaseCosts({
      purchasePrice: 300000,
      isNewProperty: true,
    });

    expect(result.taxType).toBe("IVA (10%) + AJD (1.5%) (new property)");
    expect(result.ivaAmount).toBe(30000); // 10%
    expect(result.ajdAmount).toBe(4500); // 1.5%
    expect(result.taxAmount).toBe(34500);
  });

  it("calculates monthly mortgage amortization accurately", () => {
    // €200,000 loan, 3.5% interest rate, 25 years
    const mortgage = calculateMortgagePayment({
      loanAmount: 200000,
      annualInterestRate: 3.5,
      termYears: 25,
    });

    expect(mortgage.monthlyPayment).toBe(1001.25);
    expect(mortgage.totalPayments).toBe(300375);
    expect(mortgage.totalInterest).toBe(100375);
  });

  it("calculates monthly ongoing ownership costs", () => {
    const monthly = calculateMonthlyOwnershipCosts({
      mortgageMonthlyPayment: 1001.25,
      communityFees: 60,
      ibiAnnual: 480, // 40/mo
      utilitiesEstimate: 140,
      insuranceMonthly: 35,
    });

    expect(monthly.mortgagePayment).toBe(1001.25);
    expect(monthly.communityFees).toBe(60);
    expect(monthly.ibiMonthly).toBe(40);
    expect(monthly.utilities).toBe(140);
    expect(monthly.insurance).toBe(35);
    expect(monthly.totalMonthlyCost).toBe(1276.25);
  });
});
