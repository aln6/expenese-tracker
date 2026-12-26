import { useCallback, useEffect, useRef, useState } from 'react';
import { SPLASH_TIMINGS } from '@/features/splash/constants/splashTimings';
import { markSplashCompletedInMemory } from '@/features/splash/utils/splashFrequency';

// Phases: 'logo' -> 'exiting' -> 'done'
export function useSplashSequence({ onComplete }) {
  const [phase, setPhase] = useState('logo');

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const startExit = useCallback(() => {
    setPhase((prev) => (prev === 'logo' ? 'exiting' : prev));
  }, []);

  useEffect(() => {
    if (phase === 'logo') {
      const timer = setTimeout(startExit, SPLASH_TIMINGS.logoHold);
      return () => clearTimeout(timer);
    }
    if (phase === 'exiting') {
      const timer = setTimeout(() => {
        markSplashCompletedInMemory();
        setPhase('done');
        onCompleteRef.current?.();
      }, SPLASH_TIMINGS.curtainDuration);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, startExit]);

  return { phase, skipSplash: startExit };
}
