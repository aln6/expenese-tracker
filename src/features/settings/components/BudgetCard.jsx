import React, { useEffect, useState } from 'react';
import { parseNonNegativeRupeeAmount } from '@/utils/currency';
import { formatMonthLabel, getCurrentMonthKey } from '@/utils/date';

function RupeeField({ id, label, value, onChange }) {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  return (
    <div className="flex flex-col gap-gutter-xs">
      <label
        htmlFor={id}
        className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
      >
        {label}
      </label>
      <div className="flex items-center rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md focus-within:border-light-primary dark:focus-within:border-white">
        <span
          className="font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs"
          aria-hidden="true"
        >
          ₹
        </span>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min="0"
          value={text}
          onChange={(e) => {
            const raw = e.target.value;
            setText(raw);
            if (raw !== '') onChange(parseNonNegativeRupeeAmount(raw));
          }}
          onBlur={() => {
            const amount = parseNonNegativeRupeeAmount(text);
            setText(String(amount));
            onChange(amount);
          }}
          className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] tabular-nums focus:ring-0 focus:outline-none"
        />
      </div>
    </div>
  );
}

export default function BudgetCard({ settings, selectedMonthKey, onUpdateSettings }) {
  const monthLabel = formatMonthLabel(selectedMonthKey);
  const isPast = selectedMonthKey < getCurrentMonthKey();

  return (
    <section aria-label="Monthly budget settings">
      <article className="rounded-lg border border-black/[0.08] dark:border-white/10 bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
        <div>
          <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">
            Monthly Budget
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF]">
            {isPast
              ? `Changes here apply to ${monthLabel} only.`
              : `Changes apply from ${monthLabel}. Earlier months stay the same.`}
          </p>
        </div>

        <div className="flex flex-col gap-gutter-md">
          <RupeeField
            id="salary-input"
            label="Monthly Salary"
            value={settings.salary}
            onChange={(salary) => onUpdateSettings({ salary })}
          />
          <RupeeField
            id="savings-input"
            label="Save by Month End"
            value={settings.savingsTarget}
            onChange={(savingsTarget) => onUpdateSettings({ savingsTarget })}
          />
          <p className="-mt-1 font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF]">
            We&apos;ll alert you in red if you dip into this
          </p>
        </div>
      </article>
    </section>
  );
}
