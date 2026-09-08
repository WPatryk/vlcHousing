# 33.1: Global Command Palette (`Cmd+K` / `Ctrl+K`) & Universal Relocation Search

**What to build:**
A fast, accessible global command palette modal triggered by `Cmd+K` / `Ctrl+K` or a search button in `HeaderHUD.tsx`, enabling instant keyboard-driven search and navigation across the entire relocation dataset.

1. **Multi-Domain Search Indexer (`src/lib/search/command_palette_index.ts`)**:
   - Indexes properties (title, neighborhood, price, status), cargo boxes (box #, item name, tracking number), timeline milestones & tasks, and statutory dossier print views.
   - Fuzzy/substring matching across both English and Polish keywords.
2. **Command Palette UI Component (`src/components/layout/CommandPaletteModal.tsx`)**:
   - Keyboard navigation (Up/Down arrow keys, Enter to navigate, Escape to dismiss).
   - Grouped search results with category icons (`Home`, `Package`, `Calendar`, `FileText`, `Sparkles`).
   - Quick action shortcuts (e.g., jump to workspace 1–9, open Settings, trigger Master Dossier, switch language).
3. **HeaderHUD Search Trigger & Global Keybindings**:
   - Keyboard listener for `Meta+k` / `Ctrl+k` and `/` key.
   - Quick search button in `HeaderHUD.tsx`.
4. **100% Unit Test Coverage**:
   - Unit tests in `src/lib/search/command_palette.test.ts` validating index search accuracy, partner filtering, and fuzzy scoring.

**Blocked by:**
None

**Status:**
ready-for-agent

- [ ] Search indexing engine in `src/lib/search/command_palette_index.ts`.
- [ ] Keyboard-navigable command palette modal `src/components/layout/CommandPaletteModal.tsx`.
- [ ] Global shortcut handler (`Cmd+K` / `Ctrl+K`) and trigger button in `HeaderHUD.tsx`.
- [ ] Full bilingual support in `src/lib/i18n/translations.ts`.
- [ ] 100% unit test coverage for indexing and search scoring in Vitest.
