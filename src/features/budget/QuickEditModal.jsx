import React, { useEffect, useRef, useState } from 'react';
import BottomSheet from '@/components/ui/BottomSheet';
import { MAX_NAME_LENGTH } from '@/utils/budget';
import { formatINRPlain, parseNonNegativeRupeeAmount, toAmountText } from '@/utils/currency';
import { formatMonthLabel, getCurrentMonthKey } from '@/utils/date';

const FIELD_CONFIG = {
  name: {
    title: 'Name',
    label: 'YOUR NAME',
    helper: 'Thankan Chettan will call you this.',
    isText: true,
  },
  salary: {
    title: 'Monthly Salary',
    label: 'MONTHLY SALARY',
    helper: 'Your total take-home budget for each month.',
  },
  savingsTarget: {
    title: 'Savings Target',
    label: 'SAVINGS TARGET',
    helper: "We'll alert you in red if you dip into this.",
  },
};

export default function QuickEditModal({ field, value, settings, monthKey, onClose, onSave }) {
  const [inputVal, setInputVal] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!field) return;
    setError('');
    setInputVal(String(value ?? 0));
    const timer = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => clearTimeout(timer);
  }, [field, value]);

  const config = field ? FIELD_CONFIG[field] : null;

  const monthLabel = formatMonthLabel(monthKey);
  const scopeNote =
    monthKey < getCurrentMonthKey()
      ? `This changes ${monthLabel} only.`
      : `Applies from ${monthLabel}. Earlier months stay the same.`;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!field) return;
    if (config.isText) {
      if (inputVal.trim()) onSave(field, inputVal.trim());
      else setError('Please enter your name.');
      return;
    }
    const amount = parseNonNegativeRupeeAmount(inputVal);
    if (field === 'salary' && amount === 0) {
      setError('Please enter your monthly salary.');
    } else if (field === 'salary' && amount < settings.savingsTarget) {
      setError(
        `This is less than your ₹${formatINRPlain(settings.savingsTarget)} savings target. Lower the target first.`
      );
    } else if (field === 'savingsTarget' && inputVal === '') {
      setError('Enter an amount, or 0 for no target.');
    } else if (field === 'savingsTarget' && amount > settings.salary) {
      setError(`This is more than your ₹${formatINRPlain(settings.salary)} salary. Try a smaller amount.`);
    } else {
      onSave(field, amount);
    }
  };

  return (
    <BottomSheet
      isOpen={Boolean(field)}
      onClose={onClose}
      title={config ? `Edit ${config.title}` : ''}
      titleId="quick-edit-title"
      closeLabel={config ? `Close ${config.title} editor` : 'Close'}
      scrollable
    >
      {config && (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="quick-edit-input"
              className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
            >
              {config.label}
            </label>
            <div className="flex items-center rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md focus-within:border-light-primary dark:focus-within:border-white">
              {!config.isText && (
                <span
                  className="font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs"
                  aria-hidden="true"
                >
                  ₹
                </span>
              )}
              <input
                ref={inputRef}
                id="quick-edit-input"
                {...(config.isText
                  ? { type: 'text', autoComplete: 'given-name', maxLength: MAX_NAME_LENGTH }
                  : { type: 'text', inputMode: 'decimal', autoComplete: 'off' })}
                aria-invalid={Boolean(error)}
                aria-describedby="quick-edit-note"
                value={inputVal}
                onChange={(e) => {
                  setInputVal(config.isText ? e.target.value : toAmountText(e.target.value));
                  setError('');
                }}
                className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] tabular-nums focus:ring-0 focus:outline-none"
              />
            </div>
            <p
              id="quick-edit-note"
              role={error ? 'alert' : undefined}
              className={`font-body text-body-sm pt-1 ${
                error
                  ? 'font-medium text-[#BF0715] dark:text-red-400'
                  : 'text-light-on-surface-variant dark:text-[#9CA3AF]'
              }`}
            >
              {error || config.helper}
              {!error && !config.isText && ` ${scopeNote}`}
            </p>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-xl py-gutter-md font-label text-label-lg shadow-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-[0.98] hover:opacity-90"
          >
            Save {config.title}
          </button>
        </form>
      )}
    </BottomSheet>
  );
}
