export function getCurrentMonthKey(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayDateStr(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateStr(now = new Date()) {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return getTodayDateStr(yesterday);
}

export function shiftMonthKey(monthKey, delta) {
  if (!monthKey || typeof monthKey !== 'string' || !monthKey.includes('-')) {
    return getCurrentMonthKey();
  }
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return getCurrentMonthKey();
  const d = new Date(y, m - 1 + delta, 1);
  return getCurrentMonthKey(d);
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || typeof monthKey !== 'string' || !monthKey.includes('-')) return '';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatExpenseDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string' || !dateStr.includes('-')) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getDaysInMonth(monthKey) {
  if (!monthKey || typeof monthKey !== 'string' || !monthKey.includes('-')) return 30;
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) return 30;
  return new Date(year, month, 0).getDate();
}

export function getRemainingDaysInMonth(monthKey, now = new Date()) {
  const daysInMonth = getDaysInMonth(monthKey);
  const currentKey = getCurrentMonthKey(now);

  if (monthKey === currentKey) {
    return Math.max(1, daysInMonth - now.getDate() + 1);
  }
  if (monthKey > currentKey) {
    return daysInMonth;
  }
  return 0;
}
