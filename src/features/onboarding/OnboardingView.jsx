import React, { useEffect, useRef, useState } from 'react';
import { loadMascot } from '@/features/mascot/loadMascot';
import UncleModel from '@/features/mascot/UncleModel';
import AmountInput from '@/features/onboarding/components/AmountInput';
import { SAVINGS_PERCENTS, STEP_TEXT } from '@/features/onboarding/onboardingSteps';
import { useVisualViewport } from '@/hooks/useVisualViewport';
import { MAX_NAME_LENGTH } from '@/utils/budget';
import { formatINRPlain } from '@/utils/currency';
import { getCurrentMonthKey, getDaysInMonth } from '@/utils/date';

const REACTION_MS = 1150;
const COMPACT_HEIGHT = 540; // below this (keyboard open), he makes room for the question
const TIGHT_HEIGHT = 430; // below this (keyboard on a small phone), his bubble does too

const chipClass = (active) =>
  `rounded-full px-4 py-2.5 font-sans text-sm font-semibold transition-all duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] ${
    active
      ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
      : 'bg-[#F3F4F6] dark:bg-[#222630] text-[#111111] dark:text-[#F3F4F6]'
  }`;

export default function OnboardingView({ isReturningUser = false, isRevealed = true, onComplete }) {
  const steps = isReturningUser ? ['welcomeBack'] : ['name', 'salary', 'savings'];
  const [index, setIndex] = useState(0);
  const [name, setName] = useState('');
  const [salaryText, setSalaryText] = useState('');
  const [savingsText, setSavingsText] = useState('');
  const [error, setError] = useState('');
  const [hasArrived, setHasArrived] = useState(false);
  const [animState, setAnimState] = useState('entering');

  const viewport = useVisualViewport();
  const questionRef = useRef(null);

  const step = steps[index];
  const text = STEP_TEXT[step];
  const isLast = index === steps.length - 1;
  const isCompact = viewport.height < COMPACT_HEIGHT;
  const isTight = viewport.height < TIGHT_HEIGHT;

  const trimmedName = name.trim();
  const salary = Number(salaryText);
  const savings = Number(savingsText);
  const spendable = salary - savings;
  const perDay = Math.floor(spendable / getDaysInMonth(getCurrentMonthKey()));

  useEffect(() => {
    loadMascot().catch(() => {}); // starts behind the splash
  }, []);

  // Each new question: he reacts to the last answer, and screen readers hear the question
  useEffect(() => {
    if (index === 0) return undefined;
    questionRef.current?.focus();
    setAnimState('reacting');
    const timer = setTimeout(() => setAnimState('idle'), REACTION_MS);
    return () => clearTimeout(timer);
  }, [index]);

  const goTo = (nextIndex) => {
    setError('');
    setIndex(nextIndex);
  };

  const findProblem = () => {
    if (step === 'name' || step === 'welcomeBack') return trimmedName ? '' : 'Please enter your name.';
    if (step === 'salary') return salary > 0 ? '' : 'Please enter your monthly salary.';
    return savings > salary ? "This is more than your salary. Try a smaller amount." : '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = findProblem();
    if (problem) {
      setError(problem);
      return;
    }
    if (!isLast) {
      goTo(index + 1);
      return;
    }
    onComplete({
      name: trimmedName,
      settings: isReturningUser ? null : { salary, savingsTarget: savings },
    });
  };

  return (
    <div
      className="crimson-gradient fixed inset-x-0 z-10 text-white overflow-hidden"
      style={{ top: `${viewport.offsetTop}px`, height: `${viewport.height}px` }}
    >
      <div className="h-full max-w-md mx-auto flex flex-col">
        <header className="shrink-0 grid grid-cols-[40px_1fr_40px] items-center px-5 pt-4">
          {index > 0 ? (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Back to the previous question"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 border border-white/20 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
          ) : (
            <div className="h-10" aria-hidden="true" />
          )}
          {steps.length > 1 && (
            <div
              role="img"
              aria-label={`Step ${index + 1} of ${steps.length}`}
              className="flex items-center justify-center gap-1.5"
            >
              {steps.map((s, i) => (
                <span
                  key={s}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === index ? 'w-6 bg-white' : 'w-2 bg-white/35'
                  }`}
                />
              ))}
            </div>
          )}
        </header>

        {/* He walks in, then speaks. The question is also in the form, so nobody has to wait for him */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-end pt-3">
          <div
            className={`shrink-0 px-6 transition-opacity duration-300 ${
              hasArrived ? 'opacity-100' : 'opacity-0'
            } ${isTight ? 'hidden' : ''}`}
          >
            <p
              key={step}
              className="speech-bubble-enter relative w-fit max-w-[300px] rounded-[18px] bg-white text-[#111111] px-4 py-3 font-sans text-base font-medium leading-snug text-center break-words shadow-[0_8px_24px_-4px_rgba(17,17,17,0.3)]"
            >
              {text.line(trimmedName)}
              <span
                aria-hidden="true"
                className="absolute left-1/2 -bottom-1.5 -ml-1.5 w-3 h-3 rotate-45 bg-white"
              />
            </p>
          </div>
          <div
            aria-hidden="true"
            className={`relative flex-1 min-h-0 max-h-[460px] mt-4 aspect-[1/2] ${
              isCompact ? 'invisible' : ''
            }`}
          >
            {isRevealed && (
              <UncleModel
                mood={text.mood}
                animState={animState}
                priority={2}
                onArrived={() => {
                  setHasArrived(true);
                  setAnimState((prev) => (prev === 'entering' ? 'idle' : prev));
                }}
              />
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className={`relative min-h-0 overflow-y-auto rounded-t-[28px] bg-white dark:bg-[#171A21] px-5 flex flex-col text-center ${
            isTight ? 'pt-4 pb-3 gap-2.5' : 'pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] gap-4 shrink-0'
          }`}
        >
          <label
            ref={questionRef}
            tabIndex={-1}
            htmlFor="onboarding-input"
            className="font-sans text-base font-semibold text-[#111111] dark:text-[#F3F4F6] focus:outline-none"
          >
            {text.question}
          </label>

          {(step === 'name' || step === 'welcomeBack') && (
            <input
              id="onboarding-input"
              type="text"
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint={isLast ? 'done' : 'next'}
              maxLength={MAX_NAME_LENGTH}
              placeholder="Your name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              aria-invalid={Boolean(error)}
              aria-describedby="onboarding-note"
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#222630] px-4 py-3.5 text-center font-sans text-xl font-semibold text-[#111111] dark:text-[#F3F4F6] placeholder:font-medium placeholder:text-[#9CA3AF] focus:border-[#111111] dark:focus:border-white focus:ring-0 focus:outline-none"
            />
          )}

          {step === 'salary' && (
            <AmountInput
              key="salary"
              id="onboarding-input"
              value={salaryText}
              invalid={Boolean(error)}
              describedBy="onboarding-note"
              onChange={(v) => {
                setSalaryText(v);
                setError('');
              }}
            />
          )}

          {step === 'savings' && (
            <>
              <AmountInput
                key="savings"
                id="onboarding-input"
                value={savingsText}
                invalid={Boolean(error)}
                describedBy="onboarding-note"
                onChange={(v) => {
                  setSavingsText(v);
                  setError('');
                }}
              />
              <div className="flex justify-center gap-2">
                {SAVINGS_PERCENTS.map((percent) => {
                  const amount = String(Math.round((salary * percent) / 100));
                  return (
                    <button
                      key={percent}
                      type="button"
                      onClick={() => {
                        setSavingsText(amount);
                        setError('');
                      }}
                      aria-pressed={savingsText === amount}
                      className={chipClass(savingsText === amount)}
                    >
                      {percent}%
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <p
            id="onboarding-note"
            role={error ? 'alert' : undefined}
            className={`min-h-[2.5em] font-sans text-sm leading-[1.25] ${
              error
                ? 'font-medium text-[#BF0715] dark:text-red-400'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            {error ||
              (step === 'savings' && savingsText !== '' && spendable >= 0
                ? `That leaves ₹${formatINRPlain(spendable)} a month to spend, about ₹${formatINRPlain(perDay)} a day.`
                : 'Saved only on this device. No account needed.')}
          </p>

          <button
            type="submit"
            className="w-full h-14 shrink-0 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-sans text-base font-semibold transition-transform duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] focus-visible:ring-offset-2"
          >
            {isLast ? 'See my profile' : 'Next'}
          </button>
        </form>
      </div>
    </div>
  );
}
