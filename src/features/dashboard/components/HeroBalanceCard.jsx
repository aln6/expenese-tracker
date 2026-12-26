import React from 'react';
import TopHeader from '@/components/layout/TopHeader';
import { formatINR, formatINRPlain } from '@/utils/currency';

export default function HeroBalanceCard({
  selectedMonthKey,
  salary,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  profileName,
  onQuickEditSalary,
}) {
  const {
    totalSpent,
    moneyLeft,
    percentSpent,
    daysRemaining,
    isOverBudget,
    shortfall,
    safeDailySpend,
  } = metrics;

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
        <p className="text-white/80 text-sm font-medium mb-1">Money Left This Month</p>
        <h1
          id="hero-balance"
          className="font-sans font-semibold tracking-tight text-5xl text-white tabular-nums"
        >
          {formatINR(moneyLeft)}
        </h1>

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

      <div className="mt-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 p-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs whitespace-nowrap">
          <button
            type="button"
            onClick={onQuickEditSalary}
            aria-label="Edit monthly salary"
            className="inline-flex items-center gap-1 text-white/90 hover:text-white font-medium transition-opacity active:opacity-75"
          >
            <span>of ₹{formatINRPlain(salary)} salary</span>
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
  );
}
