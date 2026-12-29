import { filterExpensesByMonth, sumExpenses } from '@/features/expenses/utils/expenseUtils';
import { roundToPaise } from '@/utils/currency';
import { getRemainingDaysInMonth } from '@/utils/date';

export function calculateMonthMetrics(expenses, settings, monthKey, now = new Date()) {
  const monthExpenses = filterExpensesByMonth(expenses, monthKey);
  const totalSpent = sumExpenses(monthExpenses);

  const rawSalary = Number(settings?.salary);
  const rawTarget = Number(settings?.savingsTarget);
  const salary = Number.isFinite(rawSalary) && rawSalary >= 0 ? rawSalary : 0;
  const savingsTarget = Number.isFinite(rawTarget) && rawTarget >= 0 ? rawTarget : 0;

  const moneyLeft = roundToPaise(salary - totalSpent);

  const percentSpent =
    salary > 0
      ? Math.min(100, Math.max(0, Math.round((totalSpent / salary) * 100)))
      : totalSpent > 0
        ? 100
        : 0;

  // The real share, which goes past 100 when overspent; percentSpent stays capped for the bar
  const percentUsed = salary > 0 ? Math.round((totalSpent / salary) * 100) : percentSpent;

  const daysRemaining = getRemainingDaysInMonth(monthKey, now);
  const spendableForTarget = roundToPaise(salary - savingsTarget - totalSpent);
  const isOverBudget = moneyLeft < savingsTarget;
  const shortfall = isOverBudget ? roundToPaise(savingsTarget - moneyLeft) : 0;

  const safeDailySpend =
    !isOverBudget && daysRemaining > 0 && spendableForTarget >= 0
      ? Math.floor(spendableForTarget / daysRemaining)
      : 0;

  return {
    monthExpenses,
    totalSpent,
    moneyLeft,
    percentSpent,
    percentUsed,
    daysRemaining,
    spendableForTarget,
    isOverBudget,
    shortfall,
    safeDailySpend,
  };
}
