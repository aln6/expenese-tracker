import { useCallback, useEffect, useState } from 'react';
import { SARCASM_STORAGE_KEY } from '@/features/mascot/sarcasmLines';

const SYNC_EVENT = 'paisaevide-sarcasm-sync';

function readStoredSarcasm() {
  try {
    const raw = localStorage.getItem(SARCASM_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

function writeStoredSarcasm(next) {
  try {
    localStorage.setItem(SARCASM_STORAGE_KEY, String(Boolean(next)));
  } catch {
    // Ignore private mode / quota errors
  }
}

export function useSarcasmMode() {
  const [sarcasmEnabled, setSarcasmEnabledState] = useState(() => readStoredSarcasm());

  useEffect(() => {
    const handleSync = (e) => {
      if (typeof e?.detail === 'boolean') {
        setSarcasmEnabledState(e.detail);
      }
    };
    const handleStorage = (e) => {
      if (e.key === SARCASM_STORAGE_KEY) {
        setSarcasmEnabledState(readStoredSarcasm());
      }
    };
    window.addEventListener(SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setSarcasmEnabled = useCallback((valueOrUpdater) => {
    setSarcasmEnabledState((prev) => {
      const next =
        typeof valueOrUpdater === 'function' ? Boolean(valueOrUpdater(prev)) : Boolean(valueOrUpdater);
      writeStoredSarcasm(next);
      try {
        window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
      } catch {
        // Ignore if CustomEvent unavailable
      }
      return next;
    });
  }, []);

  const toggleSarcasm = useCallback(() => {
    setSarcasmEnabled((prev) => !prev);
  }, [setSarcasmEnabled]);

  return {
    sarcasmEnabled,
    setSarcasmEnabled,
    toggleSarcasm,
  };
}
