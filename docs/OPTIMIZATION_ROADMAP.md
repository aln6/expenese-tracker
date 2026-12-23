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

### Mascot Stabilization — Geometry, Parenting & Camera Repair (Completed)
- Fixed `scripts/blender/build_mascot.py` bone parenting (`parent_set(type="BONE", keep_transform=True)`), `arm_R` → `arm.R` parenting, `strip.extrapolation = "NOTHING"`, neutral rest pose at frame `0`, added `shirt_shoulders` + `eye_white_L`/`R`, and updated `UncleModel.jsx` camera (`FOV = 34`, `position = (0, 0.86, 3.15)`, `lookAt = (0, 0.82, 0)`).
- Updated GLB baseline: `460.3 KB`, `50` meshes, `5` animations, `5` morph targets.

### Thankan Chettan — Full-Body Animated 2D Mascot & Experience Refinement (Completed)
- Renamed mascot to **Thankan Chettan (തങ്കൻ ചേട്ടൻ)** with `thankan-*.webp` (`512×1024`) full-body transparent assets (head to brown leather sandals) and isolated Three.js (`UncleModel.jsx`) out of the active bundle (`index-*.js` reduced to `~213 KB`).
- Implemented `ThankanChettan2D.jsx`, `SpeechBubble.jsx` (Option B theme-adaptive SVG-tail bubble with `w-max max-w-[min(240px,calc(100vw-118px))]`, `Intl.Segmenter` grapheme-safe typewriter, and 6.8s post-type auto-dismiss), and `useMascotAnimator.js` state machine (`hidden`, `entering`, `idle`, `speaking`, `blinking`, `drinking`, `reacting`, `exiting`).
- Built deterministic context-aware dialogue engine (`dialogueContext.js`, `dialogueTemplates.js`, `dialogueEngine.js`) consuming live `calculateMonthMetrics` and interaction events (`app_open`, `tap`, `expense_added`, `expense_edited`, `expense_deleted`, `salary_updated`, `savings_updated`, `month_changed`) with anti-repeat history.
- Anchored Thankan Chettan directly above the `+` button in `BottomNav.jsx` with responsive sizing (`128px–168px` container height), once-per-session 4-stage entrance, modal/keyboard suppression, and `prefers-reduced-motion` support.
- Future additional 2D asset requirements documented: dedicated walking cycle frames for entrance, spectacle-adjustment frames, and subtle head-turn frames.

### Chaya Splash V2 — Stationary Two-Sip Introduction & Session-Instance Lifecycle (Completed)
- Replaced the 5s sliding/FLIP splash with **Chaya Splash V2** (`~2400ms` total): stationary centered Thankan Chettan playing a browser-native transparent animated WebP (`src/assets/splash/chaya-splash.webp`, `9` frames, `loop=1`) with single-glass liquid progression (`100% → 50% → 0%`) and downward-tail `"Chaya kudichittu nokkam!"` speech bubble.
- Removed the once-per-day `paisaevide_splash_last_seen_v1` restriction; splash now runs once per fresh application instance (fresh tab, reload, closed-and-reopened PWA) via in-memory state and never replays on background resume, tab switches, or modal/route changes.
- Added a `1200ms` animation-load timeout falling back to static `thankan-neutral.webp` (`600ms` hold) or direct dashboard reveal if assets fail, keeping `BudgetHome` and `useBudgetStore` initialized in parallel.

### Keyboard-Aware Bottom Sheets & Interactive Expense Mascot (Completed)
- Added `src/hooks/useVisualViewport.js` (`visualViewport.height`, `visualViewport.offsetTop`, `rAF`-batched resize/scroll listeners) and updated `src/components/ui/BottomSheet.jsx` with pinned header, independently scrollable form body, pinned footer, and `topSlot` support.
- Updated `ExpenseSheet.jsx` (`inputMode="decimal"`, pinned Save/Delete footer, note `scrollIntoView`) and `QuickEditModal.jsx` (`scrollable`) so native mobile keyboards never obscure form controls or Save actions.
- Added `ExpenseSheetMascot.jsx`, `expenseProjection.js`, and `expenseDialogueEngine.js` so Thankan Chettan stands on the top-right edge of the expense sheet (`100–116px`), hides cleanly when vertical space is `< 540px`, and reacts with `700ms`-debounced projected financial accuracy (including non-double-counted edits).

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
