import React, { useState } from 'react';
import { filterExpensesByMonth, sumExpenses } from '@/features/expenses/utils/expenseUtils';
import { formatINRPlain } from '@/utils/currency';
import { formatMonthLabel } from '@/utils/date';

export default function SavedMonthsCard({
  expenses,
  selectedMonthKey,
  savedMonthKeys,
  onSelectMonthAndGoHome,
  onResetCurrentMonth,
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <section aria-label="Saved months and data management">
      <article className="rounded-lg border border-black/[0.08] dark:border-white/10 bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">
              Saved Months
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF]">
              {savedMonthKeys.length} {savedMonthKeys.length === 1 ? 'month' : 'months'}
            </span>
          </div>

          <ul className="divide-y divide-light-outline-variant dark:divide-[#2A2F3A]">
            {savedMonthKeys.map((mk) => {
              const monthItems = filterExpensesByMonth(expenses, mk);
              const monthTotal = sumExpenses(monthItems);
              const isSelected = mk === selectedMonthKey;
              return (
                <li key={mk}>
                  <button
                    type="button"
                    onClick={() => onSelectMonthAndGoHome(mk)}
                    className="w-full flex items-center justify-between gap-gutter-md py-gutter-sm text-left hover:opacity-80 transition-opacity"
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <span className="whitespace-nowrap font-title text-title-sm text-light-on-surface dark:text-[#F3F4F6]">
                        {formatMonthLabel(mk)}
                      </span>
                      {isSelected && (
                        <span className="rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-2 py-0.5 text-[11px] font-label">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      <span className="text-right font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF] tabular-nums">
                        {monthItems.length} {monthItems.length === 1 ? 'entry' : 'entries'} · ₹
                        {formatINRPlain(monthTotal)}
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-[#9CA3AF]"
                        aria-hidden="true"
                      >
                        chevron_right
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-light-outline-variant dark:border-[#2A2F3A] pt-gutter-lg">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full inline-flex items-center justify-center rounded-full border border-light-error-container dark:border-red-900/60 bg-light-surface-container-lowest dark:bg-[#171A21] text-light-error dark:text-red-400 px-4 py-gutter-md font-label text-label-lg hover:bg-light-error-container/40 dark:hover:bg-red-950/30 transition-colors duration-tap-feedback active:scale-[0.98]"
            >
              Reset Current Month ({formatMonthLabel(selectedMonthKey)})
            </button>
          ) : (
            <div className="flex flex-col gap-gutter-sm rounded-md bg-light-error-container/40 dark:bg-red-950/40 p-gutter-md border border-light-error-container dark:border-red-900/60">
              <p className="font-body text-body-sm text-light-on-error-container dark:text-red-200 text-center">
                Clear all expenses for {formatMonthLabel(selectedMonthKey)}? This cannot be undone.
              </p>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="inline-flex items-center justify-center rounded-full bg-light-surface-container-lowest dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] px-gutter-md py-gutter-sm font-label text-label-lg border border-light-outline-variant dark:border-[#2A2F3A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetCurrentMonth();
                    setConfirmReset(false);
                  }}
                  className="inline-flex items-center justify-center rounded-full bg-light-error text-light-on-error px-gutter-md py-gutter-sm font-label text-label-lg"
                >
                  Yes, Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}
