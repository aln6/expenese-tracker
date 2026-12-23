import { calculateMonthMetrics } from '@/features/budget/utils/budgetCalculations';
import { parsePositiveRupeeAmount } from '@/utils/currency';

export function projectExpenseMetrics({
  expenses = [],
  settings,
  selectedMonthKey,
  draftAmount,
  draftCategory = 'Other',
  draftDate = '',
  expenseToEdit = null,
  now = new Date(),
}) {
  const affectedMonthKey =
    typeof draftDate === 'string' && /^\d{4}-\d{2}/.test(draftDate)
      ? draftDate.slice(0, 7)
      : selectedMonthKey;

  // Exclude the original expense being edited so it is never counted twice
  const baseExpenses = expenseToEdit?.id
    ? expenses.filter((e) => e.id !== expenseToEdit.id)
    : expenses;

  const baselineMetrics = calculateMonthMetrics(
    baseExpenses,
    settings,
    affectedMonthKey,
    now
  );

  const numericAmount = parsePositiveRupeeAmount(draftAmount);
  if (numericAmount <= 0) {
    return {
      affectedMonthKey,
      numericAmount: 0,
      baselineMetrics,
      projectedMetrics: baselineMetrics,
      affordability: 'none',
      spendableReductionRatio: 0,
    };
  }

  const syntheticExpense = {
    id: '__projected__',
    amount: numericAmount,
    category: draftCategory || 'Other',
    date: draftDate || `${affectedMonthKey}-01`,
    monthKey: affectedMonthKey,
  };

  const projectedMetrics = calculateMonthMetrics(
    [syntheticExpense, ...baseExpenses],
    settings,
    affectedMonthKey,
    now
  );

  const baseSpendable = baselineMetrics.spendableForTarget;
  const projSpendable = projectedMetrics.spendableForTarget;
  const spendableReductionRatio =
    baseSpendable > 0
      ? Math.max(0, (baseSpendable - projSpendable) / baseSpendable)
      : 0;

  const rawSalary = Number(settings?.salary) || 0;
  const isLargeRelative =
    (baseSpendable > 0 && numericAmount >= Math.max(1000, baseSpendable * 0.35)) ||
    (rawSalary > 0 && numericAmount >= rawSalary * 0.2) ||
    (baseSpendable <= 0 && numericAmount >= 1000);

  const isSmallAffordable =
    !projectedMetrics.isOverBudget &&
    projSpendable > 0 &&
    (baseSpendable > 0 ? numericAmount <= baseSpendable * 0.12 : numericAmount <= 250);

  let affordability = 'normal';
  if (isLargeRelative) affordability = 'large_relative';
  else if (isSmallAffordable) affordability = 'small_affordable';

  return {
    affectedMonthKey,
    numericAmount,
    baselineMetrics,
    projectedMetrics,
    affordability,
    spendableReductionRatio,
  };
}
