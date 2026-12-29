import React, { useCallback, useEffect, useRef, useState } from 'react';
import SpeechBubble from '@/features/mascot/components/SpeechBubble';
import UncleModel from '@/features/mascot/UncleModel';
import { useMascotAnimator } from '@/features/mascot/hooks/useMascotAnimator';
import { selectMascotDialogue } from '@/features/mascot/utils/dialogueEngine';
import { deriveMascotMood } from '@/features/mascot/utils/mascotMood';

export default function MascotStage({
  settings,
  budgetMetrics,
  selectedMonthKey,
  sarcasmEnabled,
  mascotEvent = null,
  isSuppressed = false,
  splashActive = false,
  mascotAnchorRef = null,
}) {
  const mood = deriveMascotMood(budgetMetrics, settings, selectedMonthKey);
  const hasList = budgetMetrics.monthExpenses.length > 0;

  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [activeText, setActiveText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isCalled, setIsCalled] = useState(false);

  // Greeting over the list, he fades out as soon as someone scrolls through it
  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const recentIdsRef = useRef([]);
  // Events from before this page opened are old news
  const lastEventSeqRef = useRef(mascotEvent?.seq || 0);
  const prevMoodRef = useRef(mood);
  const arrivalEventRef = useRef(null);
  const prevSarcasmRef = useRef(sarcasmEnabled);

  const pushRecentId = useCallback((id) => {
    if (!id) return;
    recentIdsRef.current = [id, ...recentIdsRef.current.filter((x) => x !== id)].slice(0, 4);
  }, []);

  const pickAndShowDialogue = useCallback(
    (eventType, lastExpense = null) => {
      const result = selectMascotDialogue({
        settings,
        metrics: budgetMetrics,
        selectedMonthKey,
        event: eventType,
        lastExpense,
        sarcasmEnabled,
        recentIds: recentIdsRef.current,
      });
      pushRecentId(result.id);
      setActiveText(result.text);
      setBubbleVisible(true);
    },
    [settings, budgetMetrics, selectedMonthKey, sarcasmEnabled, pushRecentId]
  );

  const handleArrived = useCallback(() => {
    const event = arrivalEventRef.current;
    arrivalEventRef.current = null;
    pickAndShowDialogue(event?.type || 'app_open', event?.expense || null);
  }, [pickAndShowDialogue]);

  const {
    animState,
    dismissed,
    isHiddenBySystem,
    reducedMotion,
    triggerReaction,
    triggerDismiss,
    triggerRestore,
    handleWalkedIn,
  } = useMascotAnimator({
    mood,
    isSpeaking: bubbleVisible || isTyping,
    isSuppressed,
    splashControlled: splashActive,
    stepsAway: hasList,
    onArrived: handleArrived,
  });

  // React to explicit application events (expense added/edited/deleted, settings, month change)
  useEffect(() => {
    if (!mascotEvent || mascotEvent.seq === lastEventSeqRef.current) return;
    lastEventSeqRef.current = mascotEvent.seq;
    const justOverspent = mood === 'mood_shocked' && prevMoodRef.current !== 'mood_shocked';
    prevMoodRef.current = mood;

    // Once away, he only comes back when asked, or when the budget has just been broken
    if (dismissed && !isSuppressed && (mascotEvent.type === 'called' || justOverspent)) {
      const isCall = mascotEvent.type === 'called';
      arrivalEventRef.current = isCall ? { type: 'tap' } : mascotEvent;
      setIsCalled(true);
      triggerRestore();
      return;
    }
    if (dismissed || isSuppressed || animState === 'entering' || animState === 'hidden') return;

    pickAndShowDialogue(mascotEvent.type === 'called' ? 'tap' : mascotEvent.type, mascotEvent.expense || null);
    triggerReaction();
  }, [mascotEvent, mood, dismissed, isSuppressed, animState, pickAndShowDialogue, triggerReaction, triggerRestore]);

  // Refresh active dialogue tone if sarcasm mode changes while bubble is visible
  useEffect(() => {
    if (prevSarcasmRef.current !== sarcasmEnabled) {
      prevSarcasmRef.current = sarcasmEnabled;
      if (bubbleVisible && !dismissed && !isSuppressed) {
        pickAndShowDialogue('tap');
      }
    }
  }, [sarcasmEnabled, bubbleVisible, dismissed, isSuppressed, pickAndShowDialogue]);

  const handleTapMascot = () => {
    if (animState === 'entering' || animState === 'exiting') return;
    pickAndShowDialogue('tap');
    triggerReaction();
  };

  const handleDismiss = (e) => {
    e.stopPropagation();
    setBubbleVisible(false);
    setIsTyping(false);
    triggerDismiss();
  };

  // He has said his line. With a list under him, he leaves
  const handleBubbleDone = () => {
    setBubbleVisible(false);
    setIsCalled(false);
    if (hasList) triggerDismiss();
  };

  const handleRestore = () => {
    setBubbleVisible(false);
    setIsTyping(false);
    triggerRestore();
  };

  if (isHiddenBySystem) {
    return null;
  }

  if (dismissed && hasList) return null; // the list has its own button to call him

  if (dismissed) {
    return (
      <div className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={handleRestore}
          aria-label="Show Thankan Chettan"
          className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#1C1E24] text-[#111111] dark:text-[#F2F2F2] border border-[#E5E7EB] dark:border-[#41444C] px-2.5 py-1 text-[11px] font-medium shadow-md transition-transform active:scale-95 whitespace-nowrap"
        >
          <span>തങ്കൻ</span>
        </button>
      </div>
    );
  }

  if (animState === 'hidden') {
    return null;
  }

  return (
    <div
      className={`absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-end transition-[opacity,visibility] duration-200 ${
        splashActive || (isScrolled && !isCalled) ? 'opacity-0 invisible' : 'opacity-100'
      } ${hasList ? 'tap-through' : ''}`}
      aria-hidden={splashActive || (isScrolled && !isCalled) || undefined}
      aria-label="Thankan Chettan mascot area"
    >
      {/* Speech Bubble positioned to the left of Thankan Chettan, pointing toward his mouth */}
      <div className="absolute right-[calc(100%+6px)] top-[6px] pointer-events-none">
        <SpeechBubble
          text={activeText}
          visible={bubbleVisible && !splashActive}
          reducedMotion={reducedMotion}
          isPaused={isHiddenBySystem}
          onTypingStateChange={setIsTyping}
          holdMs={hasList ? 4000 : undefined}
          onAutoDismiss={handleBubbleDone}
        />
      </div>

      {/* Responsive full-body Thankan Chettan anchored directly above the + button */}
      <div
        ref={mascotAnchorRef}
        className="relative w-[64px] h-[128px] min-[380px]:w-[72px] min-[380px]:h-[144px] min-[430px]:w-[80px] min-[430px]:h-[160px] md:w-[84px] md:h-[168px] shrink-0"
      >
        <button
          type="button"
          onClick={handleTapMascot}
          tabIndex={hasList ? -1 : undefined}
          aria-label="Tap Thankan Chettan (തങ്കൻ ചേട്ടൻ) for another dialogue"
          className={`${
            splashActive ? 'pointer-events-none' : 'pointer-events-auto'
          } w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] rounded-xl`}
        >
          <UncleModel mood={mood} animState={animState} onArrived={handleWalkedIn} />
        </button>

        {/* Unobtrusive dismissal control outside the speech bubble */}
        {!hasList && !splashActive && animState !== 'entering' && animState !== 'exiting' && (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide Thankan Chettan"
            title="Hide Thankan Chettan"
            className="pointer-events-auto absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white/90 dark:bg-[#1C1E24]/90 border border-[#E5E7EB] dark:border-[#41444C] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-white flex items-center justify-center shadow-sm hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08]"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
