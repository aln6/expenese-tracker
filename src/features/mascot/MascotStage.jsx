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

  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [activeText, setActiveText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // He stands over the end of the list, so he steps aside while someone scrolls through it
  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const recentIdsRef = useRef([]);
  const lastEventSeqRef = useRef(0);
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
    pickAndShowDialogue('app_open');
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
    onArrived: handleArrived,
  });

  // React to explicit application events (expense added/edited/deleted, settings, month change)
  useEffect(() => {
    if (!mascotEvent || mascotEvent.seq === lastEventSeqRef.current) return;
    lastEventSeqRef.current = mascotEvent.seq;
    if (dismissed || isSuppressed || animState === 'entering' || animState === 'hidden') return;

    pickAndShowDialogue(mascotEvent.type, mascotEvent.expense || null);
    triggerReaction();
  }, [mascotEvent, dismissed, isSuppressed, animState, pickAndShowDialogue, triggerReaction]);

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

  const handleRestore = () => {
    setBubbleVisible(false);
    setIsTyping(false);
    triggerRestore();
  };

  if (isHiddenBySystem) {
    return null;
  }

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
        splashActive || isScrolled ? 'opacity-0 invisible' : 'opacity-100'
      }`}
      aria-hidden={splashActive || isScrolled || undefined}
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
          onAutoDismiss={() => setBubbleVisible(false)}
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
          aria-label="Tap Thankan Chettan (തങ്കൻ ചേട്ടൻ) for another dialogue"
          className={`${
            splashActive ? 'pointer-events-none' : 'pointer-events-auto'
          } w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] rounded-xl`}
        >
          <UncleModel mood={mood} animState={animState} onArrived={handleWalkedIn} />
        </button>

        {/* Unobtrusive dismissal control outside the speech bubble */}
        {!splashActive && animState !== 'entering' && animState !== 'exiting' && (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Hide Thankan Chettan"
            title="Hide Thankan Chettan"
            className="pointer-events-auto absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white/90 dark:bg-[#1C1E24]/90 border border-[#E5E7EB] dark:border-[#41444C] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-white flex items-center justify-center shadow-sm opacity-65 hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08]"
          >
            <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
