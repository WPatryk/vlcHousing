# Research Report: Spanish Rental Market Regulations & Tenant Solvency (LAU / Ley 12/2023)
**Ticket #2: Warsaw-to-Valencia Relocation Project**
**Target Document Path:** `docs/research/spanish-rental-regulations.md`

---

## 1. Executive Summary & Regulatory Framework

This research report establishes the legal and financial rules governing residential leases in Valencia, Spain under the **Ley de Arrendamientos Urbanos (LAU 29/1994)**, amended by **Real Decreto-ley 7/2019** and the national housing law **Ley 12/2023, de 24 de mayo, por el derecho a la vivienda**, alongside Comunitat Valenciana regional regulations (**Decreto 333/1995**, **Ley 8/2004 de la Generalitat**, and **EVha / Conselleria de Hacienda y Administración Pública** procedures).

The findings provide exact legal citations, institutional requirements for rental default insurers (*Seguro de Impago*), utility setup protocols (Iberdrola/i-DE, EMIVASA, Naturgy/Nedgia), and concrete mathematical models to implement in `backend/calculators/valencia_rental_costs.py`.

---

## 2. Statutory Deposit Caps & Guarantees (LAU Art. 36 & Ley 12/2023)

### 2.1 Mandatory Legal Fianza (*Fianza Legal Obligatoria*)
Under **LAU Article 36.1**:
- **Vivienda Habitual (Permanent Residential Leases)**: Exactly **1 month of rent** in cash (*una mensualidad de renta en metálico*).
- **Arrendamiento para Uso Distinto del de Vivienda (Seasonal / Commercial / Temporal Leases)**: Exactly **2 months of rent** (*dos mensualidades de renta*).

