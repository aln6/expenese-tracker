import React, { useState } from 'react';
import TopHeader from '@/components/layout/TopHeader';
import ExpenseRow from '@/features/expenses/components/ExpenseRow';
import {
  filterExpensesByCategory,
  sortExpensesDesc,
  sumExpenses,
} from '@/features/expenses/utils/expenseUtils';
import { formatINRPlain } from '@/utils/currency';
import { formatMonthLabel, getCurrentMonthKey } from '@/utils/date';

export default function HistoryView({
  selectedMonthKey,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  profileName,
  onEditExpense,
  initialCategory = 'All',
}) {
  const [filterCategory, setFilterCategory] = useState(initialCategory);
  const { monthExpenses } = metrics;

  const usedCategories = ['All', ...Array.from(new Set(monthExpenses.map((e) => e.category)))];
  // The chosen category may not exist after switching month
  const activeCategory = usedCategories.includes(filterCategory) ? filterCategory : 'All';
  const filtered = sortExpensesDesc(filterExpensesByCategory(monthExpenses, activeCategory));
  const filteredTotal = sumExpenses(filtered);

  return (
    <div className="flex flex-col flex-1 bg-white dark:bg-[#0D0F14]">
      <section
        aria-label="Monthly spending overview"
        className="crimson-gradient rounded-b-[32px] px-5 pt-4 pb-6 text-white shadow-[0_14px_32px_-10px_rgba(90,11,5,0.35)]"
      >
        <TopHeader
          selectedMonthKey={selectedMonthKey}
          onSelectMonth={onSelectMonth}
          onOpenSetup={onOpenSetup}
          profileName={profileName}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          variant="gradient"
        />

        <div className="flex flex-col items-center text-center pt-1 pb-2">
          <p className="text-white/80 text-sm font-medium mb-1 max-w-full truncate">
            {activeCategory === 'All' ? 'Spent' : `Spent on ${activeCategory}`}
            {selectedMonthKey === getCurrentMonthKey()
              ? ' This Month'
              : ` in ${formatMonthLabel(selectedMonthKey)}`}
          </p>
          <h1 className="font-sans font-semibold tracking-tight text-5xl text-white tabular-nums">
            ₹{formatINRPlain(filteredTotal)}
          </h1>
          <span className="mt-3 inline-flex items-center rounded-full bg-black/20 border border-white/20 px-4 py-1.5 text-xs font-medium text-white tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'expense' : 'expenses'}
          </span>
        </div>
      </section>

      <main className="px-5 pt-5 pb-4 flex flex-col gap-6 flex-1">
        {monthExpenses.length > 0 && (
          <div
            role="group"
            aria-label="Filter by category"
            className="-mx-5 px-5 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {usedCategories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-full px-4 py-2.5 font-sans text-sm font-semibold transition-all duration-tap-feedback active:scale-[0.98] ${
                    active
                      ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                      : 'bg-[#F3F4F6] dark:bg-[#171A21] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#E5E7EB] dark:hover:bg-[#222630]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        <section aria-label="All expenses" className="flex flex-col gap-3">
          <h2 className="font-sans text-base font-semibold text-[#111111] dark:text-[#F3F4F6]">
            All Expenses
          </h2>

          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#171A21] px-4 py-5 text-center text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              No expenses found for {formatMonthLabel(selectedMonthKey)}.
            </p>
          ) : (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {filtered.map((exp) => (
                <ExpenseRow key={exp.id} expense={exp} onSelect={onEditExpense} />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
