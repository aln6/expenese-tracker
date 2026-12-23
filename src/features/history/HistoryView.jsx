import React, { useState } from 'react';
import TopHeader from '@/components/layout/TopHeader';
import ExpenseRow from '@/features/expenses/components/ExpenseRow';
import {
  filterExpensesByCategory,
  sortExpensesDesc,
  sumExpenses,
} from '@/features/expenses/utils/expenseUtils';
import { formatINRPlain } from '@/utils/currency';
import { formatMonthLabel } from '@/utils/date';

export default function HistoryView({
  selectedMonthKey,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  onEditExpense,
}) {
  const [filterCategory, setFilterCategory] = useState('All');
  const { monthExpenses } = metrics;

  const usedCategories = ['All', ...Array.from(new Set(monthExpenses.map((e) => e.category)))];
  const filtered = sortExpensesDesc(filterExpensesByCategory(monthExpenses, filterCategory));
  const filteredTotal = sumExpenses(filtered);

  return (
    <div className="px-5 pt-4 flex flex-col flex-1">
      <TopHeader
        selectedMonthKey={selectedMonthKey}
        onSelectMonth={onSelectMonth}
        onOpenSetup={onOpenSetup}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex flex-col gap-gutter-lg">
        {monthExpenses.length > 0 && (
          <div className="flex items-center gap-gutter-sm overflow-x-auto pb-1">
            {usedCategories.map((cat) => {
              const active = filterCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`shrink-0 rounded-full px-gutter-md py-gutter-xs font-label text-label-lg transition-colors duration-tap-feedback ${
                    active
                      ? 'bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111]'
                      : 'bg-light-surface-container-lowest dark:bg-[#171A21] text-light-on-surface dark:text-[#F3F4F6] shadow-sm hover:bg-light-surface-container-low dark:hover:bg-[#222630]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        <article className="rounded-lg bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">
              All Expenses ({formatMonthLabel(selectedMonthKey)})
            </h2>
            <span className="font-title text-title-sm text-light-on-surface-variant dark:text-[#9CA3AF] tabular-nums">
              ₹{formatINRPlain(filteredTotal)}
            </span>
          </header>

          {filtered.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-[#9CA3AF] py-gutter-sm">
              No expenses found for {formatMonthLabel(selectedMonthKey)}.
            </p>
          ) : (
            <ul className="divide-y divide-light-outline-variant dark:divide-[#2A2F3A]">
              {filtered.map((exp) => (
                <ExpenseRow
                  key={exp.id}
                  expense={exp}
                  onSelect={onEditExpense}
                  variant="history"
                />
              ))}
            </ul>
          )}
        </article>
      </main>
    </div>
  );
}
