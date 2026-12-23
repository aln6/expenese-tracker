# PaisaEvide? — Financial Rules & Calculation Specification

**Status:** Phase 04 Baseline (preserved without business-rule changes)

---

## 1. Core Formulas (`src/features/budget/utils/budgetCalculations.js`)

| Metric | Formula | Rounding / Clamping |
| :--- | :--- | :--- |
| `totalSpent` | `sum(expenses in selected monthKey)` | Whole rupees (`Math.round` on entry/load) |
| `moneyLeft` | `salary - totalSpent` | Exact difference (can be negative) |
| `percentSpent` | `salary > 0 ? Math.round((totalSpent / salary) * 100) : (totalSpent > 0 ? 100 : 0)` | Clamped to `[0, 100]` |
| `daysRemaining` | Current month: `daysInMonth - today + 1`; Future month: `daysInMonth`; Past month: `0` | Minimum `1` on current month |
| `spendableForTarget` | `salary - savingsTarget - totalSpent` | Exact difference |
| `isOverBudget` | `moneyLeft < savingsTarget` | Boolean |
| `shortfall` | `isOverBudget ? savingsTarget - moneyLeft : 0` | Non-negative |
| `safeDailySpend` | `!isOverBudget && daysRemaining > 0 && spendableForTarget >= 0 ? Math.floor(spendableForTarget / daysRemaining) : 0` | Floored to whole rupees |

---

## 2. Currency & Date Conventions
- **Currency (`src/utils/currency.js`)**: Whole Indian Rupees (`₹`), formatted with `Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })`. Negative balances display as `-₹1,500`. Invalid/non-finite inputs (`NaN`, `Infinity`) resolve to `0`.
- **Dates (`src/utils/date.js`)**: Local calendar semantics (`YYYY-MM-DD` for expense dates, `YYYY-MM` for `monthKey`), avoiding UTC day-shift bugs. Leap-year February (`29` days) and non-leap February (`28` days) are handled by `new Date(year, month, 0).getDate()`.

---

## 3. Analytics & Mascot Mood Rules
- **Category Breakdown (`src/features/analytics/utils/analyticsCalculations.js`)**: Aggregates per-category totals and counts, sorted descending by total. Percentage is `total > 0 ? Math.round((item.total / total) * 100) : 0` (never `NaN`/`Infinity`).
- **Mascot Mood (`src/features/mascot/utils/mascotMood.js`)**:
  1. `isOverBudget` → `mood_shocked`
  2. `percentSpent >= 55` → `mood_judging`
  3. `totalSpent === 0` → `mood_payday`
  4. Otherwise → `mood_saved`

---

## 4. Open Financial Decisions (Requiring Explicit Approval)

1. **Global Salary & Savings Target**: `settings.salary` and `settings.savingsTarget` apply globally across all months; editing them retroactively recalculates historical month summaries.
2. **Whole-Rupee Rounding**: Inputs are rounded via `Math.round`, dropping paise decimals if entered.
3. **Percentage Clamping**: `percentSpent` is clamped to `100%` even when `totalSpent > salary`.
4. **Midnight Rollover**: `daysRemaining` is evaluated at render time (`new Date()`); an app left open past midnight does not auto-recalculate until a re-render or reload.
5. **Deleted Categories**: Deleting a category in Settings preserves historical expenses with that category name; `CategorySelector` renders it as a temporary pill when editing.
