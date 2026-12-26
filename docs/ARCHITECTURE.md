# PaisaEvide? — Architecture Guide

## Overview

PaisaEvide? is a local-first React 18 + Vite + Tailwind CSS application for monthly Indian Rupee (`₹`) budgeting, featuring the animated 3D Malayali mascot **Thankan Chettan (തങ്കൻ ചേട്ടൻ)** (`public/models/thankan-chettan.glb`, rendered with Three.js).

---

## Folder Structure

```text
├── docs/                           # Audit, architecture, and optimization documentation
├── public/                         # Static files served at web root (stable URLs)
│   ├── icons/                      # Favicon, Apple Touch Icon, and PWA icons (192/512)
│   ├── models/                     # Runtime-loaded GLB 3D mascot
│   ├── manifest.json               # PWA web app manifest
│   └── og-image.png                # 1080x1080 social preview image
├── references/                     # Development-only 2D character sheets & Blender guide (excluded from dist/)
├── scripts/
│   ├── blender/                    # Blender 4.x/5.x procedural mascot generator
│   ├── run-blender.mjs             # Cross-platform Blender CLI resolver (checks D:\Game\Blender\blender.exe)
│   └── verify-glb.mjs              # glTF 2.0 binary inspector (size, meshes, animations, morphs)
└── src/
    ├── assets/
    │   └── branding/               # Source branding artwork (not served as public URL)
    ├── components/
    │   ├── common/                 # Reusable domain-agnostic UI primitives (CategoryIcon)
    │   ├── layout/                 # Shared navigation & header chrome (TopHeader, BottomNav)
    │   └── ui/                     # Accessible generic UI primitives (BottomSheet, Toast)
    ├── constants/                  # Storage keys & shared constants (storage.js)
    ├── features/                   # Feature-sliced modules
    │   ├── analytics/              # Proportional glassmorphic bubble breakdown + analyticsCalculations
    │   ├── budget/                 # QuickEditModal + useBudgetStore + budgetCalculations
    │   ├── dashboard/              # BudgetHome + HeroBalanceCard
    │   ├── expenses/               # ExpenseSheet, ExpenseSheetMascot, CategorySelector, DateQuickPicker, ExpenseRow, expenseUtils
    │   ├── history/                # HistoryView with category filter pills
    │   ├── mascot/                 # MascotStage, UncleModel, mascotEngine, loadMascot, SpeechBubble, useMascotAnimator, expenseProjection, expenseDialogueEngine, dialogueEngine
    │   ├── onboarding/             # OnboardingView: ChatStep (name, salary), SavingsStep, then the profile. QuickSetup for people with data but no name
    │   ├── settings/               # ProfileView (list), CategoryManager, SavedMonths
    │   └── splash/                 # Red curtain splash (SplashScreen, useSplashSequence, splashFrequency, splashTimings)
    ├── hooks/                      # App-level hooks (useTheme, useToast, useVisualViewport)
    ├── styles/                     # Global stylesheet & Tailwind layers (index.css)
    ├── utils/                      # Shared pure utilities (currency.js, date.js, budget.js storage)
    ├── App.jsx                     # Root application shell
    └── main.jsx                    # ReactDOM entry point & ErrorBoundary
```

---

## Key Conventions

### Import Aliases
- Use `@/` (mapped to `src/` in `vite.config.js` and `jsconfig.json`) for all internal imports (e.g., `@/utils/budget`, `@/features/mascot/MascotStage`).

### Asset Strategy
- **Stable Public URLs (`public/`)**: Favicons, PWA icons, `manifest.json`, `og-image.png`, and `models/thankan-chettan.glb` loaded via `fetch`/`GLTFLoader` at runtime.
- **Bundled Source Assets (`src/assets/`)**: Branding assets intended for module imports.
- **Dev-Only References (`references/`)**: Heavy PNG turnaround/expression sheets kept outside `public/` so they are not deployed to Vercel.

### Data Persistence (`localStorage`)
All keys are centralized in `src/constants/storage.js` (`STORAGE_KEYS`):
- `monthly_budget_v1`: `{ profile: { name }, settings, monthlySettings, categories, expenses }`
  - `settings` (`{ salary, savingsTarget }`) is the base for every month. `monthlySettings` holds changes keyed by month (`'2026-12'`). A month uses the latest change made in or before it, so a raise never rewrites past months. Read and write through `monthlySettings.js`, never directly.
  - `profile`, `monthlySettings` are optional when loading, so data saved by older versions still works.
- `budget_theme_v1`: `'light' | 'dark'`
- `paisaevide_sarcasm_v1`: `'true' | 'false'`

---

## Project-Scoped Agent Skills (`.agents/skills/`)

| Skill | Activation Conditions | Responsibility |
| :--- | :--- | :--- |
| `paisaevide-development` | General app development, refactoring, optimization phases, architecture or UI work | Enforces feature-based structure, `@/` alias, `localStorage` data integrity, UI/branding preservation, and Git rules |
| `paisaevide-mascot` | Work on the 3D mascot, `build_mascot_v2.py`/`rig_mascot_v2.py`, GLB, Three.js (`UncleModel`/`MascotStage`), animations, morphs, or dialogue | Enforces character identity, Blender source-of-truth workflow, animation/morph contracts, and Three.js disposal/performance rules |
| `img2threejs` (`v2.5.0`) | Explicit new 3D reconstruction or procedural geometry tasks only | Upstream procedural/3D reconstruction skill (Apache-2.0); not used for React integration or to replace the GLB pipeline |

- **Character Maintenance Workflow**: Geometry and animation changes go through `scripts/blender/build_mascot_v2.py` → `scripts/blender/rig_mascot_v2.py` (run each with `blender --background --python <script>`) → `npm run mascot:verify` (`<= 2 MB` budget). Do not regenerate the GLB during React-only or Three.js-only refactoring.
- **Future Optimization Phases**: All Phase 03+ work must follow `paisaevide-development` (and `paisaevide-mascot` when touching `src/features/mascot/`).
