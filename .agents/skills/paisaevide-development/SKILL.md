---
name: paisaevide-development
description: >-
  Project development standards for PaisaEvide?: feature-based React/Vite/Tailwind
  architecture, financial data integrity (localStorage), UI/branding preservation,
  and safe refactoring workflow.
---

# PaisaEvide? Development Skill

Use this skill during general application development, refactoring, architecture changes, feature implementation, and performance optimization in `d:\Projects\expense-tracker`.

## 1. Architecture
- Maintain the feature-based directory structure:
  - `src/features/<feature>/` for feature-specific components, hooks, and utilities (`dashboard`, `expenses`, `budget`, `analytics`, `history`, `mascot`, `settings`).
  - `src/components/ui/` for generic reusable UI primitives (e.g., `BottomSheet.jsx`).
  - `src/components/common/` for shared domain-agnostic components (`CategoryIcon.jsx`).
  - `src/components/layout/` for app-wide chrome (`TopHeader.jsx`, `BottomNav.jsx`).
  - `src/assets/` for imported source assets (`branding/logo.svg`).
  - `public/` only for assets requiring stable public URLs (`icons/`, `models/thankan-chettan.glb`, `og-image.png`, `manifest.json`).
  - `references/` (outside `public/`) for development-only character sheets and reference guides.
- Always use the `@/` import alias (`src/`).
- Avoid empty directories, circular dependencies, and unnecessary abstraction.

## 2. Code Quality
- Prefer small, focused components separating presentation, business logic, and persistence.
- Eliminate duplicated JSX and business logic; avoid premature `React.memo`/`useMemo`/`useCallback`.
- Clean up `useEffect` timers, listeners, and animation frames on unmount.
- Preserve immutable React state updates and keep the existing JavaScript + JSX stack unless a migration is explicitly approved.
- Do not introduce new dependencies without approval.

## 3. Financial Data Integrity
- Preserve existing `localStorage` keys (`src/constants/storage.js`):
  - `monthly_budget_v1`
  - `budget_theme_v1`
  - `paisaevide_sarcasm_v1`
- Never silently discard user expenses, custom categories, or budget settings.
- Do not change financial calculation formulas (`calculateMonthMetrics` in `src/features/budget/utils/budgetCalculations.js`) during unrelated refactoring; require explicit approval for business-rule changes.
- Keep pure currency (`src/utils/currency.js`), date (`src/utils/date.js`), expense (`src/features/expenses/utils/expenseUtils.js`), analytics (`src/features/analytics/utils/analyticsCalculations.js`), and budget (`src/features/budget/utils/budgetCalculations.js`) calculations separate from presentation and `localStorage` (`src/utils/budget.js`).
- Never let a payload overwrite a generated expense `id`; every expense must have a unique one.
- Handle invalid, missing, or private-mode `localStorage` safely.

## 4. UI & Branding
- Preserve the warm crimson-to-amber glassmorphic fintech theme (`#5A0B05` → `#B8220B` → `#F37021`), `#FFFFFF` lower panels, light/dark modes, and responsive mobile-first (`max-w-md`) layout.
- Preserve the PaisaEvide? Malayali uncle mascot personality and interactions.
- Do not introduce a new design system or redesign without explicit approval.

## 5. Development Workflow
Before implementing any task:
1. Read `docs/CODEBASE_AUDIT.md`, `docs/ARCHITECTURE.md`, and `docs/OPTIMIZATION_ROADMAP.md`.
2. Inspect the actual source files rather than relying solely on documentation.
3. Identify affected modules and establish the current baseline (`npm run build`, `npm run mascot:verify`).
4. Implement only the approved scope.
5. Verify affected functionality and update relevant documentation.
6. Report changes, verification scope, limitations, and remaining issues honestly.

## 6. Git Rules
- Preserve existing uncommitted changes.
- Never reset or discard user changes.
- Never automatically commit or push unless explicitly requested.
- Do not modify unrelated files.
