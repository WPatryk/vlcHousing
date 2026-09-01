/**
 * Spanish Rental Contract Reviewer & LAU 12/2023 Compliance Calculator
 * Pure domain logic evaluating Spanish lease agreements against statutory regulations.
 */

export interface LauContractClauseInput {
  agencyFeeChargedToTenantEur: number;
  monthlyRentEur: number;
  fianzaMonths: number;
  garantiaAdicionalMonths: number;
  initialContractDurationYears: number;
  landlordType: "natural_person" | "legal_entity";
  annualRentUpdateMethod: "irav_statutory_cap" | "ipc_uncapped" | "fixed_increase" | "none";
  earlyTerminationAllowedAfterMonths: number;
  earlyTerminationPenaltyMonthsPerYear: number;
  tenantRepairsAllMaintenance: boolean;
  communityIbiPassThroughSpecified: boolean;
}

export interface LauClauseEvaluation {
  clauseId: string;
  titleEn: string;
  titlePl: string;
  legalArticle: string;
  isCompliant: boolean;
  severity: "critical" | "warning" | "valid";
  explanationEn: string;
  explanationPl: string;
  renegotiationTextEs: string;
}

export interface LauAuditResult {
  overallScore: number;
  isFullyCompliant: boolean;
  criticalIssuesCount: number;
  warningIssuesCount: number;
  clauses: LauClauseEvaluation[];
  summaryEn: string;
  summaryPl: string;
}

export function getDefaultLauContractAuditInput(): LauContractClauseInput {
  return {
    agencyFeeChargedToTenantEur: 0,
    monthlyRentEur: 1200,
    fianzaMonths: 1,
    garantiaAdicionalMonths: 1,
    initialContractDurationYears: 1,
    landlordType: "natural_person",
    annualRentUpdateMethod: "irav_statutory_cap",
    earlyTerminationAllowedAfterMonths: 6,
    earlyTerminationPenaltyMonthsPerYear: 1,
    tenantRepairsAllMaintenance: false,
    communityIbiPassThroughSpecified: true,
  };
}

function evaluateAgencyFee(feeEur: number): LauClauseEvaluation {
  const isCompliant = feeEur <= 0;
  return {
    clauseId: "agency_fees",
    titleEn: "Real Estate Agency Fees (Honorarios de Agencia)",
    titlePl: "Prowizja Agencji Nieruchomości",
    legalArticle: "LAU Art. 20.1 & Ley 12/2023",
    isCompliant,
    severity: isCompliant ? "valid" : "critical",
    explanationEn: isCompliant
      ? "0€ charged to tenant. Fully compliant with Spanish Housing Law 12/2023."
      : `Illegal fee of €${feeEur} charged to tenant. Under Ley 12/2023, agency fees are strictly borne by the landlord.`,
    explanationPl: isCompliant
      ? "0 zł prowizji od najemcy. Pełna zgodność z hiszpańską ustawą mieszkaniową 12/2023."
      : `Nielegalna prowizja €${feeEur}. Zgodnie z Ley 12/2023 prowizję agencji w całości pokrywa wynajmujący.`,
    renegotiationTextEs:
      "Según el artículo 20.1 de la LAU modificado por la Ley 12/2023 por el derecho a la vivienda, los gastos de gestión inmobiliaria y formalización son a cargo exclusivo del arrendador.",
  };
}

function evaluateDepositCaps(fianza: number, garantia: number): LauClauseEvaluation {
  const isFianzaOk = fianza === 1;
  const isGarantiaOk = garantia <= 2;
  const isCompliant = isFianzaOk && isGarantiaOk;
  return {
    clauseId: "deposit_caps",
    titleEn: "Fianza & Supplementary Guarantee Limits",
    titlePl: "Kaucja (Fianza) i Gwarancja Dodatkowa",
    legalArticle: "LAU Art. 36.1 & Art. 36.5",
    isCompliant,
    severity: isCompliant ? "valid" : "critical",
    explanationEn: isCompliant
      ? `Legal fianza (${fianza}m) + garantía adicional (${garantia}m) are within statutory 2-month supplementary cap.`
      : `Deposit exceeds statutory limit. Primary residential leases cap additional guarantees at a maximum of 2 months' rent.`,
    explanationPl: isCompliant
      ? `Kaucja ustawowa (${fianza} mies.) + gwarancja (${garantia} mies.) mieszczą się w ustawowym limicie 2 miesięcy.`
      : `Kaucja przekracza limit ustawowy. LAU ogranicza dodatkowe gwarancje do maksymalnie 2 miesięcy czynszu.`,
    renegotiationTextEs:
      "El artículo 36.5 de la LAU limita expresamente las garantías adicionales a un máximo de dos mensualidades de renta en contratos de vivienda habitual.",
  };
}

