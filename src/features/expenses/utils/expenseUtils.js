import { roundToPaise } from '@/utils/currency';

export function sortExpensesDesc(expenses) {
  return [...expenses].sort((a, b) =>
    b.date > a.date
      ? 1
      : b.date < a.date
        ? -1
        : String(b.id || '').localeCompare(String(a.id || ''))
  );
}

export function filterExpensesByMonth(expenses, monthKey) {
  if (!monthKey) return expenses;
  return expenses.filter((e) => e.monthKey === monthKey);
}

export function filterExpensesByCategory(expenses, category) {
  if (!category || category === 'All') return expenses;
  return expenses.filter((e) => e.category === category);
}

export function sumExpenses(expenses) {
  const total = expenses.reduce((sum, e) => {
    const amt = Number(e?.amount);
    return sum + (Number.isFinite(amt) ? amt : 0);
  }, 0);
  return roundToPaise(total);
}

export function findExpenseById(expenses, id) {
  if (!id) return null;
  return expenses.find((e) => e.id === id) || null;
}