### 2.2 Additional Guarantee Limit (*Garantía Adicional / Aval*)
Under **LAU Article 36.5** (as amended by RDL 7/2019 and confirmed by Ley 12/2023):
- For residential leases of up to **5 years** (where the landlord is a natural person / *persona física*) or up to **7 years** (where the landlord is a legal entity / *persona jurídica*), the value of the additional guarantee (*garantía adicional*, whether through cash deposit, bank guarantee / *aval bancario*, or personal surety) **CANNOT exceed 2 months' rent** (*no podrá exceder de dos mensualidades de renta*).
- **Total Statutory Move-In Deposit Cap for Vivienda Habitual**:
  $$\text{Max Total Upfront Security} = \text{Legal Fianza (1 month)} + \text{Garantía Adicional (max 2 months)} = \mathbf{3\text{ months' rent}}$$
- **Seasonal Leases (*Contrato de Temporada*) Exception**: The 2-month cap under LAU Art. 36.5 does **not** apply to leases for *uso distinto del de vivienda* (LAU Art. 3), allowing contractual freedom for additional guarantees, though mandatory fianza remains 2 months.

### 2.3 Regional Deposit Registration in Comunitat Valenciana (EVha / Conselleria de Hacienda)
Under **Decreto 333/1995** and **Ley 8/2004 de la Generalitat Valenciana**:
- **Obligation & Entity**: The landlord is legally obligated to register and deposit the mandatory 1-month fianza with the **Dirección General de Tributos y Juego** (Generalitat Valenciana) via:
  - **Modelo 816**: Electronic filing (*vía telemática*).
  - **Modelo 806**: Presential filing (*régimen general presencial*).
- **Statutory Deadline**: **30 calendar days / 1 month** from the date of contract execution.
- **Landlord Penalties for Non-Deposit / Late Filing**:
  - *Extemporaneous voluntary deposit without prior notice*: Surcharges of 5% ($\le 3$ months), 10% (3–6 months), 15% (6–12 months), and 20% ($>12$ months plus legal interest of delay).
  - *Administrative requirement / Infraction*: Fines ranging from **€600 to €3,000** for serious infractions under Ley 8/2004.
- **Direct Impact on Tenants**:
  - Registration is a strict prerequisite for the tenant to apply for the **Valencian Regional IRPF Rental Deduction** (*Deducción autonómica por arrendamiento de vivienda habitual*: 20%–30% of rent paid, up to **€800–€1,100/year**). Landlords refusing to provide the deposit registration certificate (*resguardo de depósito*) violate fiscal and regional statutes.

---

## 3. Real Estate Agency Fees (*Honorarios de Agencia* - Ley 12/2023)

### 3.1 Long-Term Residential Leases (*Vivienda Habitual*)
Under **Ley 12/2023, Disposición Final Primera**, amending **LAU Article 20.1**:
> *"Los gastos de gestión inmobiliaria y los de formalización del contrato serán a cargo del arrendador."*
*(Real estate management fees and contract formalization costs shall be borne by the landlord.)*

- **Universal Application**: Applies to **all** *vivienda habitual* contracts signed on or after **May 26, 2023**, regardless of whether the landlord is an individual (*persona física*) or corporate entity (*persona jurídica*).
- **Statutory Nullity**: Under **LAU Article 6**, any clause requiring the tenant to pay agency fees in a primary residence contract is **null and void** (*nula de pleno derecho*).

### 3.2 Seasonal Leases (*Contrato de Temporada / Uso Distinto*) & Agency Workarounds
- **Seasonal Contract Framework (LAU Art. 3 & Art. 4.3)**:
  - Because *contratos de temporada* fall under *arrendamiento para uso distinto del de vivienda*, LAU Art. 20.1 does not apply.
  - In seasonal rentals, agencies legally charge tenants intermediation fees, typically **1 month's rent + 21% IVA** or **10% of total contract value + 21% IVA**.
- **Fraudulent Market Practices (*Fraude de Ley*)**:
  - Some agencies attempt to disguise long-term leases as "11-month seasonal contracts" or invoice separate fees labeled as "Tenant Advice Service" (*servicio de asesoramiento / personal shopper*) or "Administrative Management Fees" (*gastos de gestión administrativa*).
  - **Legal Reality**: Under Spanish Supreme Court jurisprudence and Civil Code Art. 6.4, the nature of the lease is determined by the **actual intent and primary residence reality**, not contract nomenclature. If a tenant has no other primary home and resides continuously in the property, courts reclassify the contract as *vivienda habitual* (with full 5/7-year statutory renewals under LAU Art. 9) and order the refund of illegally collected agency fees.

---

## 4. Tenant Solvency Verification & Seguro de Impago

Top Spanish default insurers (**ARAG, Caser, Mutua de Propietarios, DAS**) conduct mandatory underwriting viability studies (*estudio de solvencia / scoring*):

### 4.1 Debt-to-Income (DTI) Ratio Standards
- **Standard Threshold**: Monthly rent must not exceed **30% to 35%** of verifiable net monthly earnings:
  $$\text{DTI} = \frac{\text{Monthly Rent}}{\text{Net Monthly Income}} \le 35\% \quad (\text{Strict: } 30\%)$$
- **Upper Tolerance Limit**: Maximum **40%** under exceptional credit profiles (never $>45\%$).
- **Co-Signer / Co-Tenants**: Multiple adult tenants listed on the lease can pool their net incomes.
- **Existing Liabilities**: Pre-existing loans or debt installments ($D_{\text{existing}}$) must be deducted from net income:
  $$\text{Adjusted DTI} = \frac{\text{Monthly Rent} + D_{\text{existing}}}{\text{Gross Net Income}} \le 35\%$$

### 4.2 Document Requirements: Local Spanish vs Foreign / Remote EU Contracts

| Requirement | Local Spanish Employee (*Contrato Indefinido*) | Foreign / EU Remote Contract (e.g., Poland / Warsaw) |
| :--- | :--- | :--- |
| **Identification** | DNI / NIE | Valid Passport + NIE (or EU Registration Certificate - *Certificado de Registro UE / NIE Verde*) |
| **Employment Proof** | Spanish indefinite employment contract (*contrato indefinido*) with probationary period passed ($\ge 6$ months seniority) | Foreign employment contract / B2B contract, with **Sworn Translation (*Traducción Jurada*)** into Spanish (or English for select insurers like ARAG) |
| **Income Proof** | Last 2–3 Spanish monthly payslips (*nóminas*) | Last 3–6 months of **Official Bank Statements** from home bank showing regular monthly payroll/remittance deposits matching invoices/slips |
| **Tax Proof** | Previous year's IRPF (Modelo 100) | Home country tax return (e.g., Polish **PIT-36 / PIT-37** or PIT-36L) + Certificate of Fiscal Residence |
| **Work History** | Official Social Security *Informe de Vida Laboral* | Certificate of employer standing or European A1 certificate (if posted worker) |
| **Credit Screening** | ASNEF, RAI, FIM clean record | ASNEF/Experian check once NIE is issued; proof of clean credit in origin |

*Mitigation Strategy for Warsaw Relocation*: If a foreign tech/remote profile is initially flagged due to lack of local credit history, applicants can provide a solvent Spanish guarantor (*avalista solidario*), offer the statutory 2-month *garantía adicional*, or utilize insurers with automated open-banking cross-border scoring (such as Mutua de Propietarios Digital Scoring / Caser Cross-Border).

---

## 5. Utility Activation & Community Fee Allocations in Valencia

### 5.1 Electricity (*Suministro Eléctrico* - Iberdrola / i-DE)
Regulated under **Real Decreto 1955/2000**:
- **Derechos de Extensión**: **€17.37 per kW** (+ 21% IVA). *(Exempt if reactivated within 3 years of previous disconnection).*
- **Derechos de Acceso**: **€19.70 per kW** (+ 21% IVA).
- **Derechos de Enganche**: **€9.04 flat** (+ 21% IVA).
- **Derechos de Verificación**: **€8.01 flat** (+ 21% IVA) if distributor inspection occurs.
- **Certificado de Instalación Eléctrica (CIE / Boletín)**: Required if supply is new or previous bulletin is $>20$ years old (€100–€200).
- **Cambio de Titularidad (Transfer of Existing Active Supply)**: **€0 (Free)**.

*Standard Power Examples (21% IVA included)*:
- **3.45 kW Full Alta (New / $>3$ yrs)**: $(3.45 \times (17.37 + 19.70) + 9.04) \times 1.21 = \mathbf{€165.73}$
- **4.6 kW Full Alta (New / $>3$ yrs)**: $(4.6 \times (17.37 + 19.70) + 9.04) \times 1.21 = \mathbf{€217.15}$
- **3.45 kW Reactivation ($<3$ yrs)**: $(3.45 \times 19.70 + 9.04) \times 1.21 = \mathbf{€93.18}$

### 5.2 Water (*Suministro de Agua* - EMIVASA / Global Omnium)
- **Derechos de Acometida / Enganche**: €50–€150 (existing branch) or €200–€400 (new branch).
- **Tasa de Alta / Gestión Administrativa**: €50–€100.
- **Fianza / Depósito de Garantía**: €100–€200 (statutory guarantee deposit, refundable at lease end).
- **Contador (Meter install/inspection)**: €30–€50 inspection, or €100–€200 new meter.
- **Cambio de Titularidad**: **€0 (Free)** via EMIVASA virtual office.
- **Typical Total for Reactivation**: **€180–€350**.

### 5.3 Natural Gas (*Gas Natural* - Nedgia / Naturgy)
- **Derechos de Alta (Comunitat Valenciana)**: **€75.18** (+ 21% IVA = **€90.97**) for domestic tariffs **RL.1** ($\le 5,000$ kWh/yr) and **RL.2** (5,000–15,000 kWh/yr).
- **Derechos de Acometida (National)**: **€106.34** (+ 21% IVA = **€128.67**). *(Exempt if reactivated within 5 years of cancellation).*
- **Certificado de Instalación Receptora Individual (IRI)**: €100–€180 if bulletin required.
- **Cambio de Titularidad**: **€0 (Free)**.

### 5.4 Community Fees & Property Taxes Allocation (LAU Art. 20)
- **Ordinary Community Fees (*Gastos Ordinarios de Comunidad*)**:
  - Defaults to landlord by law.
  - Can be legally shifted to the tenant **ONLY IF**:
    1. Expressly agreed in writing (*pacto expreso*).
    2. The exact annual amount at the date of contract signing is stated in the contract (*determinación del importe anual*). If omitted, the clause is void and unenforceable.
  - **Statutory Increase Cap (LAU Art. 20.2)**: During the first 5/7 years, annual increases cannot exceed **double** the legal rent update rate.
- **Extraordinary Community Expenses (*Derramas Extraordinarias*)**:
  - Always the sole non-delegable obligation of the landlord under **Ley de Propiedad Horizontal (LPH)** and **LAU Art. 21.1** (structural conservation, facade restoration, elevator replacement). Passing derramas to residential tenants is strictly prohibited.
- **IBI (Property Tax) & Tasa de Basuras (Waste Tax)**:
  - Can be passed to tenant if expressly stipulated in writing (Supreme Court Ruling **STS 1637/2025** confirms specific initial amounts do not need to be written into the contract for individualizable taxes like IBI).

---

## 6. Mathematical Models for Calculator Implementation

### 6.1 Move-In Runway / Capital Requirement Model
$$\mathbf{C_{\text{move-in}}} = M_{\text{rent}} + F_{\text{fianza}} + G_{\text{garantía}} + H_{\text{agencia}} + U_{\text{utilities}} + B_{\text{buffer}}$$

Where:
- $M_{\text{rent}}$: First month's rent paid in advance.
- $F_{\text{fianza}} = \begin{cases} 1 \times M_{\text{rent}} & \text{if lease is } \texttt{vivienda\_habitual} \\ 2 \times M_{\text{rent}} & \text{if lease is } \texttt{temporal\_seasonal} \end{cases}$
- $G_{\text{garantía}} \in [0, 2 \times M_{\text{rent}}]$ (strictly capped at $2 \times M_{\text{rent}}$ for *vivienda habitual* under LAU Art. 36.5).
- $H_{\text{agencia}} = \begin{cases} 0 & \text{if } \texttt{vivienda\_habitual} \text{ (Ley 12/2023 Art. 20.1)} \\ (1 \times M_{\text{rent}}) \times 1.21 & \text{if } \texttt{temporal\_seasonal} \end{cases}$
- $U_{\text{utilities}} = U_{\text{elec}} + U_{\text{water}} + U_{\text{gas}}$ (only if new activation / reactivation required; €0 for simple *cambio de titularidad*).
- $B_{\text{buffer}}$: Contingency reserve buffer.

### 6.2 Solvency & Affordability Models
1. **Net Monthly Household Income**:
   $$I_{\text{net}} = \sum_{i=1}^{n} I_{\text{tenant}_i} - D_{\text{existing}}$$
2. **Actual Effort / Solvency Ratio**:
   $$R_{\text{effort}} = \frac{M_{\text{rent}}}{I_{\text{net}}}$$
3. **Maximum Allowed Monthly Rent (at 35% DTI cap)**:
   $$M_{\text{rent\_max}} = I_{\text{net}} \times 0.35$$
4. **Minimum Required Net Monthly Income for Target Rent**:
   $$I_{\text{net\_min}} = \frac{M_{\text{rent}}}{0.35} \approx M_{\text{rent}} \times 2.857$$

---

## 7. Primary Legal Sources & Official Citations

1. **BOE-A-1994-26003**: *Ley 29/1994, de 24 de noviembre, de Arrendamientos Urbanos (LAU)* (Arts. 2, 3, 6, 9, 20, 36).
2. **BOE-A-2019-3108**: *Real Decreto-ley 7/2019, de 1 de marzo, de medidas urgentes en materia de vivienda y alquiler*.
3. **BOE-A-2023-12203**: *Ley 12/2023, de 24 de mayo, por el derecho a la vivienda* (Disposición final primera: modificación del art. 20.1 LAU).
4. **DOGV Núm. 2623**: *Decreto 333/1995, de 3 de noviembre, del Gobierno Valenciano, regulador del régimen de fianzas por arrendamiento de fincas urbanas*.
5. **DOGV Núm. 4867**: *Ley 8/2004, de 20 de octubre, de la Vivienda de la Comunidad Valenciana* (Régimen sancionador de fianzas).
6. **BOE-A-2000-24019**: *Real Decreto 1955/2000, de 1 de diciembre, regulación del suministro de energía eléctrica (Derechos de acometida, extensión y enganche)*.
7. **Resoluciones CNMC & Orden ITC/3519/2009**: *Precios y derechos de acometida y alta de gas natural en la Comunitat Valenciana*.
8. **Tribunal Supremo (Sala 1ª de lo Civil)**: *Sentencia STS 1637/2025, de 17 de noviembre de 2025 (Doctrina sobre individualización y repercusión de IBI y cuotas comunitarias en arrendamientos urbanos)*.
