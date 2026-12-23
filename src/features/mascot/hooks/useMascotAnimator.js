import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BLINK_SRC,
  CHAYA_SEQUENCE,
  LAZY_SOURCES,
  MOOD_POSE_SRC,
  PRELOAD_SOURCES,
  preloadImages,
} from '@/features/mascot/constants/mascotAssets';

// Persists across tab switches, modal open/close, and React StrictMode remounts
let sessionEntrancePlayed = false;

export function useMascotAnimator({
  mood = 'mood_payday',
  isSpeaking = false,
  isSuppressed = false,
  splashControlled = false,
  onArrived,
}) {
  const [dismissed, setDismissed] = useState(false);
  const [animState, setAnimState] = useState(() =>
    sessionEntrancePlayed ? 'idle' : 'hidden'
  );
  const [chayaStep, setChayaStep] = useState(-1);
  const [isHidden, setIsHidden] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const animStateRef = useRef(animState);
  animStateRef.current = animState;

  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;

  const onArrivedRef = useRef(onArrived);
  onArrivedRef.current = onArrived;

  const entranceTimersRef = useRef([]);
  const clearEntranceTimers = useCallback(() => {
    for (const id of entranceTimersRef.current) clearTimeout(id);
    entranceTimersRef.current = [];
  }, []);

  const runEntranceSequence = useCallback(
    (forceReplay = false) => {
      clearEntranceTimers();
      if (reducedMotion) {
        sessionEntrancePlayed = true;
        setAnimState('idle');
        if (forceReplay || !sessionEntrancePlayed) {
          onArrivedRef.current?.();
        }
        return;
      }

      setAnimState('hidden');
      let cancelled = false;

      // Stage 1: Settle + ensure critical assets decoded (~270ms)
      const readyPromise = preloadImages(PRELOAD_SOURCES);
      const settleTimer = setTimeout(() => {
        readyPromise.then(() => {
          if (cancelled) return;
          // Stage 2: Smooth right-edge entrance (1000ms)
          setAnimState('entering');
          const arriveTimer = setTimeout(() => {
            if (cancelled) return;
            sessionEntrancePlayed = true;
            // Stage 3: Settle into idle above + button
            setAnimState('idle');
            // Stage 4: Wait ~180ms after arrival before showing greeting bubble
            const greetTimer = setTimeout(() => {
              if (!cancelled) onArrivedRef.current?.();
            }, 180);
            entranceTimersRef.current.push(greetTimer);
          }, 1000);
          entranceTimersRef.current.push(arriveTimer);
        });
      }, 270);

      entranceTimersRef.current.push(settleTimer);
      return () => {
        cancelled = true;
        clearEntranceTimers();
      };
    },
    [clearEntranceTimers, reducedMotion]
  );

  const wasSplashControlledRef = useRef(splashControlled);

  // Defer non-active expression & chaya preloading until browser is idle so startup paint is unblocked
  useEffect(() => {
    let idleId;
    let lazyTimer;
    const warmMascotAssets = () => {
      preloadImages(PRELOAD_SOURCES);
      preloadImages(LAZY_SOURCES);
    };

    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warmMascotAssets);
    } else {
      lazyTimer = setTimeout(warmMascotAssets, 800);
    }

    if (splashControlled) {
      sessionEntrancePlayed = true;
      setAnimState('idle');
      return () => {
        if (idleId && typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
        }
        if (lazyTimer) clearTimeout(lazyTimer);
      };
    }

    let cleanupEntrance;
    if (!sessionEntrancePlayed) {
      cleanupEntrance = runEntranceSequence(false);
    } else {
      setAnimState('idle');
    }

    return () => {
      cleanupEntrance?.();
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (lazyTimer) clearTimeout(lazyTimer);
    };
  }, [runEntranceSequence, splashControlled]);

  // Trigger context-aware financial dialogue briefly after splash hands off to dashboard
  useEffect(() => {
    if (wasSplashControlledRef.current && !splashControlled) {
      wasSplashControlledRef.current = false;
      const handoffTimer = setTimeout(() => {
        onArrivedRef.current?.();
      }, 220);
      return () => clearTimeout(handoffTimer);
    }
    return undefined;
  }, [splashControlled]);

  // Background visibility, reduced-motion, and mobile virtual-keyboard listeners
  useEffect(() => {
    const handleVisibility = () => {
      setIsHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const handleMotion = (e) => setReducedMotion(e.matches);
    mq?.addEventListener?.('change', handleMotion);

    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const handleViewport = () => {
      if (!vv) return;
      const isKb = vv.height < window.innerHeight * 0.75;
      setKeyboardOpen(isKb);
    };
    vv?.addEventListener?.('resize', handleViewport);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      mq?.removeEventListener?.('change', handleMotion);
      vv?.removeEventListener?.('resize', handleViewport);
    };
  }, []);

  const triggerReaction = useCallback(() => {
    if (dismissed || isSuppressed || reducedMotion) return;
    if (animStateRef.current === 'entering' || animStateRef.current === 'exiting') return;
    setChayaStep(-1);
    setAnimState('reacting');
    const timer = setTimeout(() => {
      setAnimState((prev) => (prev === 'reacting' ? 'idle' : prev));
    }, 360);
    return () => clearTimeout(timer);
  }, [dismissed, isSuppressed, reducedMotion]);

  const triggerDismiss = useCallback(() => {
    clearEntranceTimers();
    setChayaStep(-1);
    if (reducedMotion) {
      setDismissed(true);
      setAnimState('hidden');
      return;
    }
    setAnimState('exiting');
    const timer = setTimeout(() => {
      setDismissed(true);
      setAnimState('hidden');
    }, 320);
    entranceTimersRef.current.push(timer);
  }, [clearEntranceTimers, reducedMotion]);

  const triggerRestore = useCallback(() => {
    setDismissed(false);
    runEntranceSequence(true);
  }, [runEntranceSequence]);

  const paused =
    dismissed || isSuppressed || splashControlled || isHidden || keyboardOpen || reducedMotion;

  // Natural blinking every 4-7s (only when idle)
  useEffect(() => {
    if (paused) return undefined;

    let startTimer;
    let endTimer;

    const scheduleBlink = () => {
      const delay = 4000 + Math.random() * 3000;
      startTimer = setTimeout(() => {
        if (animStateRef.current === 'idle' && !isSpeakingRef.current) {
          setAnimState('blinking');
          endTimer = setTimeout(() => {
            setAnimState((prev) => (prev === 'blinking' ? 'idle' : prev));
            scheduleBlink();
          }, 115);
        } else {
          scheduleBlink();
        }
      }, delay);
    };

    scheduleBlink();
    return () => {
      clearTimeout(startTimer);
      clearTimeout(endTimer);
    };
  }, [paused]);

  // Periodic chaya drinking every 20-35s during calm moods (deferred if speaking/reacting)
  useEffect(() => {
    const canSip = mood === 'mood_payday' || mood === 'mood_saved';
    if (!canSip || paused) {
      setChayaStep(-1);
      setAnimState((prev) => (prev === 'drinking' ? 'idle' : prev));
      return undefined;
    }

    let startTimer;
    let stepTimer;
    let cancelled = false;

    const runStep = (idx) => {
      if (cancelled) return;
      if (
        idx >= CHAYA_SEQUENCE.length ||
        isSpeakingRef.current ||
        animStateRef.current === 'reacting' ||
        animStateRef.current === 'exiting'
      ) {
        setChayaStep(-1);
        setAnimState((prev) => (prev === 'drinking' ? 'idle' : prev));
        scheduleSip();
        return;
      }
      setAnimState('drinking');
      setChayaStep(idx);
      const duration = idx === 1 || idx === 2 ? 440 : 150;
      stepTimer = setTimeout(() => runStep(idx + 1), duration);
    };

    const scheduleSip = () => {
      const delay = 20000 + Math.random() * 15000;
      startTimer = setTimeout(() => {
        if (animStateRef.current === 'idle' && !isSpeakingRef.current) {
          runStep(0);
        } else {
          scheduleSip();
        }
      }, delay);
    };

    scheduleSip();
    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      clearTimeout(stepTimer);
    };
  }, [mood, paused]);

  // Active image frame by priority
  let activeSrc = MOOD_POSE_SRC[mood] || MOOD_POSE_SRC.neutral;
  if (animState === 'drinking' && chayaStep >= 0 && CHAYA_SEQUENCE[chayaStep]) {
    activeSrc = CHAYA_SEQUENCE[chayaStep];
  } else if (animState === 'blinking') {
    activeSrc = BLINK_SRC;
  }

  const effectiveState = isSpeaking && animState === 'idle' ? 'speaking' : animState;

  return {
    activeSrc,
    animState: effectiveState,
    dismissed,
    isHiddenBySystem: isSuppressed || isHidden || keyboardOpen,
    reducedMotion,
    shouldBreathe: !paused && (effectiveState === 'idle' || effectiveState === 'speaking'),
    triggerReaction,
    triggerDismiss,
    triggerRestore,
  };
}
