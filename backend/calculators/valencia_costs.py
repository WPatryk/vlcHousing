"""
Valencia Property Purchase Cost Calculator

Calculates the true cost of purchasing property in Valencia, Spain.
Includes ITP tax (10% in Valencia), notary, registry, and gestoría fees.
"""

from typing import Dict, Optional
from decimal import Decimal, ROUND_HALF_UP


class ValenciaCostCalculator:
    """Calculate total purchase costs for Valencia properties"""

    # Tax rates and fees for Valencia (2024-2025)
    ITP_RATE = Decimal('0.10')  # 10% for second-hand properties in Valencia
    IVA_RATE = Decimal('0.10')  # 10% for new properties (+ 1.5% AJD)
    AJD_RATE = Decimal('0.015')  # 1.5% Stamp Duty for new properties

    def __init__(self, purchase_price: float):
        """
        Initialize calculator with purchase price

        Args:
            purchase_price: Property purchase price in EUR
        """
        self.purchase_price = Decimal(str(purchase_price))

    def calculate_itp(self) -> Decimal:
        """
        Calculate ITP (Impuesto de Transmisiones Patrimoniales)
        10% in Valencia for second-hand properties
        """
        return (self.purchase_price * self.ITP_RATE).quantize(
            Decimal('0.01'), rounding=ROUND_HALF_UP
        )

    def calculate_iva_ajd(self) -> Dict[str, Decimal]:
        """
        Calculate IVA + AJD for new properties
        10% IVA + 1.5% AJD
        """
        iva = (self.purchase_price * self.IVA_RATE).quantize(
            Decimal('0.01'), rounding=ROUND_HALF_UP
        )
        ajd = (self.purchase_price * self.AJD_RATE).quantize(
            Decimal('0.01'), rounding=ROUND_HALF_UP
        )
        return {'iva': iva, 'ajd': ajd, 'total': iva + ajd}

    def calculate_notary_fee(self) -> Decimal:
        """
        Estimate notary fees (typically 0.2-0.5% of purchase price)
        Using 0.3% as average
        """
        return (self.purchase_price * Decimal('0.003')).quantize(
            Decimal('0.01'), rounding=ROUND_HALF_UP
        )

    def calculate_registry_fee(self) -> Decimal:
        """
        Estimate property registry fees (typically 0.1-0.3% of purchase price)
        Using 0.2% as average
        """
        return (self.purchase_price * Decimal('0.002')).quantize(
            Decimal('0.01'), rounding=ROUND_HALF_UP
        )

    def calculate_gestoria_fee(self, flat_fee: float = 600.0) -> Decimal:
        """
        Gestoría fee (typically €300-€900 flat fee)
        Default: €600
        """
        return Decimal(str(flat_fee)).quantize(Decimal('0.01'))

    def calculate_mortgage_fees(
        self,
        mortgage_amount: float,
        include_mortgage_tax: bool = False
    ) -> Dict[str, Decimal]:
        """
        Calculate mortgage-related fees if taking a mortgage

        Args:
            mortgage_amount: Mortgage loan amount
            include_mortgage_tax: Whether to include AJD tax on mortgage (varies by region)

        Returns:
            Dictionary with mortgage setup costs
        """
        mortgage = Decimal(str(mortgage_amount))

        fees = {
            'valuation_fee': Decimal('300.00'),  # Typical appraisal fee
            'mortgage_gestoria': Decimal('400.00'),  # Additional gestoría for mortgage
            'bank_opening_fee': (mortgage * Decimal('0.01')).quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            ),  # ~1% of mortgage
        }

        if include_mortgage_tax:
            # AJD on mortgage (not always applicable, check with bank)
            fees['mortgage_ajd'] = (mortgage * Decimal('0.015')).quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            )

        fees['total'] = sum(fees.values())
        return fees

    def calculate_total_purchase_cost(
        self,
        is_new_property: bool = False,
        custom_notary: Optional[float] = None,
        custom_registry: Optional[float] = None,
        custom_gestoria: Optional[float] = None,
        mortgage_amount: Optional[float] = None
    ) -> Dict[str, any]:
        """
        Calculate total cost to purchase property

        Args:
            is_new_property: Whether property is new (affects tax calculation)
            custom_notary: Custom notary fee (if known)
            custom_registry: Custom registry fee (if known)
            custom_gestoria: Custom gestoría fee (if known)
            mortgage_amount: Mortgage amount (if taking a loan)

        Returns:
            Dictionary with detailed cost breakdown
        """
        costs = {
            'purchase_price': float(self.purchase_price),
        }

        # Tax calculation
        if is_new_property:
            tax_breakdown = self.calculate_iva_ajd()
            costs['iva'] = float(tax_breakdown['iva'])
            costs['ajd'] = float(tax_breakdown['ajd'])
            costs['tax_total'] = float(tax_breakdown['total'])
            costs['tax_type'] = 'IVA + AJD (new property)'
        else:
            itp = self.calculate_itp()
            costs['itp'] = float(itp)
            costs['tax_total'] = float(itp)
            costs['tax_type'] = 'ITP (second-hand property)'

        # Professional fees
        costs['notary_fee'] = float(
            custom_notary if custom_notary else self.calculate_notary_fee()
        )
        costs['registry_fee'] = float(
            custom_registry if custom_registry else self.calculate_registry_fee()
        )
        costs['gestoria_fee'] = float(
            custom_gestoria if custom_gestoria else self.calculate_gestoria_fee()
        )

        # Mortgage fees if applicable
        if mortgage_amount and mortgage_amount > 0:
            mortgage_fees = self.calculate_mortgage_fees(mortgage_amount)
            costs['mortgage_fees'] = {
                k: float(v) for k, v in mortgage_fees.items()
            }
            costs['mortgage_fees_total'] = float(mortgage_fees['total'])
        else:
            costs['mortgage_fees_total'] = 0.0

        # Total costs
        costs['total_fees'] = (
            costs['notary_fee'] +
            costs['registry_fee'] +
            costs['gestoria_fee'] +
            costs['mortgage_fees_total']
        )

        costs['total_purchase_cost'] = (
            costs['purchase_price'] +
            costs['tax_total'] +
            costs['total_fees']
        )

        # Calculate cash needed (if mortgage)
        if mortgage_amount:
            costs['mortgage_amount'] = float(mortgage_amount)
            costs['downpayment'] = costs['purchase_price'] - float(mortgage_amount)
            costs['total_cash_needed'] = (
                costs['downpayment'] +
                costs['tax_total'] +
                costs['total_fees']
            )
        else:
            costs['total_cash_needed'] = costs['total_purchase_cost']

        return costs

    def calculate_monthly_costs(
        self,
        mortgage_payment: float = 0.0,
        community_fees: float = 0.0,
        ibi_annual: float = 0.0,
        utilities_estimate: float = 150.0,
        insurance_monthly: float = 30.0
    ) -> Dict[str, float]:
        """
        Calculate estimated monthly costs of ownership

        Args:
            mortgage_payment: Monthly mortgage payment
            community_fees: Monthly community fees
            ibi_annual: Annual IBI (property tax)
            utilities_estimate: Estimated monthly utilities
            insurance_monthly: Monthly home insurance

        Returns:
            Dictionary with monthly cost breakdown
        """
        ibi_monthly = ibi_annual / 12.0

        costs = {
            'mortgage_payment': mortgage_payment,
            'community_fees': community_fees,
            'ibi_monthly': round(ibi_monthly, 2),
            'utilities_estimate': utilities_estimate,
            'insurance': insurance_monthly,
        }

        costs['total_monthly'] = sum(costs.values())

        return costs

    def calculate_mortgage_payment(
        self,
        loan_amount: float,
        annual_rate: float,
        years: int = 25
    ) -> Dict[str, any]:
        """
        Calculate monthly mortgage payment using standard formula

        Args:
            loan_amount: Mortgage amount
            annual_rate: Annual interest rate (e.g., 3.5 for 3.5%)
            years: Loan term in years

        Returns:
            Dictionary with payment details
        """
        P = Decimal(str(loan_amount))
        r = Decimal(str(annual_rate / 100 / 12))  # Monthly rate
        n = years * 12  # Total payments

        if r == 0:  # If interest rate is 0
            monthly_payment = P / n
        else:
            # M = P * [r(1+r)^n] / [(1+r)^n - 1]
            numerator = r * ((1 + r) ** n)
            denominator = ((1 + r) ** n) - 1
            monthly_payment = P * (numerator / denominator)

        monthly = float(monthly_payment.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))
        total = monthly * n
        total_interest = total - float(P)

        return {
            'monthly_payment': monthly,
            'total_payments': round(total, 2),
            'total_interest': round(total_interest, 2),
            'loan_amount': float(P),
            'annual_rate': annual_rate,
            'term_years': years,
        }


