import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAYA_SPLASH_TIMINGS } from '@/features/splash/constants/splashTimings';
import { markSplashSeenToday } from '@/features/splash/utils/splashFrequency';

export function useSplashSequence({ onComplete }) {
  const [phase, setPhase] = useState('playing'); // 'playing' | 'fading' | 'done'
  const [assetReady, setAssetReady] = useState(false);

  const timersRef = useRef([]);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  }, []);

  const finish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearTimers();
    markSplashSeenToday();
    setPhase('done');
    onCompleteRef.current?.();
  }, [clearTimers]);

  // Mark seen immediately on mount so reloads/StrictMode never re-trigger today
  useEffect(() => {
    markSplashSeenToday();
  }, []);

  // Safety guard: if chaya-splash.webp isn't ready within decodeTimeout (350ms), skip gracefully
  useEffect(() => {
    if (assetReady) return undefined;
    const guardTimer = setTimeout(() => {
      finish();
    }, CHAYA_SPLASH_TIMINGS.decodeTimeout);
    return () => clearTimeout(guardTimer);
  }, [assetReady, finish]);

  // Once asset is ready, run the 2150ms two-sip sequence + 250ms crossfade (~2400ms total)
  useEffect(() => {
    if (!assetReady) return undefined;
    let cancelled = false;

    const fadeTimer = setTimeout(() => {
      if (cancelled) return;
      setPhase('fading');
      const doneTimer = setTimeout(() => {
        if (!cancelled) finish();
      }, CHAYA_SPLASH_TIMINGS.fadeOutDuration);
      timersRef.current.push(doneTimer);
    }, CHAYA_SPLASH_TIMINGS.sipSequenceDuration);

    timersRef.current.push(fadeTimer);
    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [assetReady, clearTimers, finish]);

  const handleAssetReady = useCallback(() => {
    setAssetReady(true);
  }, []);

  const handleAssetError = useCallback(() => {
    finish();
  }, [finish]);

  return {
    phase,
    handleAssetReady,
    handleAssetError,
    skipSplash: finish,
  };
}
