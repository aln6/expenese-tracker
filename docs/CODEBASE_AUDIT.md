# PaisaEvide? — Codebase Audit (Phase 01 Baseline)

**Audit Date:** 2026-12-23  
**Scope:** Full read-only technical audit and baseline before restructuring.

---

## 1. Technology Stack & Dependencies

- **Runtime:** React `18.3.1`, React DOM `18.3.1`
- **3D Rendering:** Three.js (`three` `^0.183.2` / installed via `npm install three`, `GLTFLoader`)
- **Icons:** `lucide-react` `^1.96.0` + Google Fonts `Material Symbols Outlined`
- **Styling:** Tailwind CSS `3.4.17`, PostCSS `8.4.49`, Autoprefixer `10.4.20`
- **Build Tool:** Vite `7.3.8` (`@vitejs/plugin-react` `^4.3.4`)
- **Asset Pipeline:** Blender 5.3.1 (`scripts/blender/build_mascot.py`), `scripts/run-blender.mjs`, `scripts/verify-glb.mjs`

All packages in `package.json` are actively used; no unused npm dependencies were found.

---

## 2. Baseline Metrics (Before Restructuring)

### Production Build (`npm run build`)
- `dist/index.html`: `2.50 kB` (`0.97 kB` gzip)
- `dist/assets/index-CkuUTmQj.css`: `34.33 kB` (`6.73 kB` gzip)
- `dist/assets/index-Bl4BlxkW.js`: `864.97 kB` (`229.56 kB` gzip)
- **Warning:** Vite emitted a chunk-size warning (`> 500 kB`) because `three` and `GLTFLoader` are statically imported in the main bundle.

### Significant Assets
- `public/models/paisaevide-uncle.glb`: `460.3 KB` (`0.45 MB`, 50 meshes, 5 animations, 5 morph targets — updated after bone-parenting, NLA rest-pose, and camera framing fix)
- `public/references/character-expression.png`: `5.33 MB` *(copied into `dist/references/` unnecessarily)*
- `public/references/character-sheet.png`: `4.44 MB` *(copied into `dist/references/` unnecessarily)*
- `public/logo.png`: `365.8 KB` *(source mark, not referenced by `index.html` or `manifest.json`)*
- `public/og-image.png`: `116.5 KB` (`1080x1080` RGB)

---

## 3. Component Hierarchy & Responsibilities

- `src/main.jsx`: Mounts `<App />` inside `ErrorBoundary`.
- `src/App.jsx` (285 lines): Central state hub (`budgetState`, `selectedMonthKey`, `activeTab`, `sheetOpen`, `editingExpense`, `quickEditField`, `toastMessage`, `mascotEntranceSignal`, `isDark`), persistence effects, CRUD handlers, and screen switching.
- `src/components/BudgetHome.jsx`: Crimson-to-amber hero card, quick action pills, and top 5 recent expenses.
- `src/components/AnalyticsView.jsx`: Proportional glassmorphic category bubbles and 2-column expense grid.
- `src/components/HistoryView.jsx`: Category filter pills and full monthly transaction list.
- `src/components/BudgetSetup.jsx`: Monthly salary/savings target inputs, Mallu Sarcasm Mode toggle, custom categories, saved months list, and month reset.
- `src/components/ExpenseSheet.jsx` & `src/components/QuickEditModal.jsx`: Bottom-sheet modals for expense CRUD and budget target edits.
- `src/components/MascotStage.jsx` & `src/components/UncleModel.jsx`: 3D mascot stage, speech bubble, Three.js scene, and animation/morph loop.
- `src/components/TopHeader.jsx`, `src/components/BottomNav.jsx`, `src/components/CategoryIcon.jsx`: Navigation and shared icon primitives.

---

## 4. Identified Problems

### Architecture & Organization
1. **Flat `src/components/` folder**: Feature-specific views, modals, 3D mascot components, and shared layout primitives are all mixed together.
2. **Oversized `App.jsx`**: Holds all application state, business handlers, toast lifecycle, and theme persistence in one file.
3. **Misplaced development assets**: `public/references/` (~9.76 MB) is served as static public assets in production builds.
4. **Python bytecode in repo**: `scripts/blender/__pycache__/build_mascot.cpython-310.pyc` is present and not ignored in `.gitignore`.
5. **Unstructured `public/` icons**: `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, and `icon-512.png` sit at `public/` root instead of `public/icons/`.

### Duplicated & Unused Code
1. **Duplicated expense row UI**: `BudgetHome.jsx` and `HistoryView.jsx` duplicate expense row markup and date/id sorting logic.
2. **Duplicated bottom-sheet shell**: `ExpenseSheet.jsx` and `QuickEditModal.jsx` duplicate the backdrop, drag handle, and close header.
3. **Unused CSS & metadata**: `.hero-mesh` and `.font-dot` in `src/index.css` are dead CSS; `getCategoryMeta` / `KNOWN_CATEGORY_META` emoji fields in `src/utils/budget.js` are unused after switching to `CategoryIcon.jsx`.
4. **Dual icon systems**: Both `Material Symbols Outlined` (Google Fonts) and `lucide-react` are loaded.

### Performance & Maintainability
1. **Eager Three.js bundle**: Static import of `three` bloats the main JS chunk to `864.97 KB`.
2. **Three.js resource cleanup**: `UncleModel.jsx` disposes the renderer on unmount, but does not traverse and dispose geometries/materials or handle `webglcontextlost`.
3. **Accessibility gaps**: Clickable `<li>` expense rows lack `role="button"` / keyboard handlers; modal sheets lack `Escape` key dismissal.
4. **Data backup**: No JSON export/import for `monthly_budget_v1` `localStorage` data.