function evaluateContractDuration(years: number, landlordType: "natural_person" | "legal_entity"): LauClauseEvaluation {
  const minRequiredYears = landlordType === "legal_entity" ? 7 : 5;
  const isCompliant = true; // In Spain, 1-year contracts automatically extend up to 5/7 years by law
  return {
    clauseId: "lease_duration",
    titleEn: "Mandatory Lease Extension Rights",
    titlePl: "Ustawowe Prawo do Przedłużenia Umowy",
    legalArticle: "LAU Art. 9.1",
    isCompliant,
    severity: "valid",
    explanationEn: `Tenant is entitled to mandatory annual extensions up to ${minRequiredYears} years (${years} year initial term).`,
    explanationPl: `Najemcy przysługuje prawo do corocznego przedłużenia umowy do łącznie ${minRequiredYears} lat.`,
    renegotiationTextEs:
      `Conforme al artículo 9.1 de la LAU, el arrendatario tiene derecho a prórrogas anuales obligatorias hasta alcanzar un mínimo de ${minRequiredYears} años.`,
  };
}

function evaluateRentUpdate(method: string): LauClauseEvaluation {
  const isCompliant = method === "irav_statutory_cap" || method === "none";
  return {
    clauseId: "rent_indexation",
    titleEn: "Annual Rent Update Indexation",
    titlePl: "Coroczna Waloryzacja Czynszu",
    legalArticle: "LAU Art. 18 & Ley 12/2023",
    isCompliant,
    severity: isCompliant ? "valid" : "warning",
    explanationEn: isCompliant
      ? "Rent updates capped by official statutory index (IRAV / 3% statutory ceiling)."
      : "Uncapped IPC indexation detected. Spanish law limits updates to statutory reference indices.",
    explanationPl: isCompliant
      ? "Waloryzacja ograniczona oficjalnym wskaźnikiem ustawowym (IRAV / limit 3%)."
      : "Wykryto nieograniczoną waloryzację IPC. Prawo hiszpańskie ogranicza podwyżki wskaźnikiem IRAV.",
    renegotiationTextEs:
      "La actualización de la renta debe ajustarse al nuevo índice de referencia regulado por la Ley 12/2023 por el derecho a la vivienda.",
  };
}

function evaluateEarlyTermination(afterMonths: number, penaltyMonths: number): LauClauseEvaluation {
  const isTimingOk = afterMonths <= 6;
  const isPenaltyOk = penaltyMonths <= 1;
  const isCompliant = isTimingOk && isPenaltyOk;
  return {
    clauseId: "early_termination",
    titleEn: "Early Termination Rights (Desistimiento)",
    titlePl: "Prawo do Wcześniejszego Wypowiedzenia",
    legalArticle: "LAU Art. 11",
    isCompliant,
    severity: isCompliant ? "valid" : "critical",
    explanationEn: isCompliant
      ? `Tenant can terminate after ${afterMonths} months with 30 days notice. Penalty capped at max 1 month/year.`
      : "Abusive early termination clause. Penalties exceeding 1 month per year remaining are null and void.",
    explanationPl: isCompliant
      ? `Najemca może wypowiedzieć umowę po ${afterMonths} mies. z 30-dniowym wyprzedzeniem. Kara maks 1 mies./rok.`
      : "Niedozwolona klauzula wypowiedzenia. Kary przekraczające 1 miesiąc na rok są nieważne z mocy prawa.",
    renegotiationTextEs:
      "El artículo 11 de la LAU establece el derecho a desistir transcurridos 6 meses con preaviso de 30 días, con indemnización máxima de una mensualidad por año pendiente.",
  };
}

