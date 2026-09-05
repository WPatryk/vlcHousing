# 32.1: Spanish Banking & SEPA Direct Debit Migration Utility

**What to build:**
A utility migration manager coordinating the transfer of recurring bills to the new Spanish IBAN (Iberdrola/Endesa electric, Aguas de Valencia water, Digi/Movistar fiber internet, community fees, and landlord fianza routing), generating formal Spanish SEPA direct debit authorization mandates (*Orden de Domiciliación de Adeudo Directo SEPA*).

**Blocked by:**
Ticket #30.3

**Status:**
ready-for-agent

- [ ] Spanish IBAN validation with modulo-97 checksum validator and bank identifier lookup (BBVA, Santander, Sabadell, CaixaBank).
- [ ] Interactive utility checklist with estimated monthly recurring totals.
- [ ] High-fidelity A4 printable Spanish SEPA Direct Debit Mandate form (*Orden de Domiciliación de Adeudo Directo SEPA*).
- [ ] 100% unit test coverage for IBAN validation and mandate generation.
