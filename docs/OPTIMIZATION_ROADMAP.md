# PaisaEvide? — Optimization Roadmap

## Completed Phases

### Phase 01 — Codebase Audit, Cleanup & Restructuring (Completed)
- Feature-based folder structure under `src/features/`, `src/components/`, `src/constants/`, `src/styles/`, `src/utils/`.
- Moved `references/` outside `public/`, organized `public/icons/`, configured `@/` alias, and removed dead CSS/caches.

### Phase 01.1 — Project Skill Installation & Configuration (Completed)
- Configured project-scoped Antigravity skills under `.agents/skills/`:
  - `paisaevide-development`
  - `paisaevide-mascot` (with `CHARACTER.md`, `ANIMATIONS.md`, `PERFORMANCE.md`)
  - `img2threejs` (`v2.5.0`, Apache-2.0)
- Updated `README.md` and `docs/ARCHITECTURE.md` with skill activation conditions and mascot maintenance workflows.

### Phase 02 — Component Architecture, Reusability & Code Refactoring (Completed)
- Extracted reusable `src/components/ui/BottomSheet.jsx` with `Escape` dismissal, `Tab` focus trapping, focus restoration, and scroll lock.
- Extracted `src/features/expenses/components/ExpenseRow.jsx` (semantic `<button>` rows) and `src/features/expenses/utils/expenseUtils.js` (`sortExpensesDesc`, `filterExpensesByCategory`, `sumExpenses`).
- Refactored `ExpenseSheet.jsx`, `QuickEditModal.jsx`, `BudgetHome.jsx`, `HistoryView.jsx`, and `BudgetSetup.jsx` into focused sub-components (`CategorySelector.jsx`, `DateQuickPicker.jsx`, `HeroBalanceCard.jsx`, `CategoryManagerCard.jsx`, `SavedMonthsCard.jsx`), including orphaned category handling.

### Phase 03 — State Management, Custom Hooks & Application Architecture (Completed)
- Extracted `src/features/budget/hooks/useBudgetStore.js`, `src/hooks/useTheme.js`, `src/hooks/useToast.js`, and `src/components/ui/Toast.jsx`, reducing `src/App.jsx` from `286` to `184` lines.

### Phase 04 — Business Logic, Financial Calculations & Utility Optimization (Completed)
- Separated pure calculation, formatting, and date logic into `src/utils/currency.js`, `src/utils/date.js`, `src/features/budget/utils/budgetCalculations.js`, `src/features/analytics/utils/analyticsCalculations.js`, `src/features/expenses/utils/expenseUtils.js`, and `src/features/mascot/utils/mascotMood.js`.
- Documented all formulas and open financial decisions in `docs/FINANCIAL_RULES.md` and verified 20 deterministic edge cases.

---

## Upcoming: Phase 05 — Storage Resilience, Three.js Optimization & Bundle Splitting

### 1. Bundle & Performance Optimizations (High Impact)
- **Code-split Three.js (`UncleModel.jsx`)**: Load `UncleModel` via `React.lazy` + `Suspense` inside `MascotStage.jsx` (and/or configure `manualChunks` in `vite.config.js`) to drop the initial JS bundle from `864 KB` to under `250 KB`.
- **Three.js GPU Resource Disposal**: Traverse the loaded `gltf.scene` on unmount in `UncleModel.jsx` to dispose geometries, materials, and textures, and attach `webglcontextlost` / `webglcontextrestored` listeners.
- **Visibility & Motion**: Pause `requestAnimationFrame` when `document.hidden` is true and respect `prefers-reduced-motion`.

### 2. Data Resilience & Polish (Medium Impact)
- **Cross-Tab Storage Sync**: Listen to `window.addEventListener('storage', ...)` for `monthly_budget_v1` in `useBudgetStore.js`.
- **JSON Backup / Restore**: Add Export / Import JSON buttons in `BudgetSetup.jsx` so users can back up `monthly_budget_v1`.
- **Consolidate Icon Systems**: Standardize on `lucide-react` across headers/navigation so Google Fonts `Material Symbols Outlined` is no longer needed.
