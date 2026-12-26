import { STORAGE_KEYS } from '@/constants/storage';
import { getCategoryBreakdown } from '@/features/analytics/utils/analyticsCalculations';
import { calculateMonthMetrics } from '@/features/budget/utils/budgetCalculations';
import { formatINR, formatINRPlain, parseNonNegativeRupeeAmount } from '@/utils/currency';
import {
  formatExpenseDate,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayDateStr,
  getYesterdayDateStr,
  shiftMonthKey,
} from '@/utils/date';

export const STORAGE_KEY = STORAGE_KEYS.MONTHLY_BUDGET;

export const DEFAULT_STATE = {
  profile: { name: '' },
  settings: {
    salary: 0,
    savingsTarget: 0,
  },
  monthlySettings: {},
  categories: ['Food', 'Transport', 'Bills', 'Shopping', 'Other'],
  expenses: [],
};

export const MAX_NAME_LENGTH = 30;

function parseMonthlySettings(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object') return result;
  for (const [monthKey, value] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;
    result[monthKey] = {
      salary: parseNonNegativeRupeeAmount(value?.salary),
      savingsTarget: parseNonNegativeRupeeAmount(value?.savingsTarget),
    };
  }
  return result;
}

export function loadBudgetState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    const parsedSalary = Number(parsed?.settings?.salary);
    const parsedTarget = Number(parsed?.settings?.savingsTarget);
    const rawExpenses = Array.isArray(parsed?.expenses) ? parsed.expenses : [];

    const rawName = parsed?.profile?.name;

    return {
      profile: {
        name: typeof rawName === 'string' ? rawName.trim().slice(0, MAX_NAME_LENGTH) : '',
      },
      monthlySettings: parseMonthlySettings(parsed?.monthlySettings),
      settings: {
        salary:
          Number.isFinite(parsedSalary) && parsedSalary >= 0
            ? Math.round(parsedSalary)
            : DEFAULT_STATE.settings.salary,
        savingsTarget:
          Number.isFinite(parsedTarget) && parsedTarget >= 0
            ? Math.round(parsedTarget)
            : DEFAULT_STATE.settings.savingsTarget,
      },
      categories:
        Array.isArray(parsed?.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_STATE.categories,
      expenses: rawExpenses.map((e, idx) => {
        const dateStr = typeof e?.date === 'string' && e.date ? e.date : getTodayDateStr();
        return {
          ...e,
          id: e?.id ? String(e.id) : `exp_migrated_${idx}_${Date.now()}`,
          category: typeof e?.category === 'string' && e.category ? e.category : 'Other',
          note: typeof e?.note === 'string' ? e.note : '',
          amount: parseNonNegativeRupeeAmount(e?.amount),
          date: dateStr,
          monthKey:
            typeof e?.monthKey === 'string' && /^\d{4}-\d{2}$/.test(e.monthKey)
              ? e.monthKey
              : dateStr.slice(0, 7),
        };
      }),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

/** Removes everything the app has saved on this device. */
export function eraseAllData() {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore if storage is unavailable
  }
}

export function saveBudgetState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export {
  calculateMonthMetrics,
  formatExpenseDate,
  formatINR,
  formatINRPlain,
  formatMonthLabel,
  getCategoryBreakdown,
  getCurrentMonthKey,
  getTodayDateStr,
  getYesterdayDateStr,
  shiftMonthKey,
};
