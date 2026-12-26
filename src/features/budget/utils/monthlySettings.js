import { getCurrentMonthKey, shiftMonthKey } from '@/utils/date';

/**
 * Salary and savings target for a month: the latest change made in or before it.
 * Months before the first change use the base `state.settings`.
 */
export function settingsForMonth(state, monthKey) {
  let latest = null;
  for (const key of Object.keys(state.monthlySettings)) {
    if (key <= monthKey && (latest === null || key > latest)) latest = key;
  }
  return latest === null ? state.settings : state.monthlySettings[latest];
}

/**
 * Changes a month's settings. A change to the current month carries on into later months;
 * a change to a past month stays in that month.
 */
export function withMonthSettings(state, monthKey, partial, now = new Date()) {
  const current = settingsForMonth(state, monthKey);
  const next = { ...current, ...partial };
  if (next.salary === current.salary && next.savingsTarget === current.savingsTarget) return state;

  const monthlySettings = { ...state.monthlySettings, [monthKey]: next };
  const following = shiftMonthKey(monthKey, 1);
  if (monthKey < getCurrentMonthKey(now) && !monthlySettings[following]) {
    monthlySettings[following] = settingsForMonth(state, following);
  }
  return { ...state, monthlySettings };
}
