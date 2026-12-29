import React, { useEffect, useRef, useState } from 'react';
import UncleModel from '@/features/mascot/UncleModel';
import AmountInput from '@/features/onboarding/components/AmountInput';
import PrimaryButton from '@/features/onboarding/components/PrimaryButton';
import StepHeader from '@/features/onboarding/components/StepHeader';
import { CHAT_TEXT } from '@/features/onboarding/onboardingSteps';
import { MAX_NAME_LENGTH } from '@/utils/budget';

const REACTION_MS = 1150;
const COMPACT_HEIGHT = 540; // below this (keyboard open), he makes room for the question
const TIGHT_HEIGHT = 400; // below this (keyboard on a small phone), his bubble does too

/** Name and salary: Thankan Chettan asks from behind the panel where the answer goes. */
export default function ChatStep({
  step,
  index,
  name,
  salary,
  error,
  viewportHeight,
  isRevealed,
  hasArrived,
  onArrived,
  onChangeName,
  onChangeSalary,
  onBack,
  onSubmit,
  onRestore,
}) {
  const text = CHAT_TEXT[step];
  const questionRef = useRef(null);
  const shownStepRef = useRef(step);
  const [animState, setAnimState] = useState(hasArrived ? 'idle' : 'entering');

  // On a new question he reacts to the last answer, and screen readers hear the question
  useEffect(() => {
    if (shownStepRef.current === step) return undefined;
    shownStepRef.current = step;
    questionRef.current?.focus();
    setAnimState('reacting');
    const timer = setTimeout(() => setAnimState('idle'), REACTION_MS);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <div className="crimson-gradient h-full text-white">
      <div className="h-full max-w-md mx-auto flex flex-col">
        <div className="px-5 pt-4">
          <StepHeader index={index} onBack={onBack} />
        </div>

        {/* He walks in, then speaks. The panel says what to enter, so nobody has to wait for him */}
        <div className="flex-1 min-h-0 flex flex-col justify-end pt-4">
          <div
            className={`shrink-0 pl-[22px] pr-[60px] transition-opacity duration-300 ${
              hasArrived ? 'opacity-100' : 'opacity-0'
            } ${viewportHeight < TIGHT_HEIGHT ? 'hidden' : ''}`}
          >
            <div
              key={step}
              className="speech-bubble-enter w-fit max-w-full rounded-[18px] rounded-bl-[5px] bg-white text-[#111111] px-4 py-[13px] font-sans leading-[1.35] break-words shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
            >
              <p className="text-base font-medium">{text.line(name.trim())}</p>
              <p ref={questionRef} tabIndex={-1} className="text-[13px] text-[#6B7280] focus:outline-none">
                {text.question}
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className={`relative flex-1 min-h-0 max-h-[450px] mt-2 ${
              viewportHeight < COMPACT_HEIGHT ? 'invisible' : ''
            }`}
          >
            {/* Taller than the space, so the panel hides him from the knees down */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-[27%] h-[136%] aspect-[1/2]">
              {isRevealed && (
                <UncleModel
                  mood="mood_payday"
                  animState={animState}
                  priority={2}
                  onArrived={() => {
                    onArrived();
                    setAnimState((prev) => (prev === 'entering' ? 'idle' : prev));
                  }}
                />
              )}
            </div>
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          className="relative shrink-0 rounded-t-[28px] bg-white dark:bg-[#171A21] px-5 pt-6 pb-[max(1.375rem,env(safe-area-inset-bottom))] text-center"
        >
          <label
            htmlFor="onboarding-input"
            className="block font-sans text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]"
          >
            {text.label}
          </label>

          <div className="mt-1.5">
            {step === 'name' ? (
              <input
                id="onboarding-input"
                type="text"
                autoComplete="given-name"
                autoCapitalize="words"
                enterKeyHint="next"
                maxLength={MAX_NAME_LENGTH}
                placeholder="Type here"
                value={name}
                onChange={(e) => onChangeName(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby="onboarding-note"
                className={`w-full h-14 bg-transparent border-0 p-0 text-center font-sans font-semibold tracking-tight text-[#111111] dark:text-[#F3F4F6] placeholder:text-[#C4C7CD] dark:placeholder:text-[#4B5160] focus:ring-0 focus:outline-none ${
                  name.length > 12 ? 'text-[26px]' : 'text-[40px]'
                }`}
              />
            ) : (
              <AmountInput
                id="onboarding-input"
                value={salary}
                onChange={onChangeSalary}
                invalid={Boolean(error)}
                describedBy="onboarding-note"
              />
            )}
          </div>

          <p
            id="onboarding-note"
            role={error ? 'alert' : undefined}
            className={`mt-2 mb-6 font-sans text-[13px] ${
              error
                ? 'font-medium text-[#BF0715] dark:text-red-400'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            {error || text.note}
          </p>

          <PrimaryButton>Next</PrimaryButton>
          {onRestore && viewportHeight >= COMPACT_HEIGHT && (
            <button
              type="button"
              onClick={onRestore}
              className="tap-target mt-3.5 font-sans text-[13px] font-medium underline underline-offset-2 text-[#6B7280] dark:text-[#9CA3AF]"
            >
              Used PaisaEvide? before? Restore a backup
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