function evaluateHabitabilityRepairs(tenantRepairsAll: boolean): LauClauseEvaluation {
  const isCompliant = !tenantRepairsAll;
  return {
    clauseId: "repairs_habitability",
    titleEn: "Repairs & Habitability Preservation",
    titlePl: "Naprawy i Utrzymanie Zdatności do Zamieszkania",
    legalArticle: "LAU Art. 21",
    isCompliant,
    severity: isCompliant ? "valid" : "critical",
    explanationEn: isCompliant
      ? "Landlord preserves habitability; tenant is only responsible for small minor repairs."
      : "Illegal clause. Landlord cannot shift structural/habitability repairs onto the tenant.",
    explanationPl: isCompliant
      ? "Wynajmujący pokrywa naprawy zdatności; najemca odpowiada jedynie za drobne naprawy bieżące."
      : "Klauzula abuzywna. Wynajmujący nie może przenieść napraw instalacji/strukturalnych na najemcę.",
    renegotiationTextEs:
      "El artículo 21.1 de la LAU impone al arrendador la obligación de realizar todas las reparaciones necesarias para conservar la vivienda en condiciones de habitabilidad sin repercusión de cuota.",
  };
}

function evaluateCommunityIbi(specified: boolean): LauClauseEvaluation {
  const isCompliant = specified;
  return {
    clauseId: "community_ibi",
    titleEn: "Community Fees & IBI Municipal Tax",
    titlePl: "Czynsz Wspólnotowy i Podatek IBI",
    legalArticle: "LAU Art. 20.1",
    isCompliant,
    severity: isCompliant ? "valid" : "warning",
    explanationEn: isCompliant
      ? "Community and IBI pass-through costs are clearly specified with exact annual amounts."
      : "Community/IBI cannot be passed to tenant unless exact annual amounts are stated in contract.",
    explanationPl: isCompliant
      ? "Koszty wspólnoty i podatek IBI są sprecyzowane z dokładnymi kwotami rocznymi."
      : "Koszty wspólnoty/IBI nie mogą obciążać najemcy, jeśli w umowie brak określonej kwoty rocznej.",
    renegotiationTextEs:
      "Para que los gastos de comunidad e IBI sean a cargo del arrendatario, el contrato debe determinar el importe anual de los mismos a la fecha de la firma (Art. 20.1 LAU).",
  };
}

/**
 * Master evaluator for Spanish rental contract compliance.
 */
export function evaluateLauContractCompliance(input: LauContractClauseInput): LauAuditResult {
  const clauses: LauClauseEvaluation[] = [
    evaluateAgencyFee(input.agencyFeeChargedToTenantEur),
    evaluateDepositCaps(input.fianzaMonths, input.garantiaAdicionalMonths),
    evaluateContractDuration(input.initialContractDurationYears, input.landlordType),
    evaluateRentUpdate(input.annualRentUpdateMethod),
    evaluateEarlyTermination(input.earlyTerminationAllowedAfterMonths, input.earlyTerminationPenaltyMonthsPerYear),
    evaluateHabitabilityRepairs(input.tenantRepairsAllMaintenance),
    evaluateCommunityIbi(input.communityIbiPassThroughSpecified),
  ];

  const criticalIssuesCount = clauses.filter((c) => c.severity === "critical").length;
  const warningIssuesCount = clauses.filter((c) => c.severity === "warning").length;
  const compliantCount = clauses.filter((c) => c.isCompliant).length;
  const overallScore = Math.round((compliantCount / clauses.length) * 100);
  const isFullyCompliant = criticalIssuesCount === 0 && warningIssuesCount === 0;

  const summaryEn = isFullyCompliant
    ? "Lease agreement is 100% compliant with LAU & Ley 12/2023 regulations."
    : `Found ${criticalIssuesCount} critical legal violations and ${warningIssuesCount} warnings requiring renegotiation.`;

  const summaryPl = isFullyCompliant
    ? "Umowa najmu jest w 100% zgodna z przepisami LAU i ustawą 12/2023."
    : `Wykryto ${criticalIssuesCount} krytycznych naruszeń prawa oraz ${warningIssuesCount} ostrzeżeń wymagających renegocjacji.`;

  return {
    overallScore,
    isFullyCompliant,
    criticalIssuesCount,
    warningIssuesCount,
    clauses,
    summaryEn,
    summaryPl,
  };
}
