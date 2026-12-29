import React from 'react';
import HeroBalanceCard from '@/features/dashboard/components/HeroBalanceCard';
import ExpenseRow from '@/features/expenses/components/ExpenseRow';
import { sortExpensesDesc } from '@/features/expenses/utils/expenseUtils';
import { formatINRPlain } from '@/utils/currency';
import { formatMonthLabel } from '@/utils/date';

export default function BudgetHome({
  selectedMonthKey,
  settings,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  profileName,
  onQuickEditSalary,
  onQuickEditSavings,
  onAddExpense,
  onSeeAllHistory,
  onEditExpense,
  onCallMascot,
}) {
  const { monthExpenses, isOverBudget } = metrics;
  const recentExpenses = sortExpensesDesc(monthExpenses).slice(0, 5);

  return (
    <div className="flex flex-col flex-1 bg-white dark:bg-[#0D0F14]">
      <HeroBalanceCard
        selectedMonthKey={selectedMonthKey}
        salary={settings.salary}
        savingsTarget={settings.savingsTarget}
        metrics={metrics}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        onSelectMonth={onSelectMonth}
        onOpenSetup={onOpenSetup}
        profileName={profileName}
        onQuickEditSalary={onQuickEditSalary}
      />

      <main className="px-5 pt-5 pb-32 flex flex-col gap-6 flex-1">
        <section aria-label="Quick actions" className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F3F4F6] dark:bg-[#171A21] hover:bg-[#E5E7EB] dark:hover:bg-[#222630] text-[#111111] dark:text-[#F3F4F6] py-3 px-3 text-sm font-semibold whitespace-nowrap transition-all duration-tap-feedback active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Add Expense</span>
          </button>

          <button
            type="button"
            onClick={onQuickEditSavings}
            aria-label="Edit savings target"
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-3 px-3 text-sm font-semibold whitespace-nowrap tabular-nums transition-all duration-tap-feedback active:scale-[0.98] ${
              isOverBudget
                ? 'bg-red-50 dark:bg-red-950/40 text-[#BF0715] dark:text-red-300 border border-red-200 dark:border-red-900/60'
                : 'bg-[#F3F4F6] dark:bg-[#171A21] hover:bg-[#E5E7EB] dark:hover:bg-[#222630] text-[#111111] dark:text-[#F3F4F6]'
            }`}
          >
            <span>Target: ₹{formatINRPlain(settings.savingsTarget)}</span>
          </button>
        </section>

        <section aria-label="Recent expenses" className="flex flex-col gap-3">
          <header className="flex items-center justify-between">
            <h2 className="font-sans text-base font-semibold text-[#111111] dark:text-[#F3F4F6]">
              Recent Expenses
            </h2>
            {monthExpenses.length > 0 && (
              <button
                type="button"
                onClick={onSeeAllHistory}
                className="tap-target text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-white transition-colors"
              >
                View all
              </button>
            )}
          </header>

          {recentExpenses.length === 0 ? (
            <button
              type="button"
              onClick={onAddExpense}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#171A21] text-[#111111] dark:text-[#F3F4F6] px-4 py-5 text-sm font-medium hover:bg-[#F3F4F6] dark:hover:bg-[#222630] transition-colors active:scale-[0.99]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Log your first expense for {formatMonthLabel(selectedMonthKey)}</span>
            </button>
          ) : (
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {recentExpenses.map((exp) => (
                <ExpenseRow
                  key={exp.id}
                  expense={exp}
                  onSelect={onEditExpense}
                />
              ))}
            </ul>
          )}

          {recentExpenses.length > 0 && (
            <button
              type="button"
              onClick={onCallMascot}
              className="self-start min-h-[44px] rounded-full bg-[#F3F4F6] dark:bg-[#171A21] px-4 font-sans text-[13px] font-semibold text-[#111111] dark:text-[#F3F4F6] active:scale-[0.98]"
            >
              Ask Thankan Chettan
            </button>
          )}
        </section>
      </main>
    </div>
  );
}