def format_currency(amount: float) -> str:
    """Format amount as EUR currency"""
    return f"€{amount:,.2f}"


def print_cost_breakdown(costs: Dict[str, any]):
    """Print a formatted cost breakdown"""
    print("\n" + "="*50)
    print("VALENCIA PROPERTY PURCHASE COST BREAKDOWN")
    print("="*50)

    print(f"\nPurchase Price: {format_currency(costs['purchase_price'])}")

    print(f"\n{costs['tax_type']}:")
    if 'itp' in costs:
        print(f"  ITP (10%): {format_currency(costs['itp'])}")
    else:
        print(f"  IVA (10%): {format_currency(costs['iva'])}")
        print(f"  AJD (1.5%): {format_currency(costs['ajd'])}")
    print(f"  Tax Total: {format_currency(costs['tax_total'])}")

    print(f"\nProfessional Fees:")
    print(f"  Notary: {format_currency(costs['notary_fee'])}")
    print(f"  Registry: {format_currency(costs['registry_fee'])}")
    print(f"  Gestoría: {format_currency(costs['gestoria_fee'])}")

    if costs.get('mortgage_fees_total', 0) > 0:
        print(f"\nMortgage Setup Fees:")
        for key, value in costs['mortgage_fees'].items():
            if key != 'total':
                label = key.replace('_', ' ').title()
                print(f"  {label}: {format_currency(value)}")
        print(f"  Total Mortgage Fees: {format_currency(costs['mortgage_fees_total'])}")

    print(f"\nTotal Fees: {format_currency(costs['total_fees'])}")

    print("\n" + "-"*50)
    print(f"TOTAL PURCHASE COST: {format_currency(costs['total_purchase_cost'])}")
    print(f"TOTAL CASH NEEDED: {format_currency(costs['total_cash_needed'])}")
    print("="*50 + "\n")


