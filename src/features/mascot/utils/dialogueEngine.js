import { DIALOGUE_TEMPLATES } from '@/features/mascot/constants/dialogueTemplates';
import {
  classifyFinancialContext,
  deriveExpressionForContext,
} from '@/features/mascot/utils/dialogueContext';
import { formatINRPlain } from '@/utils/currency';
import { formatMonthLabel, getCurrentMonthKey } from '@/utils/date';

const NON_NEGATIVE_FIELDS = new Set([
  'salary',
  'savingsTarget',
  'totalSpent',
  'moneyLeft',
  'spendableBalance',
  'safeDailySpend',
  'savingsShortfall',
  'overSpent',
  'expenseAmount',
]);

function buildFormattedValues(ctx, selectedMonthKey, lastExpense) {
  const overSpent = ctx.moneyLeft < 0 ? Math.abs(ctx.moneyLeft) : 0;
  const rawExpenseAmount = Number(lastExpense?.amount);
  const expenseAmount =
    Number.isFinite(rawExpenseAmount) && rawExpenseAmount > 0 ? rawExpenseAmount : null;

  return {
    raw: {
      salary: ctx.salary,
      savingsTarget: ctx.savingsTarget,
      totalSpent: ctx.totalSpent,
      moneyLeft: ctx.moneyLeft,
      spendableBalance: Math.max(0, ctx.spendableBalance),
      percentSpent: ctx.percentSpent,
      safeDailySpend: ctx.safeDailySpend,
      daysRemaining: ctx.daysRemaining,
      savingsShortfall: ctx.savingsShortfall,
      overSpent,
      monthLabel: formatMonthLabel(selectedMonthKey),
      expenseAmount,
      expenseCategory: lastExpense?.category ? String(lastExpense.category).trim() : null,
    },
    formatted: {
      salary: formatINRPlain(ctx.salary),
      savingsTarget: formatINRPlain(ctx.savingsTarget),
      totalSpent: formatINRPlain(ctx.totalSpent),
      moneyLeft: formatINRPlain(ctx.moneyLeft),
      spendableBalance: formatINRPlain(Math.max(0, ctx.spendableBalance)),
      percentSpent: String(ctx.percentSpent),
      safeDailySpend: formatINRPlain(ctx.safeDailySpend),
      daysRemaining: String(ctx.daysRemaining),
      savingsShortfall: formatINRPlain(ctx.savingsShortfall),
      overSpent: formatINRPlain(overSpent),
      monthLabel: formatMonthLabel(selectedMonthKey),
      expenseAmount: expenseAmount !== null ? formatINRPlain(expenseAmount) : null,
      expenseCategory: lastExpense?.category ? String(lastExpense.category).trim() : null,
    },
  };
}

function hasValidFields(requiredFields, rawValues) {
  for (const field of requiredFields) {
    const val = rawValues[field];
    if (val === null || val === undefined || val === '') return false;
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return false;
      if (NON_NEGATIVE_FIELDS.has(field) && val < 0) return false;
    }
  }
  return true;
}

export function selectMascotDialogue({
  settings,
  metrics,
  selectedMonthKey,
  currentMonthKey = getCurrentMonthKey(),
  event = 'app_open',
  lastExpense = null,
  sarcasmEnabled = true,
  recentIds = [],
  now = new Date(),
}) {
  const ctx = classifyFinancialContext({
    settings,
    metrics,
    selectedMonthKey,
    currentMonthKey,
    now,
  });

  const expression = deriveExpressionForContext(ctx.primaryContext);
  const mode = sarcasmEnabled ? 'sarcastic' : 'polite';
  const { raw, formatted } = buildFormattedValues(ctx, selectedMonthKey, lastExpense);

  const isExpenseEvent =
    event === 'expense_added' || event === 'expense_edited' || event === 'expense_deleted';

  const baseEligible = DIALOGUE_TEMPLATES.filter((tpl) => {
    if (tpl.mode !== mode) return false;
    if (!tpl.events.includes(event)) return false;
    if (!tpl.contexts.includes(ctx.primaryContext)) return false;
    if (!hasValidFields(tpl.requiredFields, raw)) return false;
    if (tpl.categories && tpl.categories.length > 0) {
      const cat = raw.expenseCategory?.toLowerCase();
      if (!cat || !tpl.categories.some((c) => c.toLowerCase() === cat)) return false;
    }
    if (typeof tpl.condition === 'function' && !tpl.condition(ctx, lastExpense, metrics)) {
      return false;
    }
    return true;
  });

  // For expense events, prioritize category-specific > generic expense > context-specific
  // Unless financial state is critical (negative/zero/breached), where state warning takes priority on 1st match
  const isCriticalState =
    ctx.primaryContext === 'negative_balance' ||
    ctx.primaryContext === 'zero_total_balance' ||
    ctx.primaryContext === 'savings_target_breached';

  let candidates = baseEligible;
  if (isExpenseEvent && baseEligible.length > 0) {
    const conditionalSpecific = baseEligible.filter((t) => typeof t.condition === 'function');
    const categorySpecific = baseEligible.filter((t) => t.categories && t.categories.length > 0);
    const expenseSpecific = baseEligible.filter((t) => t.requiredFields.includes('expenseAmount'));
    const contextSpecific = baseEligible.filter((t) => !t.requiredFields.includes('expenseAmount'));

    if (isCriticalState && contextSpecific.length > 0) {
      candidates = contextSpecific;
    } else if (conditionalSpecific.length > 0) {
      candidates = conditionalSpecific;
    } else if (categorySpecific.length > 0) {
      candidates = categorySpecific;
    } else if (expenseSpecific.length > 0) {
      candidates = expenseSpecific;
    }
  }

  // Fallback to tap/idle templates for the same primaryContext if event had no specific match
  if (candidates.length === 0) {
    candidates = DIALOGUE_TEMPLATES.filter(
      (tpl) =>
        tpl.mode === mode &&
        tpl.contexts.includes(ctx.primaryContext) &&
        tpl.events.includes('tap') &&
        hasValidFields(tpl.requiredFields, raw) &&
        (typeof tpl.condition !== 'function' || tpl.condition(ctx, lastExpense, metrics))
    );
  }

  // Avoid consecutive repeats using recentIds
  const nonRecent = candidates.filter((t) => !recentIds.includes(t.id));
  const pool = nonRecent.length > 0 ? nonRecent : candidates;
  const chosen = pool[0] || null;

  if (chosen) {
    return {
      id: chosen.id,
      text: chosen.text(formatted),
      expression,
      primaryContext: ctx.primaryContext,
      context: ctx,
    };
  }

  // Factual neutral fallback
  const fallbackText =
    ctx.salary > 0
      ? `Total spent: ₹${formatted.totalSpent} (${formatted.percentSpent}%).`
      : 'Set your monthly salary to track spending.';

  return {
    id: 'factual_fallback',
    text: fallbackText,
    expression,
    primaryContext: ctx.primaryContext,
    context: ctx,
  };
}
