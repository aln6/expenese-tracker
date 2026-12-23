export const STORAGE_KEY = 'monthly_budget_v1';

export const DEFAULT_STATE = {
  settings: {
    salary: 18000,
    savingsTarget: 3000,
  },
  categories: ['Food', 'Transport', 'Bills', 'Shopping', 'Other'],
  expenses: [],
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  const num = Number(value) || 0;
  const absFormatted = inrFormatter.format(Math.round(Math.abs(num)));
  return num < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatINRPlain(value) {
  const num = Number(value) || 0;
  return inrFormatter.format(Math.round(Math.abs(num)));
}

export function getCurrentMonthKey(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayDateStr(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateStr(now = new Date()) {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return getTodayDateStr(yesterday);
}

export function shiftMonthKey(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return getCurrentMonthKey(d);
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || typeof monthKey !== 'string' || !monthKey.includes('-')) return '';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatExpenseDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string' || !dateStr.includes('-')) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function loadBudgetState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    const parsedSalary = Number(parsed?.settings?.salary);
    const parsedTarget = Number(parsed?.settings?.savingsTarget);
    const rawExpenses = Array.isArray(parsed?.expenses) ? parsed.expenses : [];

    return {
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
          amount: Math.max(0, Math.round(Number(e?.amount) || 0)),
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

export function saveBudgetState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function calculateMonthMetrics(expenses, settings, monthKey, now = new Date()) {
  const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
  const totalSpent = monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const salary = Number(settings.salary || 0);
  const savingsTarget = Number(settings.savingsTarget || 0);
  const moneyLeft = salary - totalSpent;

  const percentSpent =
    salary > 0
      ? Math.min(100, Math.max(0, Math.round((totalSpent / salary) * 100)))
      : totalSpent > 0
        ? 100
        : 0;

  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const currentKey = getCurrentMonthKey(now);

  let daysRemaining = 0;
  if (monthKey === currentKey) {
    daysRemaining = daysInMonth - now.getDate() + 1;
  } else if (monthKey > currentKey) {
    daysRemaining = daysInMonth;
  } else {
    daysRemaining = 0;
  }

  const spendableForTarget = salary - savingsTarget - totalSpent;
  const isOverBudget = moneyLeft < savingsTarget;
  const shortfall = isOverBudget ? savingsTarget - moneyLeft : 0;

  const safeDailySpend =
    !isOverBudget && daysRemaining > 0 && spendableForTarget >= 0
      ? Math.floor(spendableForTarget / daysRemaining)
      : 0;

  return {
    monthExpenses,
    totalSpent,
    moneyLeft,
    percentSpent,
    daysRemaining,
    spendableForTarget,
    isOverBudget,
    shortfall,
    safeDailySpend,
  };
}

const KNOWN_CATEGORY_META = {
  Food: { icon: 'lunch_dining', emoji: '🍔', color: '#F59E0B' },
  Transport: { icon: 'directions_car', emoji: '🚗', color: '#3B82F6' },
  Bills: { icon: 'receipt_long', emoji: '🧾', color: '#8B5CF6' },
  Shopping: { icon: 'shopping_bag', emoji: '🛍️', color: '#EC4899' },
  Other: { icon: 'category', emoji: '✨', color: '#64748B' },
  Health: { icon: 'favorite', emoji: '❤️‍🩹', color: '#EF4444' },
  Coffee: { icon: 'local_cafe', emoji: '☕', color: '#D97706' },
  Groceries: { icon: 'shopping_cart', emoji: '🛒', color: '#10B981' },
  Rent: { icon: 'home', emoji: '🏠', color: '#6366F1' },
  Entertainment: { icon: 'movie', emoji: '🎬', color: '#8B5CF6' },
};

const CUSTOM_PALETTE = ['#10B981', '#F97316', '#06B6D4', '#E11D48', '#6366F1', '#14B8A6'];
const CUSTOM_EMOJIS = ['🏷️', '💳', '🎁', '✈️', '📚', '🎮', '🏋️', '🐾'];

export function getCategoryMeta(categoryName) {
  const name = String(categoryName || 'Other');
  if (KNOWN_CATEGORY_META[name]) {
    return KNOWN_CATEGORY_META[name];
  }
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return {
    icon: 'sell',
    emoji: CUSTOM_EMOJIS[hash % CUSTOM_EMOJIS.length],
    color: CUSTOM_PALETTE[hash % CUSTOM_PALETTE.length],
  };
}

export function getCategoryBreakdown(monthExpenses) {
  const map = new Map();
  let total = 0;
  for (const exp of monthExpenses) {
    const amt = Number(exp.amount || 0);
    total += amt;
    const prev = map.get(exp.category) || { category: exp.category, total: 0, count: 0 };
    prev.total += amt;
    prev.count += 1;
    map.set(exp.category, prev);
  }
  return Array.from(map.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      percentage: total > 0 ? Math.round((item.total / total) * 100) : 0,
      meta: getCategoryMeta(item.category),
    }));
}
