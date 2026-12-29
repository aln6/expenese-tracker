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
- Refactored `ExpenseSheet.jsx`, `QuickEditModal.jsx`, `BudgetHome.jsx`, `HistoryView.jsx`, and `ProfileView.jsx` into focused sub-components (`CategorySelector.jsx`, `DateQuickPicker.jsx`, `HeroBalanceCard.jsx`, `CategoryManagerCard.jsx`, `SavedMonthsCard.jsx`), including orphaned category handling.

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

### Thankan Chettan — 3D Mascot Replaces 2D (Completed)
- Replaced the 2D WebP mascot on the home and expense sheet with `public/models/thankan-chettan.glb` (`1.86 MB`, `7` clips, `5` morph targets). The 2D images and `ThankanChettan2D.jsx` were removed.
- After the splash he walks in from the right edge of the window to his spot above the `+` button, turns to face front, and only then opens the dialogue.
- `mascotEngine.js` keeps one WebGL canvas for the app's lifetime and moves it to the highest-priority host (expense sheet > home). It draws at ~30fps, stops with no host, and holds a still pose under `prefers-reduced-motion`.
- Three.js is loaded on demand (`loadMascot.js`); the main bundle stays at `~214 KB`. If WebGL or the model fails, the app carries on with the speech bubble only.

### Red Curtain Splash (Completed)
- The splash fills the screen with the header gradient and shows the logo; the name and tagline rise in once the brand font is ready (`400ms` at most). After `1300ms` (or a tap) the gradient shrinks onto Home's `#home-hero` in `700ms`, fading at the end so the balance shows through, and Thankan Chettan walks in straight away. The 3D model loads behind the splash, which never waits for it.
- `.pe-shell` in `index.html` matches the splash's first frame. Change the two together.

### Rupee-Question Logo & Single Font (Completed)
- New logo: `src/assets/branding/logo.svg` (white and amber, for red backgrounds), repeated inline in the `index.html` loading shell. Sources for the PNGs in `public/icons/` and `public/og-image.png` are in `assets-source/branding/`. Raise the `?v=` numbers in `index.html` and `manifest.json` when they change.
- The whole UI uses DM Sans (`font-sans`, `font-headline`, `font-title`, `font-body` and `font-label` all map to it). JetBrains Mono was removed.

### Onboarding & Profile (Completed)
- New visitors have no default salary. Thankan Chettan asks name and salary, a slider page asks how much to save, then the profile page opens. People with saved data get one page with their numbers filled in and only add a name.
- `ProfileView.jsx` replaces `BudgetSetup.jsx`: a list of name, salary, savings target, categories, saved months (with reset) and sarcasm mode. Each row opens its own sheet. Log out can keep the data (only the name is cleared) or erase everything after a second confirmation. The settings icon is now the person's initial.
- Salary and savings target are saved per month (`src/features/budget/utils/monthlySettings.js`).

### UX Fixes (Completed)
- **Expense IDs**: new expenses were saved with an empty ID, so until a reload, deleting one removed them all and updating one added a copy. Loading also repairs missing or repeated IDs.
- Amounts keep paise. All typed amounts go through `toAmountText` / `formatAmountText` in `src/utils/currency.js`.
- Undo after deleting an expense or resetting a month; a discard check before losing typed details; a check before removing a category; salary and target limits.
- Backup and restore as a file (`src/utils/backup.js`), in the profile and on the first onboarding screen.
- Home says what can be spent in plain words (`describeBalance` in `HeroBalanceCard.jsx`).
- Thankan Chettan greets once and leaves when there is an expense list. Taps go through him to the rows. He returns when asked, or when the budget has just been overspent.
- Interface icons are drawn by `src/components/common/Icon.jsx` (lucide). Don't go back to an icon font: when it fails to load, its icon names show as words.
- `useBackLayer` lets the phone's back button close sheets and pages. `src/sw.js` opens the app offline; `vite.config.js` fills in its file list at build time.

---

## Upcoming: Phase 05 — Storage Resilience, Three.js Optimization & Bundle Splitting

### 1. Bundle & Performance Optimizations (High Impact)
- **Mascot on real phones**: Measure frame rate and load time on low-end Android devices.

### 2. Data Resilience & Polish (Medium Impact)
- **Cross-Tab Storage Sync**: Listen to `window.addEventListener('storage', ...)` for `monthly_budget_v1` in `useBudgetStore.js`.
- **JSON Backup / Restore**: Add Export / Import JSON buttons in `BudgetSetup.jsx` so users can back up `monthly_budget_v1`.
- **Consolidate Icon Systems**: Standardize on `lucide-react` across headers/navigation so Google Fonts `Material Symbols Outlined` is no longer needed.
