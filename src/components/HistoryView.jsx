import React, { useState } from 'react';
import {
  formatExpenseDate,
  formatINRPlain,
  formatMonthLabel,
} from '../utils/budget';
import CategoryIcon from './CategoryIcon';
import TopHeader from './TopHeader';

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
  const filtered = [...monthExpenses]
    .filter((e) => filterCategory === 'All' || e.category === filterCategory)
    .sort((a, b) =>
      b.date > a.date
        ? 1
        : b.date < a.date
          ? -1
          : String(b.id || '').localeCompare(String(a.id || ''))
    );

  const filteredTotal = filtered.reduce((s, e) => s + Number(e.amount || 0), 0);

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
        {/* Category Filter Pills */}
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
                  <li
                    key={exp.id}
                    onClick={() => onEditExpense(exp)}
                    className="flex items-center justify-between gap-gutter-md py-gutter-md first:pt-0 last:pb-0 cursor-pointer hover:opacity-80 transition-opacity"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <span
                        className="flex items-center justify-center w-10 h-10 rounded-full bg-[#F3F4F6] dark:bg-[#222630] text-[#6B7280] dark:text-[#9CA3AF] shrink-0"
                        aria-hidden="true"
                      >
                        <CategoryIcon category={exp.category} className="w-[18px] h-[18px]" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-sans text-sm font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          {exp.category}
                          {exp.note ? ` · ${exp.note}` : ''}
                        </p>
                        <p className="font-sans text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                          {formatExpenseDate(exp.date)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span className="font-sans text-sm font-semibold tracking-tight text-[#111111] dark:text-[#F3F4F6] tabular-nums">
                        ₹{formatINRPlain(exp.amount)}
                      </span>
                      <span
                        className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-[#9CA3AF]"
                        aria-hidden="true"
                      >
                        chevron_right
                      </span>
                    </div>
                  </li>
              ))}
            </ul>
          )}
        </article>
      </main>
    </div>
  );
}
