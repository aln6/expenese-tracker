import { getCurrentMonthKey, getDaysInMonth } from '@/utils/date';

export const DIALOGUE_THRESHOLDS = {
  INCREASING_SPEND_PERCENT: 70,
  HIGH_SPEND_PERCENT: 85,
  CRITICAL_SPEND_PERCENT: 95,
  LOW_SPENDABLE_RATIO: 0.10,
  LOW_DAILY_ABSOLUTE: 150,
  LOW_DAILY_BASELINE_RATIO: 0.40,
  PACE_AHEAD_DELTA_PERCENT: 12,
};

export function classifyFinancialContext({
  settings,
  metrics,
  selectedMonthKey,
  currentMonthKey = getCurrentMonthKey(),
  now = new Date(),
}) {
  const rawSalary = Number(settings?.salary);
  const rawTarget = Number(settings?.savingsTarget);
  const salary = Number.isFinite(rawSalary) && rawSalary >= 0 ? rawSalary : 0;
  const savingsTarget = Number.isFinite(rawTarget) && rawTarget >= 0 ? rawTarget : 0;

  const totalSpent = Number(metrics?.totalSpent) || 0;
  const moneyLeft = Number(metrics?.moneyLeft ?? salary - totalSpent);
  const percentSpent = Number(metrics?.percentSpent) || 0;
  const daysRemaining = Number(metrics?.daysRemaining) || 0;
  const spendableBalance = Number(metrics?.spendableForTarget ?? salary - savingsTarget - totalSpent);
  const safeDailySpend = Number(metrics?.safeDailySpend) || 0;
  const isOverBudget = Boolean(metrics?.isOverBudget);
  const savingsShortfall = Number(metrics?.shortfall) || 0;

  const daysInMonth = getDaysInMonth(selectedMonthKey);
  const isCurrentMonth = selectedMonthKey === currentMonthKey;
  const isPastMonth = Boolean(selectedMonthKey && selectedMonthKey < currentMonthKey);
  const isFutureMonth = Boolean(selectedMonthKey && selectedMonthKey > currentMonthKey);

  const discretionaryBudget = Math.max(0, salary - savingsTarget);
  const elapsedDays = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth;
  const expectedPacePercent = Math.round((elapsedDays / Math.max(1, daysInMonth)) * 100);
  const baselineDaily = daysInMonth > 0 ? discretionaryBudget / daysInMonth : 0;

  const isLowSpendable =
    salary > 0 &&
    spendableBalance > 0 &&
    ((discretionaryBudget > 0 && spendableBalance <= discretionaryBudget * DIALOGUE_THRESHOLDS.LOW_SPENDABLE_RATIO) ||
      spendableBalance <= 1000);

  const isLowDaily =
    isCurrentMonth &&
    daysRemaining > 0 &&
    spendableBalance > 0 &&
    (safeDailySpend <= DIALOGUE_THRESHOLDS.LOW_DAILY_ABSOLUTE ||
      (baselineDaily > 0 && safeDailySpend < baselineDaily * DIALOGUE_THRESHOLDS.LOW_DAILY_BASELINE_RATIO));

  const isAheadOfPace =
    isCurrentMonth &&
    salary > 0 &&
    totalSpent > 0 &&
    daysRemaining > 3 &&
    percentSpent >= expectedPacePercent + DIALOGUE_THRESHOLDS.PACE_AHEAD_DELTA_PERCENT;

  const isSavingsAtRisk =
    salary > 0 &&
    !isOverBudget &&
    spendableBalance > 0 &&
    (isLowSpendable || (percentSpent >= DIALOGUE_THRESHOLDS.HIGH_SPEND_PERCENT && daysRemaining >= 4));

  const isMonthComplete =
    (isPastMonth || (isCurrentMonth && daysRemaining === 1)) &&
    salary > 0 &&
    !isOverBudget &&
    moneyLeft >= savingsTarget;

  let primaryContext = 'healthy_budget';

  if (isFutureMonth) {
    primaryContext = 'future_month_planning';
  } else if (isPastMonth) {
    if (salary > 0 && moneyLeft < 0) {
      primaryContext = 'negative_balance';
    } else if (salary > 0 && isOverBudget) {
      primaryContext = 'savings_target_breached';
    } else if (isMonthComplete) {
      primaryContext = 'successful_month_completion';
    } else {
      primaryContext = 'historical_month_review';
    }
  } else if (salary <= 0) {
    primaryContext = 'no_salary_configured';
  } else if (moneyLeft < 0) {
    primaryContext = 'negative_balance';
  } else if (moneyLeft === 0) {
    primaryContext = 'zero_total_balance';
  } else if (isOverBudget && savingsTarget > 0) {
    primaryContext = 'savings_target_breached';
  } else if (spendableBalance <= 0) {
    primaryContext = 'no_spendable_balance';
  } else if (isSavingsAtRisk) {
    primaryContext = 'savings_target_at_risk';
  } else if (isLowDaily || isLowSpendable) {
    primaryContext = 'low_daily_or_spendable';
  } else if (isAheadOfPace) {
    primaryContext = 'spending_ahead_of_pace';
  } else if (percentSpent >= DIALOGUE_THRESHOLDS.CRITICAL_SPEND_PERCENT) {
    primaryContext = 'critical_spending';
  } else if (percentSpent >= DIALOGUE_THRESHOLDS.HIGH_SPEND_PERCENT) {
    primaryContext = 'high_spending_percent';
  } else if (percentSpent >= DIALOGUE_THRESHOLDS.INCREASING_SPEND_PERCENT) {
    primaryContext = 'increasing_spending';
  } else if (totalSpent === 0) {
    primaryContext = 'salary_untouched';
  } else if (isMonthComplete) {
    primaryContext = 'successful_month_completion';
  } else {
    primaryContext = 'healthy_budget';
  }

  return {
    primaryContext,
    salary,
    savingsTarget,
    totalSpent,
    moneyLeft,
    spendableBalance,
    percentSpent,
    safeDailySpend,
    daysRemaining,
    daysInMonth,
    savingsShortfall,
    discretionaryBudget,
    expectedPacePercent,
    isCurrentMonth,
    isPastMonth,
    isFutureMonth,
    isOverBudget,
    isLowSpendable,
    isLowDaily,
    isAheadOfPace,
    isSavingsAtRisk,
    isMonthComplete,
  };
}

export function deriveExpressionForContext(primaryContext) {
  switch (primaryContext) {
    case 'negative_balance':
    case 'zero_total_balance':
    case 'savings_target_breached':
      return 'mood_shocked';
    case 'no_spendable_balance':
    case 'savings_target_at_risk':
    case 'low_daily_or_spendable':
    case 'spending_ahead_of_pace':
    case 'critical_spending':
    case 'high_spending_percent':
    case 'increasing_spending':
      return 'mood_judging';
    case 'salary_untouched':
      return 'mood_payday';
    case 'healthy_budget':
    case 'successful_month_completion':
      return 'mood_saved';
    case 'no_salary_configured':
    case 'historical_month_review':
    case 'future_month_planning':
    default:
      return 'neutral';
  }
}
