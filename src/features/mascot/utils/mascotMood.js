import {
  classifyFinancialContext,
  deriveExpressionForContext,
} from '@/features/mascot/utils/dialogueContext';

export const MASCOT_MOOD_THRESHOLDS = {
  JUDGING_PERCENT: 70,
};

export function deriveMascotMood(budgetMetrics, settings = null, selectedMonthKey = null) {
  if (!budgetMetrics) return 'mood_payday';
  if (settings && selectedMonthKey) {
    const ctx = classifyFinancialContext({
      settings,
      metrics: budgetMetrics,
      selectedMonthKey,
    });
    return deriveExpressionForContext(ctx.primaryContext);
  }
  if (budgetMetrics.isOverBudget || budgetMetrics.moneyLeft <= 0) return 'mood_shocked';
  if (
    budgetMetrics.spendableForTarget <= 0 ||
    budgetMetrics.percentSpent >= MASCOT_MOOD_THRESHOLDS.JUDGING_PERCENT
  ) {
    return 'mood_judging';
  }
  if (budgetMetrics.totalSpent === 0) return 'mood_payday';
  return 'mood_saved';
}
