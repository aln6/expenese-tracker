import React from 'react';
import {
  formatExpenseDate,
  formatINR,
  formatINRPlain,
  formatMonthLabel,
} from '../utils/budget';
import CategoryIcon from './CategoryIcon';
import TopHeader from './TopHeader';

export default function BudgetHome({
  selectedMonthKey,
  settings,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  onQuickEditSalary,
  onQuickEditSavings,
  onAddExpense,
  onSeeAllHistory,
  onEditExpense,
}) {
  const {
    monthExpenses,
    totalSpent,
    moneyLeft,
    percentSpent,
    daysRemaining,
    isOverBudget,
    shortfall,
    safeDailySpend,
  } = metrics;

  const recentExpenses = [...monthExpenses]
    .sort((a, b) =>
      b.date > a.date
        ? 1
        : b.date < a.date
          ? -1
          : String(b.id || '').localeCompare(String(a.id || ''))
    )
    .slice(0, 5);

  return (
    <div className="flex flex-col flex-1 bg-white dark:bg-[#0D0F14]">
      {/* Top Crimson-to-Amber Gradient Header */}
      <section
        aria-label="Monthly balance overview"
        className="crimson-gradient rounded-b-[32px] px-5 pt-4 pb-6 text-white shadow-[0_14px_32px_-10px_rgba(90,11,5,0.35)]"
      >
        <TopHeader
          selectedMonthKey={selectedMonthKey}
          onSelectMonth={onSelectMonth}
          onOpenSetup={onOpenSetup}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          variant="gradient"
        />

        {/* Hero Balance */}
        <div className="flex flex-col items-center text-center pt-1 pb-4">
          <p className="text-white/80 text-sm font-medium mb-1">Money Left This Month</p>
          <h1
            id="hero-balance"
            className="font-sans font-semibold tracking-tight text-5xl text-white tabular-nums"
          >
            {formatINR(moneyLeft)}
          </h1>

          {/* Status Pill */}
          <div className="mt-3">
            {isOverBudget ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#BF0715] border border-red-300/40 px-4 py-1.5 text-xs font-semibold text-white shadow-sm tabular-nums"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden="true" />
                <span>₹{formatINRPlain(shortfall)} short of savings target</span>
              </span>
            ) : (
              <span
                role="status"
                className="inline-flex items-center rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-4 py-1.5 text-xs font-medium text-white tabular-nums"
              >
                ₹{formatINRPlain(safeDailySpend)} / day safe · {daysRemaining}{' '}
                {daysRemaining === 1 ? 'day' : 'days'} left
              </span>
            )}
          </div>
        </div>

        {/* Translucent Frosted Card Ledge */}
        <div className="mt-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={onQuickEditSalary}
              aria-label="Edit monthly salary"
              className="inline-flex items-center gap-1 text-white/90 hover:text-white font-medium transition-opacity active:opacity-75"
            >
              <span>of ₹{formatINRPlain(settings.salary)} salary</span>
              <span className="material-symbols-outlined text-[13px] opacity-80" aria-hidden="true">
                edit
              </span>
            </button>
            <span className="text-white font-medium tabular-nums">
              {percentSpent}% spent · ₹{formatINRPlain(totalSpent)} used
            </span>
          </div>

          <div
            className="w-full h-1.5 rounded-full bg-black/25 overflow-hidden"
            role="progressbar"
            aria-valuenow={percentSpent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${percentSpent}% of monthly salary spent`}
          >
            <div
              className="h-full rounded-full bg-white transition-all duration-bar-fill ease-bar-fill"
              style={{ width: `${percentSpent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Lower Pure White Section */}
      <main className="px-5 pt-5 flex flex-col gap-6 flex-1">
        {/* Two Soft Grey Pill Action Buttons */}
        <section aria-label="Quick actions" className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F3F4F6] dark:bg-[#171A21] hover:bg-[#E5E7EB] dark:hover:bg-[#222630] text-[#111111] dark:text-[#F3F4F6] py-3 px-4 text-sm font-semibold transition-all duration-tap-feedback active:scale-[0.98]"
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
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-3 px-4 text-sm font-semibold tabular-nums transition-all duration-tap-feedback active:scale-[0.98] ${
              isOverBudget
                ? 'bg-red-50 dark:bg-red-950/40 text-[#BF0715] dark:text-red-300 border border-red-200 dark:border-red-900/60'
                : 'bg-[#F3F4F6] dark:bg-[#171A21] hover:bg-[#E5E7EB] dark:hover:bg-[#222630] text-[#111111] dark:text-[#F3F4F6]'
            }`}
          >
            <span>Target: ₹{formatINRPlain(settings.savingsTarget)}</span>
          </button>
        </section>

        {/* Recent Expenses */}
        <section aria-label="Recent expenses" className="flex flex-col gap-3">
          <header className="flex items-center justify-between">
            <h2 className="font-sans text-base font-semibold text-[#111111] dark:text-[#F3F4F6]">
              Recent Expenses
            </h2>
            {monthExpenses.length > 0 && (
              <button
                type="button"
                onClick={onSeeAllHistory}
                className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-white transition-colors"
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
                  <li
                    key={exp.id}
                    onClick={() => onEditExpense(exp)}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1 cursor-pointer hover:opacity-80 transition-opacity"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex items-center justify-center w-10 h-10 rounded-full bg-[#F3F4F6] dark:bg-[#171A21] text-[#6B7280] dark:text-[#9CA3AF] shrink-0"
                        aria-hidden="true"
                      >
                        <CategoryIcon category={exp.category} className="w-[18px] h-[18px]" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-sans text-sm font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                          {exp.category}
                          {exp.note ? ` · ${exp.note}` : ''}
                        </p>
                        <p className="font-sans text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                          {formatExpenseDate(exp.date)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-sans text-sm font-semibold text-[#111111] dark:text-[#F3F4F6] tabular-nums">
                        ₹{formatINRPlain(exp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditExpense(exp);
                        }}
                        aria-label={`Edit ${exp.category} expense`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#171A21] hover:text-[#111111] dark:hover:text-white transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          more_horiz
                        </span>
                      </button>
                    </div>
                  </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
