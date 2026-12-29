import React from 'react';
import TopHeader from '@/components/layout/TopHeader';
import { formatINR, formatINRPlain } from '@/utils/currency';
import { formatMonthLabel, getCurrentMonthKey } from '@/utils/date';

/** What the balance means for the person, in one line and an optional second one. */
function describeBalance({ metrics, savingsTarget, monthKey }) {
  const { moneyLeft, isOverBudget, shortfall, safeDailySpend, daysRemaining, totalSpent } = metrics;
  const currentKey = getCurrentMonthKey();
  const target = `₹${formatINRPlain(savingsTarget)}`;

  if (moneyLeft < 0) {
    return { warning: true, main: `You overspent by ₹${formatINRPlain(-moneyLeft)}` };
  }
  if (isOverBudget) {
    return { warning: true, main: `₹${formatINRPlain(shortfall)} short of your ${target} savings` };
  }
  if (monthKey < currentKey) {
    if (totalSpent === 0) return { main: 'No expenses were saved this month' };
    return { main: savingsTarget > 0 ? `You met your ${target} savings target` : 'You stayed within your salary' };
  }

  const stillSave = savingsTarget > 0 ? ` and still save ${target}` : '';
  if (safeDailySpend === 0) {
    return { main: 'Nothing left to spend', detail: savingsTarget > 0 ? `if you want to save ${target}` : '' };
  }
  if (monthKey > currentKey) {
    return { main: `You can spend ₹${formatINRPlain(safeDailySpend)} a day`, detail: `that month${stillSave}` };
  }
  if (daysRemaining === 1) {
    return { main: `You can spend ₹${formatINRPlain(safeDailySpend)} today`, detail: stillSave.trim() };
  }
  return {
    main: `You can spend ₹${formatINRPlain(safeDailySpend)} a day`,
    detail: `for the next ${daysRemaining} days${stillSave}`,
  };
}

export default function HeroBalanceCard({
  selectedMonthKey,
  salary,
  savingsTarget,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  profileName,
  onQuickEditSalary,
}) {
  const { totalSpent, moneyLeft, percentSpent, percentUsed } = metrics;
  const message = describeBalance({ metrics, savingsTarget, monthKey: selectedMonthKey });
  const isCurrentMonth = selectedMonthKey === getCurrentMonthKey();

  return (
    <section
      id="home-hero"
      aria-label="Monthly balance overview"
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

      <div className="flex flex-col items-center text-center pt-1 pb-4">
        <p className="text-white/85 text-sm font-medium mb-1">
          {isCurrentMonth ? 'Money Left This Month' : `Money Left in ${formatMonthLabel(selectedMonthKey)}`}
        </p>
        <h1
          id="hero-balance"
          className="font-sans font-semibold tracking-tight text-5xl text-white tabular-nums"
        >
          {formatINR(moneyLeft)}
        </h1>

        <div role="status" className="mt-3 flex flex-col items-center gap-1.5 tabular-nums">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold text-white ${
              message.warning ? 'bg-[#BF0715] border-red-300/40' : 'bg-black/20 border-white/20'
            }`}
          >
            {message.warning && (
              <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden="true" />
            )}
            {message.main}
          </span>
          {message.detail && (
            <span className="max-w-[300px] text-[13px] font-medium text-white">{message.detail}</span>
          )}
        </div>
      </div>

      <div className="mt-2 rounded-2xl bg-black/25 border border-white/15 p-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs whitespace-nowrap">
          <button
            type="button"
            onClick={onQuickEditSalary}
            aria-label="Edit monthly salary"
            className="tap-target inline-flex items-center gap-1 text-white font-medium transition-opacity active:opacity-75"
          >
            <span>of ₹{formatINRPlain(salary)} salary</span>
            <span className="material-symbols-outlined text-[13px] opacity-80" aria-hidden="true">
              edit
            </span>
          </button>
          <span className="text-white font-medium tabular-nums">
            {salary > 0 && `${percentUsed}% · `}₹{formatINRPlain(totalSpent)} spent
          </span>
        </div>

        <div
          className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden"
          role="progressbar"
          aria-valuenow={percentSpent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${percentUsed}% of monthly salary spent`}
        >
          <div
            className="h-full rounded-full bg-white transition-all duration-bar-fill ease-bar-fill"
            style={{ width: `${percentSpent}%` }}
          />
        </div>
      </div>
    </section>
  );
}
