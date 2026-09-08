# 33.2: In-App Zoomable A4 Document Previewer & Print Pre-flight Hub

**What to build:**
An interactive, zoomable on-screen A4 document preview modal allowing Patryk and Marlena to visually inspect filled relocation dossiers before triggering system print / PDF export (`window.print()`).

1. **Document Previewer Component (`src/components/export/A4DocumentPreviewModal.tsx`)**:
   - Renders filled A4 documents in an accurate scaled viewport (50%, 75%, 100%, Fit-to-Width) with authentic A4 proportions (210mm x 297mm).
   - Embedded action bar with Zoom in/out, Page navigation, Print now button (`window.print()`), and Close (`Escape`).
2. **Pre-flight Validation & Checklist Drawer**:
   - Visual pre-flight warnings if critical fields are missing (e.g., missing NIE/Passport number, unverified microchip ID, empty landlord NIE, missing signature date).
   - Readiness status badge for the active document.
3. **Integration with All 6+ Statutory Print Views**:
   - Integrates with `MasterDossierModal.tsx`, `SipHealthcareModal.tsx`, `DgtMatriculationModal.tsx`, `SepaMigrationModal.tsx`, `RiviaRegistryModal.tsx`, and `SolvencyDossierModal.tsx`.
4. **100% Unit Test Coverage**:
   - Unit tests in `src/lib/export/document_preview.test.ts` verifying scale calculations, pre-flight data completeness checks, and zoom state transitions.

**Blocked by:**
None

**Status:**
ready-for-agent

- [ ] Zoomable A4 sheet container `src/components/export/A4DocumentPreviewModal.tsx`.
- [ ] Pre-flight data validation rules in `src/lib/export/document_preview_helpers.ts`.
- [ ] Direct preview trigger integration across Master Dossier and individual dossier modals.
- [ ] 100% unit test coverage for preview scaling and pre-flight validation.
