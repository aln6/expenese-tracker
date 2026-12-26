import React from 'react';
import { formatINRPlain } from '@/utils/currency';

const MAX_DIGITS = 9;

/** Large centred rupee input that shows Indian commas while typing. `value` is a digits-only string. */
export default function AmountInput({ id, value, onChange, describedBy, invalid }) {
  const shown = value === '' ? '' : formatINRPlain(value);
  return (
    <div className="flex items-baseline justify-center gap-1 font-sans font-semibold text-[#111111] dark:text-[#F3F4F6]">
      <span className="text-3xl" aria-hidden="true">
        ₹
      </span>
      {/* The hidden copy sizes the field to its text, so the amount stays centred */}
      <span
        className={`relative inline-block min-w-[0.7em] tracking-tight tabular-nums ${
          shown.length > 9 ? 'text-4xl leading-[3rem]' : 'text-5xl'
        }`}
      >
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
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
            onChange(digits.slice(0, MAX_DIGITS));
          }}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="absolute inset-y-0 left-0 w-[calc(100%+4px)] bg-transparent border-0 p-0 tracking-tight tabular-nums placeholder:text-[#C4C7CD] dark:placeholder:text-[#4B5160] focus:ring-0 focus:outline-none"
        />
      </span>
    </div>
  );
}
