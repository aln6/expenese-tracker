import {
  classifyFinancialContext,
  deriveExpressionForContext,
} from '@/features/mascot/utils/dialogueContext';
import { projectExpenseMetrics } from '@/features/mascot/utils/expenseProjection';

const EXPENSE_ENTRY_DIALOGUES = {
  open_add: {
    sarcastic: [
      'Hmm... kanatte, ethra aanennu!',
      'Parayatte, ethra poyi?',
      'Aa, adutha chilavu vannallo!',
      'Nokkatte, innu ethra poyennu.',
    ],
    polite: [
      'Ready to log your expense.',
      'Enter the amount and category to update your budget.',
    ],
  },
  open_edit: {
    sarcastic: [
      'Entha, kanakku thettiyo?',
      'Aa, kanakku onnu sheriyaakkam.',
      'Ethra aayirunnu sherikkum?',
    ],
    polite: [
      'Updating your recorded expense.',
      'Adjust the details to keep your ledger accurate.',
    ],
  },
  negative_balance: {
    sarcastic: [
      'Ithu kazhinjal balance negative aakum!',
      'Salary kazhinju pokum ketto!',
    ],
    polite: [
      'This expense would push your monthly balance below ₹0.',
    ],
  },
  zero_balance: {
    sarcastic: [
      'Ithu ezhuthiyaal balance ₹0 aakum!',
    ],
    polite: [
      'This expense will bring your remaining balance to ₹0.',
    ],
  },
  savings_breach: {
    sarcastic: [
      'Savinginte karyam marakkalle!',
      'Ithu kazhinjal saving kurayum ketto.',
      'Budget onnu nokkiyittu pore?',
    ],
    polite: [
      'This expense dips into your savings target.',
    ],
  },
  no_spendable: {
    sarcastic: [
      'Spendable baaki ₹0 aakum! Sookshicho.',
      'Budget onnu nokkiyittu pore?',
    ],
    polite: [
      'This uses up your remaining spendable budget.',
    ],
  },
  significant_reduction: {
    sarcastic: [
      'Savinginte karyam marakkalle!',
      'Ithu kazhinjal baaki allowance kurayum.',
    ],
    polite: [
      'This noticeably reduces your remaining daily allowance.',
    ],
  },
  large_expense: {
    sarcastic: [
      'Ente ponno! Ithrem paisayo?',
      'Ithu kurachu kooduthal aanallo!',
      'Onnu aalochichittu pore?',
    ],
    polite: [
      'That is a large expense relative to your remaining budget.',
    ],
  },
  category_food: {
    sarcastic: [
      'Foodinte karyathil compromise illa alle?',
      'Vayar nirayanam, purse kaaliyakaruthu!',
      'Aa, foodinu aanalle!',
    ],
    polite: [
      'Logging a Food expense.',
    ],
  },
  category_shopping: {
    sarcastic: [
      'Ithokke athyavashyam aayirunno?',
      'Shoppinginu oru kuravum illa alle?',
      'Purse onnu nokkiyittu pore?',
    ],
    polite: [
      'Logging a Shopping expense.',
    ],
  },
  small_affordable: {
    sarcastic: [
      'Aa, ithu kuzhappamilla.',
      'Ithokke namukku manage cheyyam.',
      'Kollam, valiya chilavilla.',
    ],
    polite: [
      'This fits comfortably within your current budget.',
    ],
  },
  general: {
    sarcastic: [
      'Nokkatte, kanakku sheriyaano ennu.',
    ],
    polite: [
      'Reviewing how this fits your budget.',
    ],
  },
};

function pickNonRecent(bucketKey, mode, recentKeys) {
  const list = EXPENSE_ENTRY_DIALOGUES[bucketKey]?.[mode] || EXPENSE_ENTRY_DIALOGUES.general[mode];
  const indexed = list.map((text, idx) => ({ key: `${bucketKey}_${mode}_${idx}`, text }));
  const nonRecent = indexed.filter((item) => !recentKeys.includes(item.key));
  return nonRecent[0] || indexed[0];
}

export function selectExpenseEntryDialogue({
  expenses = [],
  settings,
  selectedMonthKey,
  draftAmount = '',
  draftCategory = 'Other',
  draftDate = '',
  expenseToEdit = null,
  event = 'expense_form_opened',
  sarcasmEnabled = true,
  recentKeys = [],
  now = new Date(),
}) {
  const mode = sarcasmEnabled ? 'sarcastic' : 'polite';

  if (event === 'expense_form_opened') {
    const picked = pickNonRecent('open_add', mode, recentKeys);
    return {
      ...picked,
      classification: 'open_add',
      expression: 'neutral',
    };
  }

  if (event === 'expense_edit_opened') {
    const picked = pickNonRecent('open_edit', mode, recentKeys);
    return {
      ...picked,
      classification: 'open_edit',
      expression: 'neutral',
    };
  }

  const projection = projectExpenseMetrics({
    expenses,
    settings,
    selectedMonthKey,
    draftAmount,
    draftCategory,
    draftDate,
    expenseToEdit,
    now,
  });

  const ctx = classifyFinancialContext({
    settings,
    metrics: projection.projectedMetrics,
    selectedMonthKey: projection.affectedMonthKey,
    now,
  });

  const catLower = String(draftCategory || '').toLowerCase();
  let bucketKey = 'general';
  let expression = deriveExpressionForContext(ctx.primaryContext);

  // Strict priority hierarchy for projected expense entry
  if (projection.numericAmount > 0 && projection.projectedMetrics.moneyLeft < 0 && ctx.salary > 0) {
    bucketKey = 'negative_balance';
    expression = 'mood_shocked';
  } else if (projection.numericAmount > 0 && projection.projectedMetrics.moneyLeft === 0 && ctx.salary > 0) {
    bucketKey = 'zero_balance';
    expression = 'mood_shocked';
  } else if (projection.numericAmount > 0 && projection.projectedMetrics.isOverBudget && ctx.savingsTarget > 0) {
    bucketKey = 'savings_breach';
    expression = 'mood_shocked';
  } else if (projection.numericAmount > 0 && projection.projectedMetrics.spendableForTarget <= 0 && ctx.salary > 0) {
    bucketKey = 'no_spendable';
    expression = 'mood_judging';
  } else if (projection.numericAmount > 0 && projection.spendableReductionRatio >= 0.35) {
    bucketKey = 'significant_reduction';
    expression = 'mood_judging';
  } else if (projection.affordability === 'large_relative') {
    bucketKey = 'large_expense';
    expression = 'mood_judging';
  } else if (catLower === 'food' && (event === 'expense_category_selected' || projection.numericAmount > 0)) {
    bucketKey = 'category_food';
    expression = projection.affordability === 'small_affordable' ? 'mood_saved' : 'neutral';
  } else if (catLower === 'shopping' && (event === 'expense_category_selected' || projection.numericAmount > 0)) {
    bucketKey = 'category_shopping';
    expression = 'mood_judging';
  } else if (projection.affordability === 'small_affordable') {
    bucketKey = 'small_affordable';
    expression = 'mood_saved';
  }

  const picked = pickNonRecent(bucketKey, mode, recentKeys);
  return {
    ...picked,
    classification: `${bucketKey}_${catLower}`,
    expression,
    projection,
  };
}