# Example usage
if __name__ == '__main__':
    # Example: €250,000 property with 80% mortgage
    purchase_price = 250000
    mortgage_amount = 200000  # 80% LTV

    calc = ValenciaCostCalculator(purchase_price)

    # Calculate total costs
    costs = calc.calculate_total_purchase_cost(
        is_new_property=False,
        mortgage_amount=mortgage_amount
    )

    print_cost_breakdown(costs)

    # Calculate mortgage payment
    mortgage_details = calc.calculate_mortgage_payment(
        loan_amount=mortgage_amount,
        annual_rate=3.5,
        years=25
    )

    print("\nMORTGAGE DETAILS:")
    print(f"Loan Amount: {format_currency(mortgage_details['loan_amount'])}")
    print(f"Interest Rate: {mortgage_details['annual_rate']}%")
    print(f"Term: {mortgage_details['term_years']} years")
    print(f"Monthly Payment: {format_currency(mortgage_details['monthly_payment'])}")
    print(f"Total Interest: {format_currency(mortgage_details['total_interest'])}")

    # Calculate monthly costs
    monthly = calc.calculate_monthly_costs(
        mortgage_payment=mortgage_details['monthly_payment'],
        community_fees=80,
        ibi_annual=600,
        utilities_estimate=150,
        insurance_monthly=30
    )

    print("\nMONTHLY OWNERSHIP COSTS:")
    for key, value in monthly.items():
        if key != 'total_monthly':
            label = key.replace('_', ' ').title()
            print(f"  {label}: {format_currency(value)}")
    print(f"\nTotal Monthly: {format_currency(monthly['total_monthly'])}")
