# 29.1: DGT Vehicle Matriculation Submission Package & ITV Scheduler

**What to build:**
An interactive 8-step vehicle matriculation manager executing Ley 38/1992 Art. 66.1.d 100% tax exemption (€2,730 potential tax saved on Volvo V60), managing ITV inspection scheduling, IVTM road tax filing (Valencia Ayuntamiento Modelo A601), Agencia Tributaria Modelo 06 submission, DGT Tasa 1.1 plate assignment, and Polish deregistration pack.

**Blocked by:**
Ticket 28.1: Cita Previa Assistant & Padrón / EX-18 Dossier Generator

**Status:**
ready-for-agent

- [ ] Interactive 8-step progress tracker with persistent state in SQLite/LibSQL.
- [ ] 60-day statutory countdown timer from Empadronamiento date for Modelo 06 tax exemption.
- [ ] IVTM municipal road tax quarterly pro-rata calculation based on Fiscal Horsepower (CVF).
- [ ] Step-by-step document requirements, fee ledgers, and direct links to DGT/AEAT portals.
- [ ] Comprehensive A4 printable DGT Matriculation Master Package.
- [ ] 100% unit test coverage for matriculation calculators.
