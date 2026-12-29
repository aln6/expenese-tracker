import { useCallback, useEffect, useRef, useState } from 'react';

const PLAIN_MS = 2200;
const WITH_ACTION_MS = 6000; // time to read it and reach the button

export function useToast() {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismissToast = useCallback(() => {
    clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  /** `action` is optional: { label, onClick }. */
  const showToast = useCallback((message, action = null) => {
    clearTimeout(timerRef.current);
    setToast({ message, action });
    timerRef.current = setTimeout(() => setToast(null), action ? WITH_ACTION_MS : PLAIN_MS);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return { toast, showToast, dismissToast };
}
