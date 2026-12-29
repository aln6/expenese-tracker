import { useCallback, useEffect, useRef, useState } from 'react';
import { loadMascot } from '@/features/mascot/loadMascot';

// Match the lengths of the react_* and sip_chaya clips in thankan-chettan.glb
const REACTION_MS = 1150;
const SIP_MS = 2150;

// Persists across tab switches, modal open/close, and React StrictMode remounts
let sessionEntrancePlayed = false;

export function useMascotAnimator({
  mood = 'mood_payday',
  isSpeaking = false,
  isSuppressed = false,
  splashControlled = false,
  stepsAway = false,
  onArrived,
}) {
  // Where he would stand over the list, he greets once per visit and then keeps out of the way
  const [dismissed, setDismissed] = useState(() => sessionEntrancePlayed && stepsAway);
  const [animState, setAnimState] = useState(() =>
    sessionEntrancePlayed ? 'idle' : 'hidden'
  );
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

  const reactionTimerRef = useRef(null);
  const entranceTimersRef = useRef([]);
  const clearEntranceTimers = useCallback(() => {
    for (const id of entranceTimersRef.current) clearTimeout(id);
    entranceTimersRef.current = [];
  }, []);

  // He stays hidden until the model is ready, then walks in from the right edge of the window.
  // UncleModel reports when he has reached his spot (or straight away if 3D is unavailable).
  const runEntranceSequence = useCallback(() => {
    clearEntranceTimers();
    let cancelled = false;
    setAnimState('hidden');
    loadMascot()
      .catch(() => {})
      .then(() => {
        if (!cancelled) setAnimState('entering');
      });
    return () => {
      cancelled = true;
      clearEntranceTimers();
    };
  }, [clearEntranceTimers]);

  const handleWalkedIn = useCallback(() => {
    sessionEntrancePlayed = true;
    setAnimState('idle');
    // Speak only once he is standing still
    const greetTimer = setTimeout(() => onArrivedRef.current?.(), 180);
    entranceTimersRef.current.push(greetTimer);
  }, []);

  useEffect(() => {
    if (splashControlled) {
      loadMascot().catch(() => {}); // ready to walk in as soon as the splash lifts
      setAnimState('hidden');
      return undefined;
    }
    if (!sessionEntrancePlayed) return runEntranceSequence();
    setAnimState('idle');
    return undefined;
  }, [runEntranceSequence, splashControlled]);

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
    setAnimState('reacting');
    clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = setTimeout(() => {
      setAnimState((prev) => (prev === 'reacting' ? 'idle' : prev));
    }, REACTION_MS);
  }, [dismissed, isSuppressed, reducedMotion]);

  const triggerDismiss = useCallback(() => {
    clearEntranceTimers();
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
    runEntranceSequence();
  }, [runEntranceSequence]);

  const paused =
    dismissed || isSuppressed || splashControlled || isHidden || keyboardOpen || reducedMotion;

  // Periodic chaya drinking every 20-35s during calm moods (deferred if speaking/reacting)
  useEffect(() => {
    const canSip = mood === 'mood_payday' || mood === 'mood_saved';
    if (!canSip || paused) {
      setAnimState((prev) => (prev === 'drinking' ? 'idle' : prev));
      return undefined;
    }

    let timer;
    const scheduleSip = () => {
      timer = setTimeout(() => {
        if (animStateRef.current !== 'idle' || isSpeakingRef.current) {
          scheduleSip();
          return;
        }
        setAnimState('drinking');
        timer = setTimeout(() => {
          setAnimState((prev) => (prev === 'drinking' ? 'idle' : prev));
          scheduleSip();
        }, SIP_MS);
      }, 20000 + Math.random() * 15000);
    };

    scheduleSip();
    return () => clearTimeout(timer);
  }, [mood, paused]);

  const effectiveState = isSpeaking && animState === 'idle' ? 'speaking' : animState;

  return {
    animState: effectiveState,
    dismissed,
    isHiddenBySystem: isSuppressed || isHidden || keyboardOpen,
    reducedMotion,
    triggerReaction,
    triggerDismiss,
    triggerRestore,
    handleWalkedIn,
  };
}
