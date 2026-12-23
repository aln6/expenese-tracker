import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(duration = 2200) {
  const [toastMessage, setToastMessage] = useState('');
  const timerRef = useRef(null);
  const toastIdRef = useRef(0);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToastMessage('');
  }, []);

  const showToast = useCallback(
    (msg) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      const nextId = toastIdRef.current + 1;
      toastIdRef.current = nextId;
      setToastMessage(msg);

      timerRef.current = setTimeout(() => {
        if (toastIdRef.current === nextId) {
          setToastMessage('');
          timerRef.current = null;
        }
      }, duration);
    },
    [duration]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { toastMessage, showToast, dismissToast };
}
