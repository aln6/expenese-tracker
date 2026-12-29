import React, { useState } from 'react';
import UncleModel from '@/features/mascot/UncleModel';
import { perDay, SAVINGS_TOO_HIGH } from '@/features/onboarding/amounts';
import PrimaryButton from '@/features/onboarding/components/PrimaryButton';
import { MAX_NAME_LENGTH } from '@/utils/budget';
import { formatAmountText, formatINRPlain, toAmountText } from '@/utils/currency';

function Field({ id, label, ...inputProps }) {
  return (
    <label
      htmlFor={id}
      className="block rounded-2xl bg-[#F3F4F6] dark:bg-[#171A21] px-4 py-3 border border-transparent focus-within:border-[#111111] dark:focus-within:border-white"
    >
      <span className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">{label}</span>
      <input
        id={id}
        type="text"
        className="mt-0.5 w-full bg-transparent border-0 p-0 font-sans text-[21px] leading-7 font-semibold tabular-nums text-[#111111] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:ring-0 focus:outline-none"
        {...inputProps}
      />
    </label>
  );
}

const showRupees = (amountText) => (amountText === '' ? '' : `₹${formatAmountText(amountText)}`);

/** One page for people who already have data: their numbers are filled in, only the name is new. */
export default function QuickSetup({ settings, isRevealed, onComplete }) {
  const [name, setName] = useState('');
  const [salary, setSalary] = useState(String(settings.salary));
  const [savings, setSavings] = useState(String(settings.savingsTarget));
  const [error, setError] = useState('');
  const [animState, setAnimState] = useState('entering');

  const spendable = Number(salary) - Number(savings);

  const edit = (setter) => (value) => {
    setter(value);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) setError('Please enter your name.');
    else if (Number(salary) <= 0) setError('Please enter your monthly salary.');
    else if (spendable < 0) setError(SAVINGS_TOO_HIGH);
    else {
      onComplete({
        name: name.trim(),
        settings: { salary: Number(salary), savingsTarget: Number(savings) },
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="h-full overflow-y-auto bg-white dark:bg-[#0D0F14]"
    >
      <div className="min-h-full max-w-md mx-auto flex flex-col">
        <header className="crimson-gradient relative shrink-0 h-[252px] overflow-hidden rounded-b-[32px] text-white">
          <div className="absolute left-6 top-[52px] w-[190px]">
            <h1 className="font-sans text-[30px] leading-[1.12] font-bold tracking-tight">
              Let&apos;s set up your month
            </h1>
            <p className="mt-2.5 text-sm text-white/90">Takes 20 seconds</p>
          </div>
          <div aria-hidden="true" className="absolute top-[30px] right-[-32px] h-[430px] aspect-[1/2]">
            {isRevealed && (
              <UncleModel
                mood="mood_payday"
                animState={animState}
                priority={2}
                onArrived={() => setAnimState('drinking')}
              />
            )}
          </div>
        </header>

        <div className="px-5 pt-6 flex flex-col gap-3">
          <Field
            id="setup-name"
            label="Your name"
            autoComplete="given-name"
            autoCapitalize="words"
            maxLength={MAX_NAME_LENGTH}
            placeholder="Type here"
            value={name}
            onChange={(e) => edit(setName)(e.target.value)}
          />
          <Field
            id="setup-salary"
            label="Monthly salary"
            inputMode="decimal"
            placeholder="₹0"
            value={showRupees(salary)}
            onChange={(e) => edit(setSalary)(toAmountText(e.target.value))}
          />
          <Field
            id="setup-savings"
            label="Save by month end"
            inputMode="decimal"
            placeholder="₹0"
            value={showRupees(savings)}
            onChange={(e) => edit(setSavings)(toAmountText(e.target.value))}
          />
          <p
            role={error ? 'alert' : undefined}
            className="pt-1.5 text-center text-[15px] font-semibold text-[#B8220B] dark:text-[#FF8A5C]"
          >
            {error || `You can spend about ₹${formatINRPlain(perDay(Math.max(0, spendable)))} a day`}
          </p>
          <p className="text-center text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]">
            Saved only on this phone. No account needed.
          </p>
        </div>

        <div className="mt-auto px-5 pt-6 pb-[max(1.375rem,env(safe-area-inset-bottom))]">
          <PrimaryButton>Start tracking</PrimaryButton>
        </div>
      </div>
    </form>
  );
}
