export const MASCOT_MOOD_THRESHOLDS = {
  JUDGING_PERCENT: 55,
};

export function deriveMascotMood(budgetMetrics) {
  if (!budgetMetrics) return 'mood_payday';
  if (budgetMetrics.isOverBudget) return 'mood_shocked';
  if (budgetMetrics.percentSpent >= MASCOT_MOOD_THRESHOLDS.JUDGING_PERCENT) {
    return 'mood_judging';
  }
  if (budgetMetrics.totalSpent === 0) return 'mood_payday';
  return 'mood_saved';
}
