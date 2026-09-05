# 29.2: Spanish Banking & SEPA Direct Debit Migration Utility

**What to build:**
A utility migration manager coordinating the transfer of recurring bills to the new Spanish IBAN (Iberdrola/Endesa electric, Aguas de Valencia water, Digi/Movistar fiber internet, community fees, and landlord fianza routing), generating formal Spanish SEPA direct debit authorization mandates (*Orden de Domiciliación de Adeudo Directo SEPA*).

**Blocked by:**
Ticket 28.1: Cita Previa Assistant & Padrón / EX-18 Dossier Generator

**Status:**
ready-for-agent

- [ ] Spanish IBAN validation with bank identifier lookup (BBVA, Santander, Sabadell, CaixaBank).
- [ ] Checklist of essential Spanish utilities with estimated monthly budgets.
- [ ] High-fidelity printable A4 Spanish SEPA Direct Debit Mandate form ready for utility submission.
- [ ] Full unit test suite passing for IBAN modulo-97 checksums and recurring expense forecasts.
