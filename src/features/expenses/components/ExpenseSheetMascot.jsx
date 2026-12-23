import React, { useEffect, useRef, useState } from 'react';
import SpeechBubble from '@/features/mascot/components/SpeechBubble';
import ThankanChettan2D from '@/features/mascot/components/ThankanChettan2D';
import { MOOD_POSE_SRC } from '@/features/mascot/constants/mascotAssets';
import { selectExpenseEntryDialogue } from '@/features/mascot/utils/expenseDialogueEngine';
import { parsePositiveRupeeAmount } from '@/utils/currency';

export default function ExpenseSheetMascot({
  isOpen,
  isEditMode,
  viewport,
  expenses,
  settings,
  selectedMonthKey,
  draftAmount,
  draftCategory,
  draftDate,
  expenseToEdit,
  sarcasmEnabled,
}) {
  const [dialogue, setDialogue] = useState(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [animState, setAnimState] = useState('idle');

  const recentKeysRef = useRef([]);
  const lastClassRef = useRef('');
  const prevCategoryRef = useRef(draftCategory);
  const wasHiddenByKeyboardRef = useRef(false);

  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pushKey = (key) => {
    if (!key) return;
    recentKeysRef.current = [key, ...recentKeysRef.current.filter((k) => k !== key)].slice(0, 4);
  };

  // Initial opening dialogue when sheet opens
  useEffect(() => {
    if (!isOpen) {
      setDialogue(null);
      setBubbleVisible(false);
      lastClassRef.current = '';
      wasHiddenByKeyboardRef.current = false;
      return;
    }

    const initial = selectExpenseEntryDialogue({
      expenses,
      settings,
      selectedMonthKey,
      expenseToEdit,
      event: isEditMode ? 'expense_edit_opened' : 'expense_form_opened',
      sarcasmEnabled,
      recentKeys: recentKeysRef.current,
    });
    pushKey(initial.key);
    lastClassRef.current = initial.classification;
    prevCategoryRef.current = draftCategory;
    setDialogue(initial);
    setBubbleVisible(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isEditMode, expenseToEdit]);

  // Debounced (700ms) projected evaluation when amount or date changes
  useEffect(() => {
    if (!isOpen) return undefined;
    const numeric = parsePositiveRupeeAmount(draftAmount);
    if (numeric <= 0) return undefined;

    const timer = setTimeout(() => {
      const next = selectExpenseEntryDialogue({
        expenses,
        settings,
        selectedMonthKey,
        draftAmount,
        draftCategory,
        draftDate,
        expenseToEdit,
        event: 'expense_amount_entered',
        sarcasmEnabled,
        recentKeys: recentKeysRef.current,
      });

      if (next.classification !== lastClassRef.current) {
        lastClassRef.current = next.classification;
        pushKey(next.key);
        setDialogue(next);
        setBubbleVisible(true);
        if (!reducedMotion) {
          setAnimState('reacting');
          setTimeout(() => setAnimState('idle'), 240);
        }
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [
    isOpen,
    draftAmount,
    draftCategory,
    draftDate,
    expenses,
    settings,
    selectedMonthKey,
    expenseToEdit,
    sarcasmEnabled,
    reducedMotion,
  ]);

  // Category selection reaction (does not override critical projected warnings)
  useEffect(() => {
    if (!isOpen) return;
    if (prevCategoryRef.current === draftCategory) return;
    prevCategoryRef.current = draftCategory;

    const next = selectExpenseEntryDialogue({
      expenses,
      settings,
      selectedMonthKey,
      draftAmount,
      draftCategory,
      draftDate,
      expenseToEdit,
      event: 'expense_category_selected',
      sarcasmEnabled,
      recentKeys: recentKeysRef.current,
    });

    if (next.classification !== lastClassRef.current) {
      lastClassRef.current = next.classification;
      pushKey(next.key);
      setDialogue(next);
      setBubbleVisible(true);
    }
  }, [
    isOpen,
    draftCategory,
    draftAmount,
    draftDate,
    expenses,
    settings,
    selectedMonthKey,
    expenseToEdit,
    sarcasmEnabled,
  ]);

  // Keyboard-aware visibility: hide if insufficient vertical space, restore without replaying opening
  const hasSpace = !viewport?.isKeyboardOpen || (viewport?.height || 0) >= 540;
  useEffect(() => {
    if (!hasSpace) {
      wasHiddenByKeyboardRef.current = true;
    } else if (wasHiddenByKeyboardRef.current) {
      wasHiddenByKeyboardRef.current = false;
    }
  }, [hasSpace]);

  if (!isOpen || !hasSpace) {
    return null;
  }

  const activeSrc =
    MOOD_POSE_SRC[dialogue?.expression] || MOOD_POSE_SRC.neutral;

  return (
    <div
      className={`pointer-events-none absolute bottom-full right-3 z-10 flex items-end transition-opacity duration-200 ${
        reducedMotion ? '' : 'chaya-splash-fade-in'
      }`}
      aria-hidden="true"
    >
      {/* Speech bubble extending toward the left of Thankan Chettan */}
      <div className="absolute right-[calc(100%+4px)] top-[4px] pointer-events-none">
        <SpeechBubble
          text={dialogue?.text || ''}
          visible={bubbleVisible && Boolean(dialogue?.text)}
          reducedMotion={reducedMotion}
          isPaused={false}
          tailDirection="right"
          onAutoDismiss={() => setBubbleVisible(false)}
        />
      </div>

      {/* Standing on the top-right edge of the bottom sheet (100-116px) */}
      <div
        className={
          viewport?.isKeyboardOpen
            ? 'w-[48px] h-[96px] shrink-0'
            : 'w-[54px] h-[108px] sm:w-[58px] sm:h-[116px] shrink-0'
        }
      >
        <ThankanChettan2D
          src={activeSrc}
          animState={animState}
          shouldBreathe={!reducedMotion}
        />
      </div>
    </div>
  );
}
