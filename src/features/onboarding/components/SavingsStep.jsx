import React, { useEffect, useRef } from 'react';
import { perDay } from '@/features/onboarding/amounts';
import AmountInput from '@/features/onboarding/components/AmountInput';
import PrimaryButton from '@/features/onboarding/components/PrimaryButton';
import StepHeader from '@/features/onboarding/components/StepHeader';
import { SAVINGS_PERCENTS, STEPS } from '@/features/onboarding/onboardingSteps';
import { formatINRPlain } from '@/utils/currency';

const percentOf = (salary, percent) => Math.round((salary * percent) / 100);

export default function SavingsStep({ index, salary, savings, error, onChange, onBack, onSubmit }) {
  const titleRef = useRef(null);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const amount = Number(savings);
  const spendable = salary - amount;
  const sliderStep = salary >= 10000 ? 500 : 100;
  const filled = Math.min(100, (amount / salary) * 100);

  // An amount that isn't 10, 20 or 30% gets its own button, in order of size
  const choices = SAVINGS_PERCENTS.map((p) => ({ label: `${p}%`, amount: percentOf(salary, p) }));
  if (savings !== '' && !choices.some((c) => c.amount === amount)) {
    choices.push({ label: `₹${formatINRPlain(amount)}`, amount });
    choices.sort((a, b) => a.amount - b.amount);
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="h-full overflow-y-auto bg-white dark:bg-[#0D0F14]"
    >
      <div className="min-h-full max-w-md mx-auto flex flex-col">
        <header className="crimson-gradient shrink-0 rounded-b-[32px] px-5 pt-4 pb-[58px] text-center text-white">
          <StepHeader index={index} onBack={onBack} />
          <p className="mt-6 text-sm font-medium text-white/85">
            Step {index + 1} of {STEPS.length}
          </p>
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="mt-1.5 mx-auto max-w-[280px] font-sans text-[29px] leading-[1.15] font-bold tracking-tight focus:outline-none"
          >
            How much do you want to save?
          </h1>
        </header>

        <div className="px-5 pt-9 text-center">
          <AmountInput
            id="onboarding-input"
            label="Amount to save each month"
            value={savings}
            onChange={onChange}
            invalid={Boolean(error)}
            describedBy="onboarding-note"
          />
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            by the end of each month
          </p>

          <input
            type="range"
            min="0"
            max={salary}
            step={sliderStep}
            value={Math.min(amount, salary)}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Amount to save each month"
            aria-valuetext={`₹${formatINRPlain(amount)}`}
            style={{ '--filled': `${filled}%` }}
            className="savings-slider mt-6 mx-2.5 w-[calc(100%-20px)]"
          />

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {choices.map((choice) => {
              const active = savings !== '' && choice.amount === amount;
              return (
                <button
                  key={choice.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(String(choice.amount))}
                  className={`rounded-full px-3.5 py-2.5 font-sans text-sm font-semibold tabular-nums transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] ${
                    active
                      ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                      : 'bg-[#F3F4F6] dark:bg-[#222630] text-[#111111] dark:text-[#F3F4F6]'
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>

          <p
            id="onboarding-note"
            role={error ? 'alert' : undefined}
            className={`mt-7 rounded-2xl bg-[#F3F4F6] dark:bg-[#171A21] px-4 py-3 text-left text-[14.5px] leading-[1.4] ${
              error
                ? 'font-medium text-[#BF0715] dark:text-red-400'
                : 'text-[#111111] dark:text-[#F3F4F6]'
            }`}
          >
            {error || (
              <>
                That leaves <b className="font-semibold">₹{formatINRPlain(Math.max(0, spendable))}</b>{' '}
                to spend, about{' '}
                <b className="font-semibold">₹{formatINRPlain(perDay(Math.max(0, spendable)))} a day</b>.
              </>
            )}
          </p>
        </div>

        <div className="mt-auto px-5 pt-6 pb-[max(1.375rem,env(safe-area-inset-bottom))]">
          <PrimaryButton>Next</PrimaryButton>
        </div>
      </div>
    </form>
  );
}
