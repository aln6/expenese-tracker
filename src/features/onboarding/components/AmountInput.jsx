import React from 'react';
import { toDigits } from '@/features/onboarding/amounts';
import { formatINRPlain } from '@/utils/currency';

/** Large centred rupee input that shows Indian commas while typing. `value` is a digits-only string. */
export default function AmountInput({ id, value, onChange, label, describedBy, invalid }) {
  const shown = value === '' ? '' : formatINRPlain(value);
  return (
    <div
      className={`flex items-baseline justify-center font-sans font-semibold tracking-tight tabular-nums text-[#111111] dark:text-[#F3F4F6] ${
        shown.length > 9 ? 'text-[38px] leading-[56px]' : 'text-[52px] leading-[56px]'
      }`}
    >
      <span aria-hidden="true" className={shown ? '' : 'text-[#C4C7CD] dark:text-[#4B5160]'}>
        ₹
      </span>
      {/* The hidden copy sizes the field to its text, so the amount stays centred */}
      <span className="relative inline-block min-w-[0.7em]">
        <span className="invisible" aria-hidden="true">
          {shown || '0'}
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={shown}
          onChange={(e) => onChange(toDigits(e.target.value))}
          aria-label={label}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="absolute inset-y-0 left-0 w-[calc(100%+4px)] bg-transparent border-0 p-0 tracking-tight tabular-nums placeholder:text-[#C4C7CD] dark:placeholder:text-[#4B5160] focus:ring-0 focus:outline-none"
        />
      </span>
    </div>
  );
}
