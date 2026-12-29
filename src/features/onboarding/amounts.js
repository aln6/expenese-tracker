import { getCurrentMonthKey, getDaysInMonth } from '@/utils/date';

export function perDay(monthlyAmount) {
  return Math.floor(monthlyAmount / getDaysInMonth(getCurrentMonthKey()));
}

export const SAVINGS_TOO_HIGH = 'This is more than your salary. Try a smaller amount.';
