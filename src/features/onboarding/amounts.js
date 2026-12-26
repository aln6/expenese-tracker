import { getCurrentMonthKey, getDaysInMonth } from '@/utils/date';

const MAX_DIGITS = 9;

/** Keeps only the digits someone typed, so '₹30,000' becomes '30000'. */
export function toDigits(text) {
  return text
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_DIGITS);
}

export function perDay(monthlyAmount) {
  return Math.floor(monthlyAmount / getDaysInMonth(getCurrentMonthKey()));
}

export const SAVINGS_TOO_HIGH = 'This is more than your salary. Try a smaller amount.';
