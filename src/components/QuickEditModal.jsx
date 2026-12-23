import React, { useEffect, useRef, useState } from 'react';

const FIELD_CONFIG = {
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

export default function QuickEditModal({ field, value, onClose, onSave }) {
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!field) return;
    setInputVal(String(value ?? 0));
    const timer = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => clearTimeout(timer);
  }, [field, value]);

  if (!field) return null;

  const config = FIELD_CONFIG[field];

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Math.max(0, Math.round(Number(inputVal) || 0));
    onSave(field, numeric);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-edit-title"
        className="w-full max-w-md rounded-t-xl bg-light-surface-container-lowest dark:bg-[#171A21] px-card-pad pt-gutter-md pb-gutter-xl shadow-[0_-12px_40px_-8px_rgba(17,17,17,0.18)] flex flex-col gap-gutter-lg sheet-enter"
      >
        <div className="flex flex-col gap-gutter-md">
          <div className="w-10 h-1 rounded-full bg-light-outline-variant dark:bg-[#2A2F3A] mx-auto" aria-hidden="true" />
          <div className="grid grid-cols-[32px_1fr_32px] items-center">
            <div aria-hidden="true" />
            <h2 id="quick-edit-title" className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] text-center">
              Edit {config.title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${config.title} editor`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E] transition-colors duration-tap-feedback"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="quick-edit-input"
              className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
            >
              {config.label}
            </label>
            <div className="flex items-center rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md focus-within:border-light-primary dark:focus-within:border-white">
              <span className="font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs" aria-hidden="true">
                ₹
              </span>
              <input
                ref={inputRef}
                id="quick-edit-input"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] tabular-nums focus:ring-0 focus:outline-none"
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF] pt-1">
              {config.helper}
            </p>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-xl py-gutter-md font-label text-label-lg shadow-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-[0.98] hover:opacity-90"
          >
            Save {config.title}
          </button>
        </form>
      </section>
    </div>
  );
}
