import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAYA_SPLASH_TIMINGS } from '@/features/splash/constants/splashTimings';
import { markSplashCompletedInMemory } from '@/features/splash/utils/splashFrequency';

// States: 'initializing' -> 'splash-active' -> 'splash-exiting' -> 'dashboard-ready'
export function useSplashSequence({ onComplete }) {
  const [phase, setPhase] = useState('initializing');
  const [mode, setMode] = useState('animated'); // 'animated' | 'static-fallback' | 'none'

  const timersRef = useRef([]);
  const completedRef = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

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
    markSplashCompletedInMemory();
    setPhase('dashboard-ready');
    onCompleteRef.current?.();
  }, [clearTimers]);

  const startExitTransition = useCallback(() => {
    if (completedRef.current) return;
    setPhase('splash-exiting');
    const doneTimer = setTimeout(finish, CHAYA_SPLASH_TIMINGS.fadeOutDuration);
    timersRef.current.push(doneTimer);
  }, [finish]);

  // If animated chaya-splash.webp doesn't load within 1200ms, fall back to static pose
  useEffect(() => {
    if (phase !== 'initializing' || mode !== 'animated') return undefined;

    const loadGuard = setTimeout(() => {
      if (modeRef.current === 'animated') {
        setMode('static-fallback');
        setPhase('splash-active');
      }
    }, CHAYA_SPLASH_TIMINGS.animationLoadTimeout);

    return () => clearTimeout(loadGuard);
  }, [phase, mode]);

  // Drive playback duration once active
  useEffect(() => {
    if (phase !== 'splash-active') return undefined;

    const holdDuration =
      mode === 'animated'
        ? CHAYA_SPLASH_TIMINGS.sipSequenceDuration
        : CHAYA_SPLASH_TIMINGS.staticFallbackHold;

    const exitTimer = setTimeout(startExitTransition, holdDuration);
    timersRef.current.push(exitTimer);

    return () => {
      clearTimeout(exitTimer);
    };
  }, [phase, mode, startExitTransition]);

  useEffect(() => clearTimers, [clearTimers]);

  const handleAnimatedReady = useCallback(() => {
    if (completedRef.current) return;
    setMode('animated');
    setPhase((prev) => (prev === 'initializing' ? 'splash-active' : prev));
  }, []);

  const handleAnimatedError = useCallback(() => {
    if (completedRef.current) return;
    setMode('static-fallback');
    setPhase((prev) => (prev === 'initializing' ? 'splash-active' : prev));
  }, []);

  const handleFallbackError = useCallback(() => {
    setMode('none');
    finish();
  }, [finish]);

  return {
    phase,
    mode,
    handleAnimatedReady,
    handleAnimatedError,
    handleFallbackError,
    skipSplash: finish,
  };
}
