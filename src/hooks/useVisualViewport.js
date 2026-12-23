import { useEffect, useRef, useState } from 'react';

function readViewportMetrics() {
  if (typeof window === 'undefined') {
    return {
      height: 800,
      offsetTop: 0,
      keyboardHeight: 0,
      isKeyboardOpen: false,
      supported: false,
    };
  }

  const vv = window.visualViewport;
  const layoutHeight = window.innerHeight || document.documentElement.clientHeight || 800;

  if (!vv) {
    return {
      height: layoutHeight,
      offsetTop: 0,
      keyboardHeight: 0,
      isKeyboardOpen: false,
      supported: false,
    };
  }

  const visibleHeight = Math.round(vv.height);
  const offsetTop = Math.round(vv.offsetTop);
  const keyboardHeight = Math.max(0, Math.round(layoutHeight - (vv.height + vv.offsetTop)));
  const isKeyboardOpen = keyboardHeight > 100;

  return {
    height: visibleHeight,
    offsetTop,
    keyboardHeight,
    isKeyboardOpen,
    supported: true,
  };
}

export function useVisualViewport(enabled = true) {
  const [metrics, setMetrics] = useState(() => readViewportMetrics());
  const rafRef = useRef(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;

    const update = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        const next = readViewportMetrics();
        setMetrics((prev) =>
          prev.height === next.height &&
          prev.offsetTop === next.offsetTop &&
          prev.isKeyboardOpen === next.isKeyboardOpen
            ? prev
            : next
        );
      });
    };

    update();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [enabled]);

  return metrics;
}
