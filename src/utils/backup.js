import { STORAGE_KEYS } from '@/constants/storage';
import { loadBudgetState, normalizeBudgetState } from '@/utils/budget';
import { getTodayDateStr } from '@/utils/date';

const APP_ID = 'paisa-evide';

/** Saves everything to a file. Resolves to false if the person closed the share sheet. */
export async function saveBackup() {
  const backup = {
    app: APP_ID,
    version: 1,
    savedOn: getTodayDateStr(),
    budget: loadBudgetState(),
    sarcasm: localStorage.getItem(STORAGE_KEYS.SARCASM),
  };
  const name = `paisa-evide-backup-${backup.savedOn}.json`;
  const file = new File([JSON.stringify(backup, null, 2)], name, { type: 'application/json' });

  // An iPhone Home Screen app can't download files, but it can share one to Files
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error?.name === 'AbortError') return false;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

/** Reads a backup file's text. Returns null if it isn't one of ours. */
export function readBackup(text) {
  try {
    const parsed = JSON.parse(text);
    if (parsed?.app !== APP_ID || !Array.isArray(parsed?.budget?.expenses)) return null;
    return {
      savedOn: typeof parsed.savedOn === 'string' ? parsed.savedOn : '',
      budget: normalizeBudgetState(parsed.budget),
      sarcasm: parsed.sarcasm === 'true' || parsed.sarcasm === 'false' ? parsed.sarcasm : null,
    };
  } catch {
    return null;
  }
}

/** Replaces what is on this device with the backup, then restarts the app. */
export function restoreBackup({ budget, sarcasm }) {
  localStorage.setItem(STORAGE_KEYS.MONTHLY_BUDGET, JSON.stringify(budget));
  if (sarcasm) localStorage.setItem(STORAGE_KEYS.SARCASM, sarcasm);
  window.location.reload();
}
