import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '@/constants/storage';

function readStoredTheme() {
  try {
    return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
  } catch {
    return false;
  }
}

export function useTheme() {
  const [isDark, setIsDark] = useState(() => readStoredTheme());

  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains('dark') !== isDark) {
      root.classList.toggle('dark', isDark);
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  return { isDark, setIsDark, toggleTheme };
}
