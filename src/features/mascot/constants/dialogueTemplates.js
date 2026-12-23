const ALL_FINANCIAL_CONTEXTS = [
  'no_salary_configured',
  'salary_untouched',
  'healthy_budget',
  'increasing_spending',
  'high_spending_percent',
  'critical_spending',
  'low_daily_or_spendable',
  'spending_ahead_of_pace',
  'savings_target_at_risk',
  'savings_target_breached',
  'no_spendable_balance',
  'zero_total_balance',
  'negative_balance',
  'successful_month_completion',
  'historical_month_review',
  'future_month_planning',
];

const DELIVERY_KEYWORDS = ['swiggy', 'zomato', 'delivery', 'uber eats', 'eats', 'order', 'takeaway'];
const RIDE_KEYWORDS = ['uber', 'ola', 'rapido', 'cab', 'taxi'];
const EMI_KEYWORDS = ['emi', 'loan', 'installment'];

function hasKeyword(expense, keywords) {
  const hay = `${expense?.category || ''} ${expense?.note || ''}`.toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

function isBigSingleExpense(ctx, expense) {
  const amt = Number(expense?.amount);
  if (!Number.isFinite(amt) || amt <= 0) return false;
  const threshold = ctx.salary > 0 ? Math.max(1500, ctx.salary * 0.15) : 1500;
  return amt >= threshold;
}

function hasConfirmedDelivery(expense, metrics) {
  if (hasKeyword(expense, DELIVERY_KEYWORDS)) return true;
  const list = metrics?.monthExpenses || [];
  let count = 0;
  for (const item of list) {
    if (hasKeyword(item, DELIVERY_KEYWORDS)) count += 1;
    if (count >= 2) return true;
  }
  return false;
}

export const DIALOGUE_TEMPLATES = [
  // 1. Negative balance
  {
    id: 'neg_bal_s1',
    contexts: ['negative_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited'],
    requiredFields: ['totalSpent', 'salary'],
    mode: 'sarcastic',
    text: (v) => `Salary ₹${v.salary} kazhinju, ₹${v.overSpent} kooduthal chilavayi!`,
  },
  {
    id: 'neg_bal_p1',
    contexts: ['negative_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited'],
    requiredFields: ['overSpent'],
    mode: 'polite',
    text: (v) => `Spending exceeded your salary by ₹${v.overSpent}. Time to pause.`,
  },

  // 2. Zero total balance
  {
    id: 'zero_bal_s1',
    contexts: ['zero_total_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited'],
    requiredFields: ['salary'],
    mode: 'sarcastic',
    text: () => `₹0 baaki! Ee month-inte salary poornamayi theernnu!`,
  },
  {
    id: 'zero_bal_p1',
    contexts: ['zero_total_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited'],
    requiredFields: ['salary'],
    mode: 'polite',
    text: () => `Your balance is ₹0 for this month. Pause non-essential spending.`,
  },

  // 3. Savings target breached
  {
    id: 'sav_breach_s1',
    contexts: ['savings_target_breached'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited', 'savings_updated'],
    requiredFields: ['savingsShortfall'],
    mode: 'sarcastic',
    text: (v) => `Ayyo! Savings target-il ₹${v.savingsShortfall} kuravundallo!`,
  },
  {
    id: 'sav_breach_s2',
    contexts: ['savings_target_breached'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['moneyLeft', 'savingsTarget'],
    mode: 'sarcastic',
    text: (v) => `₹${v.moneyLeft} mathrame baakiyullu. ₹${v.savingsTarget} savings thottu!`,
  },
  {
    id: 'sav_breach_p1',
    contexts: ['savings_target_breached'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited', 'savings_updated'],
    requiredFields: ['savingsShortfall'],
    mode: 'polite',
    text: (v) => `You are ₹${v.savingsShortfall} short of your savings target.`,
  },

  // 4. No remaining spendable balance (moneyLeft === savingsTarget or spendableBalance <= 0)
  {
    id: 'no_spend_s1',
    contexts: ['no_spendable_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited', 'savings_updated'],
    requiredFields: ['savingsTarget', 'daysRemaining'],
    mode: 'sarcastic',
    text: (v) => `Spendable ₹0! Ini ₹${v.savingsTarget} savings thodaathe ${v.daysRemaining} divasam odanam.`,
  },
  {
    id: 'no_spend_p1',
    contexts: ['no_spendable_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited', 'savings_updated'],
    requiredFields: ['savingsTarget'],
    mode: 'polite',
    text: (v) => `₹0 spendable left—remaining ₹${v.savingsTarget} is reserved for savings.`,
  },

  // 5. Savings target at risk & 6. Low spendable / low daily allowance
  {
    id: 'low_spend_s1',
    contexts: ['savings_target_at_risk', 'low_daily_or_spendable'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited', 'savings_updated'],
    requiredFields: ['spendableBalance'],
    mode: 'sarcastic',
    text: (v) => `₹${v.spendableBalance} aanu ini chilavakkan ullathu. Sookshicho!`,
  },
  {
    id: 'low_daily_s1',
    contexts: ['savings_target_at_risk', 'low_daily_or_spendable'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited'],
    requiredFields: ['safeDailySpend'],
    mode: 'sarcastic',
    text: (v) => `Divasam ₹${v.safeDailySpend} mathram. Budget nokkane!`,
  },
  {
    id: 'low_days_s1',
    contexts: ['savings_target_at_risk', 'low_daily_or_spendable'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['daysRemaining', 'percentSpent'],
    mode: 'sarcastic',
    text: (v) => `Savings thodaathe ee ${v.daysRemaining} divasam pidichu nikkanam!`,
  },
  {
    id: 'low_pct_s1',
    contexts: ['savings_target_at_risk', 'low_daily_or_spendable', 'high_spending_percent', 'critical_spending'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['percentSpent'],
    mode: 'sarcastic',
    text: (v) => `${v.percentSpent}% salary poyi mone. Ini control venam!`,
  },
  {
    id: 'low_spend_p1',
    contexts: ['savings_target_at_risk', 'low_daily_or_spendable'],
    events: ['app_open', 'tap', 'idle', 'expense_added', 'expense_edited', 'savings_updated'],
    requiredFields: ['spendableBalance', 'safeDailySpend'],
    mode: 'polite',
    text: (v) => `₹${v.spendableBalance} spendable left—keep daily spend under ₹${v.safeDailySpend}.`,
  },
  {
    id: 'low_days_p1',
    contexts: ['savings_target_at_risk', 'low_daily_or_spendable'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['daysRemaining', 'savingsTarget'],
    mode: 'polite',
    text: (v) => `${v.daysRemaining} days left to protect your ₹${v.savingsTarget} savings target.`,
  },

  // 7. Spending ahead of monthly pace
  {
    id: 'pace_s1',
    contexts: ['spending_ahead_of_pace'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['percentSpent', 'safeDailySpend'],
    mode: 'sarcastic',
    text: (v) => `${v.percentSpent}% salary already poyi! Divasam ₹${v.safeDailySpend}-il othukkanam.`,
  },
  {
    id: 'pace_p1',
    contexts: ['spending_ahead_of_pace'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['percentSpent', 'safeDailySpend'],
    mode: 'polite',
    text: (v) => `${v.percentSpent}% spent ahead of pace. Aim for ₹${v.safeDailySpend}/day.`,
  },

  // 8. Increasing / high / critical spending %
  {
    id: 'inc_spend_s1',
    contexts: ['increasing_spending', 'high_spending_percent', 'critical_spending'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['percentSpent', 'spendableBalance'],
    mode: 'sarcastic',
    text: (v) => `${v.percentSpent}% poyi! Ini ₹${v.spendableBalance} mathrame chilavakkan ullu.`,
  },
  {
    id: 'inc_spend_p1',
    contexts: ['increasing_spending', 'high_spending_percent', 'critical_spending'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['percentSpent', 'spendableBalance'],
    mode: 'polite',
    text: (v) => `${v.percentSpent}% of salary spent with ₹${v.spendableBalance} spendable left.`,
  },

  // 9. Salary untouched (Payday)
  {
    id: 'untouched_s1',
    contexts: ['salary_untouched'],
    events: ['app_open', 'tap', 'idle', 'salary_updated'],
    requiredFields: ['salary'],
    mode: 'sarcastic',
    text: (v) => `₹${v.salary} fresh aayi irippundu! Sookshichu chilavakkiyal mathi.`,
  },
  {
    id: 'untouched_s2',
    contexts: ['salary_untouched'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['savingsTarget', 'spendableBalance'],
    mode: 'sarcastic',
    text: (v) => `₹${v.savingsTarget} savings maatti vechaal ₹${v.spendableBalance} baaki!`,
  },
  {
    id: 'untouched_p1',
    contexts: ['salary_untouched'],
    events: ['app_open', 'tap', 'idle', 'salary_updated'],
    requiredFields: ['salary', 'safeDailySpend'],
    mode: 'polite',
    text: (v) => `₹${v.salary} ready! Safe daily spend is ₹${v.safeDailySpend}.`,
  },

  // 10. Healthy budget
  {
    id: 'healthy_s1',
    contexts: ['healthy_budget'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['safeDailySpend', 'spendableBalance'],
    mode: 'sarcastic',
    text: (v) => `Set aanu! Divasam ₹${v.safeDailySpend} vechu ₹${v.spendableBalance} chilavakkam.`,
  },
  {
    id: 'healthy_s2',
    contexts: ['healthy_budget'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['savingsTarget', 'daysRemaining'],
    mode: 'sarcastic',
    text: (v) => `₹${v.savingsTarget} savings safe aanu. Ini ${v.daysRemaining} divasam koodi!`,
  },
  {
    id: 'healthy_p1',
    contexts: ['healthy_budget'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['spendableBalance', 'safeDailySpend'],
    mode: 'polite',
    text: (v) => `On track! ₹${v.spendableBalance} spendable (₹${v.safeDailySpend}/day).`,
  },

  // 11. Successful month completion
  {
    id: 'complete_s1',
    contexts: ['successful_month_completion'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['moneyLeft', 'savingsTarget'],
    mode: 'sarcastic',
    text: (v) => `Kidu! ₹${v.savingsTarget} target kazhinjum ₹${v.moneyLeft} baaki vechu!`,
  },
  {
    id: 'complete_p1',
    contexts: ['successful_month_completion'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['moneyLeft'],
    mode: 'polite',
    text: (v) => `Month complete with ₹${v.moneyLeft} remaining. Well done!`,
  },

  // 12. No salary configured
  {
    id: 'no_sal_s1',
    contexts: ['no_salary_configured'],
    events: ['app_open', 'tap', 'idle', 'salary_updated'],
    requiredFields: [],
    mode: 'sarcastic',
    text: () => `Salary ethraya? Top-il salary set cheythal kanakku parayam!`,
  },
  {
    id: 'no_sal_p1',
    contexts: ['no_salary_configured'],
    events: ['app_open', 'tap', 'idle', 'salary_updated'],
    requiredFields: [],
    mode: 'polite',
    text: () => `Set your monthly salary above to start tracking your safe spend.`,
  },

  // 13. Historical & Future months
  {
    id: 'hist_s1',
    contexts: ['historical_month_review'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['monthLabel', 'totalSpent'],
    mode: 'sarcastic',
    text: (v) => `${v.monthLabel}-il motham ₹${v.totalSpent} aanu chilavayathu.`,
  },
  {
    id: 'hist_p1',
    contexts: ['historical_month_review'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['monthLabel', 'totalSpent'],
    mode: 'polite',
    text: (v) => `In ${v.monthLabel}, your recorded total spending was ₹${v.totalSpent}.`,
  },
  {
    id: 'fut_s1',
    contexts: ['future_month_planning'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['monthLabel', 'spendableBalance'],
    mode: 'sarcastic',
    text: (v) => `${v.monthLabel} planning aano? ₹${v.spendableBalance} spendable plan cheyyam!`,
  },
  {
    id: 'fut_p1',
    contexts: ['future_month_planning'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['monthLabel', 'savingsTarget'],
    mode: 'polite',
    text: (v) => `Planning ${v.monthLabel} with a ₹${v.savingsTarget} savings target.`,
  },

  // 14. Expense-specific events (use actual expense amount & category)
  {
    id: 'exp_transport_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Transport'],
    mode: 'sarcastic',
    text: (v) => `Yathra chilavu ₹${v.expenseAmount}. Budget nokkane!`,
  },
  {
    id: 'exp_food_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Food'],
    mode: 'sarcastic',
    text: (v) => `Foodinu ₹${v.expenseAmount} poyallo!`,
  },
  {
    id: 'exp_shopping_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Shopping'],
    mode: 'sarcastic',
    text: (v) => `Shoppinginu ₹${v.expenseAmount}? Budget marakkalle!`,
  },
  {
    id: 'exp_bills_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Bills'],
    mode: 'sarcastic',
    text: (v) => `₹${v.expenseAmount} bill adachallo. Baaki kanakkum nokkam.`,
  },
  {
    id: 'exp_generic_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount', 'expenseCategory'],
    mode: 'sarcastic',
    text: (v) => `${v.expenseCategory}-nu ₹${v.expenseAmount} ezhuthi. Ini ₹${v.spendableBalance} spendable.`,
  },
  {
    id: 'exp_generic_p',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount', 'expenseCategory'],
    mode: 'polite',
    text: (v) => `Logged ₹${v.expenseAmount} for ${v.expenseCategory}.`,
  },

  // 15. Expense deleted (never claim bank refund)
  {
    id: 'exp_del_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_deleted'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    text: (v) => `Kanakkil ninnu ₹${v.expenseAmount} kurachittundu.`,
  },
  {
    id: 'exp_del_p',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_deleted'],
    requiredFields: ['expenseAmount'],
    mode: 'polite',
    text: (v) => `Removed ₹${v.expenseAmount} from your recorded expenses.`,
  },

  // 16. Settings updated
  {
    id: 'sal_upd_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['salary_updated'],
    requiredFields: ['salary'],
    mode: 'sarcastic',
    text: (v) => `Salary ₹${v.salary} aakki! Puthiya kanakku nokkam.`,
  },
  {
    id: 'sal_upd_p',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['salary_updated'],
    requiredFields: ['salary'],
    mode: 'polite',
    text: (v) => `Monthly salary updated to ₹${v.salary}.`,
  },
  {
    id: 'sav_upd_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['savings_updated'],
    requiredFields: ['savingsTarget'],
    mode: 'sarcastic',
    text: (v) => `Savings target ₹${v.savingsTarget} aakki. Nalla theerumanam!`,
  },
  {
    id: 'sav_upd_p',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['savings_updated'],
    requiredFields: ['savingsTarget'],
    mode: 'polite',
    text: (v) => `Savings target updated to ₹${v.savingsTarget}.`,
  },

  // --- Expanded Conditional Dialogue Library ---

  // Opening (non-critical current-month contexts only)
  {
    id: 'open_theatre_s',
    contexts: ['healthy_budget', 'increasing_spending'],
    events: ['app_open'],
    requiredFields: [],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && !ctx.isOverBudget,
    text: () => `Pinneyum vannu? Today entha budget theatre?`,
  },
  {
    id: 'open_chaya_s',
    contexts: ['healthy_budget', 'salary_untouched'],
    events: ['app_open', 'tap'],
    requiredFields: [],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && !ctx.isOverBudget,
    text: () => `Chaya ready. Pakshe ninakku mathiyavumo?`,
  },

  // Empty Ledger (strictly zero recorded expenses)
  {
    id: 'empty_ghost_s',
    contexts: ['salary_untouched', 'no_salary_configured'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: [],
    mode: 'sarcastic',
    condition: (ctx, _exp, metrics) =>
      ctx.totalSpent === 0 && (!metrics?.monthExpenses || metrics.monthExpenses.length === 0),
    text: () => `Ghost mode aanallo. Ledger-il onnum illa.`,
  },
  {
    id: 'empty_ghost_p',
    contexts: ['salary_untouched', 'no_salary_configured'],
    events: ['tap', 'idle'],
    requiredFields: [],
    mode: 'polite',
    condition: (ctx, _exp, metrics) =>
      ctx.totalSpent === 0 && (!metrics?.monthExpenses || metrics.monthExpenses.length === 0),
    text: () => `No expenses recorded yet for this month.`,
  },

  // Payday (only on salary update or early-month tap when untouched)
  {
    id: 'payday_aghosham_s',
    contexts: ['salary_untouched'],
    events: ['salary_updated', 'tap'],
    requiredFields: ['salary'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.salary > 0 && ctx.totalSpent === 0,
    text: () => `Account-il oru cheriya aghosham. Ethra neram nilkkum?`,
  },
  {
    id: 'payday_friends_s',
    contexts: ['salary_untouched'],
    events: ['salary_updated', 'tap'],
    requiredFields: ['salary'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.salary > 0 && ctx.totalSpent === 0,
    text: () => `Salary vannu—ippo ellavarum ninte best friends.`,
  },

  // Fast Burn
  {
    id: 'fast_burn_speed_s',
    contexts: ['spending_ahead_of_pace', 'high_spending_percent', 'savings_target_at_risk'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['daysRemaining'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.daysRemaining > 2,
    text: () => `Ee speed-il poyaal month-end vare engane ethum?`,
  },
  {
    id: 'fast_burn_exhausted_s',
    contexts: ['zero_total_balance', 'negative_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['daysRemaining'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.moneyLeft <= 0 && ctx.daysRemaining > 1,
    text: () => `Month-end kazhinjilla, pakshe salary kazhinju.`,
  },

  // Tight Budget
  {
    id: 'tight_uber_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    condition: (ctx, exp) =>
      (ctx.isLowDaily || ctx.isLowSpendable || ctx.isSavingsAtRisk) && hasKeyword(exp, RIDE_KEYWORDS),
    text: () => `Auto mathi. Uber-ine marannu kala.`,
  },
  {
    id: 'tight_reality_s',
    contexts: ['low_daily_or_spendable', 'savings_target_at_risk', 'no_spendable_balance'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: [],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth,
    text: () => `Oru small chaya, oru big reality check.`,
  },
  {
    id: 'tight_magician_s',
    contexts: ['low_daily_or_spendable', 'savings_target_at_risk'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['spendableBalance', 'daysRemaining'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.daysRemaining > 0 && ctx.spendableBalance > 0,
    text: (v) => `₹${v.spendableBalance} vechu ${v.daysRemaining} divasam. Nee magician aano mone?`,
  },
  {
    id: 'tight_chaya_daily_s',
    contexts: ['low_daily_or_spendable', 'savings_target_at_risk'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['safeDailySpend'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.safeDailySpend > 0,
    text: (v) => `Divasam ₹${v.safeDailySpend}. Chayayum kanakkil pedum!`,
  },

  // Missed Savings Target (only when isOverBudget is true)
  {
    id: 'missed_ott_s',
    contexts: ['savings_target_breached'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['savingsShortfall'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isOverBudget && ctx.savingsTarget > 0,
    text: () => `Savings target? Athu puthiya OTT series aano?`,
  },
  {
    id: 'missed_red_s',
    contexts: ['savings_target_breached', 'zero_total_balance', 'negative_balance'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['savingsShortfall'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isOverBudget,
    text: () => `Njan paranju vannathalle—ippo chart chuvannu.`,
  },
  {
    id: 'missed_kai_s',
    contexts: ['savings_target_breached'],
    events: ['app_open', 'tap', 'idle', 'expense_added'],
    requiredFields: ['savingsShortfall'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isOverBudget && ctx.savingsTarget > 0,
    text: () => `Savings-ilum kai vecho? Kollam ninte planning!`,
  },

  // Saved Win (achieved month-end / past-month savings only)
  {
    id: 'win_real_s',
    contexts: ['successful_month_completion'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['moneyLeft', 'savingsTarget'],
    mode: 'sarcastic',
    text: () => `Wait... ee balance real aano? Edit cheythathalle?`,
  },
  {
    id: 'win_bun_s',
    contexts: ['successful_month_completion'],
    events: ['app_open', 'tap', 'idle', 'month_changed'],
    requiredFields: ['moneyLeft', 'savingsTarget'],
    mode: 'sarcastic',
    text: () => `Kollamallo! Innu njan oru extra bun kodukkam.`,
  },

  // Steady Budget (projected healthy pace, current month)
  {
    id: 'steady_retire_s',
    contexts: ['healthy_budget'],
    events: ['tap', 'idle'],
    requiredFields: ['spendableBalance'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.totalSpent > 0,
    text: () => `Ithu pole poyaal njan retirement plan maattum.`,
  },
  {
    id: 'steady_safe_s',
    contexts: ['healthy_budget'],
    events: ['app_open', 'tap', 'idle'],
    requiredFields: ['spendableBalance'],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth,
    text: () => `Safe zone-il aanu. Overconfidence mathram vendaa.`,
  },

  // Big Single Expense
  {
    id: 'big_emi_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    condition: (ctx, exp) => isBigSingleExpense(ctx, exp) && hasKeyword(exp, EMI_KEYWORDS),
    text: () => `EMI-um kazhinju, peace of mind-um kazhinju.`,
  },
  {
    id: 'big_single_amt_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    condition: (ctx, exp) => isBigSingleExpense(ctx, exp),
    text: (v) => `₹${v.expenseAmount} otta adikku? Ente ponno!`,
  },
  {
    id: 'big_single_tap_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    condition: (ctx, exp) => isBigSingleExpense(ctx, exp),
    text: () => `Oru tap-il ethra poyi? Kanneru varunnu.`,
  },
  {
    id: 'big_single_p',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'polite',
    condition: (ctx, exp) => isBigSingleExpense(ctx, exp),
    text: (v) => `That ₹${v.expenseAmount} entry is a sizable chunk of this month's budget.`,
  },

  // Food & Delivery Loop (strictly requires confirmed delivery-related expenses)
  {
    id: 'delivery_gas_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Food'],
    mode: 'sarcastic',
    condition: (_ctx, exp, metrics) => hasConfirmedDelivery(exp, metrics),
    text: () => `Kitchen-il gas undo? Atho showpiece aano?`,
  },
  {
    id: 'delivery_boy_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Food'],
    mode: 'sarcastic',
    condition: (_ctx, exp, metrics) => hasConfirmedDelivery(exp, metrics),
    text: () => `Delivery boy-kku ippo ninte perum ariyam.`,
  },
  {
    id: 'delivery_rent_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    categories: ['Food'],
    mode: 'sarcastic',
    condition: (_ctx, exp, metrics) => hasConfirmedDelivery(exp, metrics),
    text: () => `Kitchen rent-inu koduthaal engane undaavum?`,
  },

  // Month Switch & Reset
  {
    id: 'month_new_s',
    contexts: ['salary_untouched', 'healthy_budget'],
    events: ['month_changed'],
    requiredFields: [],
    mode: 'sarcastic',
    condition: (ctx) => ctx.isCurrentMonth && ctx.totalSpent === 0,
    text: () => `Puthiya maasam, pazhe thooli. Nokkam.`,
  },
  {
    id: 'month_reset_s',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['month_reset'],
    requiredFields: [],
    mode: 'sarcastic',
    text: () => `Reset button amartti. Ethra naal pidikkum?`,
  },
  {
    id: 'month_reset_p',
    contexts: ALL_FINANCIAL_CONTEXTS,
    events: ['month_reset'],
    requiredFields: [],
    mode: 'polite',
    text: () => `This month's expenses have been cleared.`,
  },

  // Post-save confirmations (used after actual save when non-critical)
  {
    id: 'saved_confirm_s1',
    contexts: ['healthy_budget', 'increasing_spending', 'salary_untouched'],
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    text: () => `Aa, kanakkil ezhuthiyittundu.`,
  },
  {
    id: 'saved_confirm_s2',
    contexts: ['healthy_budget', 'increasing_spending'],
    events: ['expense_added', 'expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    text: () => `Sheri, ithum kanakkil pettu.`,
  },
  {
    id: 'saved_confirm_s3',
    contexts: ['healthy_budget', 'increasing_spending'],
    events: ['expense_edited'],
    requiredFields: ['expenseAmount'],
    mode: 'sarcastic',
    text: () => `Kanakku correct aakkiyittundu.`,
  },
];
