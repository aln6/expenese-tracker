import { STORAGE_KEYS } from '@/constants/storage';
import { getTodayDateStr } from '@/utils/date';

let splashTriggeredThisLaunch = false;

export function shouldPlayDailySplash() {
  if (splashTriggeredThisLaunch) return false;
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }
  try {
    const today = getTodayDateStr();
    const lastSeen = localStorage.getItem(STORAGE_KEYS.SPLASH_LAST_SEEN);
    return lastSeen !== today;
  } catch {
    return false;
  }
}

export function markSplashSeenToday() {
  splashTriggeredThisLaunch = true;
  try {
    localStorage.setItem(STORAGE_KEYS.SPLASH_LAST_SEEN, getTodayDateStr());
  } catch {
    // Ignore private mode / quota errors
  }
}
