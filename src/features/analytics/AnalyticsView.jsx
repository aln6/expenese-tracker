import React from 'react';
import CategoryIcon from '@/components/common/CategoryIcon';
import TopHeader from '@/components/layout/TopHeader';
import {
  getBubbleDiameter,
  getCategoryBreakdown,
} from '@/features/analytics/utils/analyticsCalculations';
import { formatINRPlain } from '@/utils/currency';
import { formatMonthLabel } from '@/utils/date';

export default function AnalyticsView({
  selectedMonthKey,
  metrics,
  isDark,
  onToggleTheme,
  onSelectMonth,
  onOpenSetup,
  profileName,
  onSeeAllHistory,
  onOpenCategory,
}) {
  const { monthExpenses, totalSpent } = metrics;
  const breakdown = getCategoryBreakdown(monthExpenses);
  const maxTotal = breakdown[0]?.total || 1;
  const count = breakdown.length;

  return (
    <div className="flex flex-col flex-1 bg-white dark:bg-[#0D0F14]">
      {/* Top Crimson-to-Amber Bubble Canvas */}
      <section
        aria-label="Spending category bubbles"
        className="crimson-gradient px-5 pt-4 pb-12 text-white"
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

        {breakdown.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="w-28 h-28 rounded-full bg-gradient-to-br from-white/30 via-white/10 to-transparent backdrop-blur-md border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] flex flex-col items-center justify-center p-3">
              <CategoryIcon category="Other" className="w-6 h-6 text-white mb-1" />
              <span className="text-xs font-medium text-white/90">No data yet</span>
            </div>
            <p className="mt-4 text-xs text-white/80">
              No spending recorded for {formatMonthLabel(selectedMonthKey)}.
            </p>
          </div>
        ) : (
          <div className="py-4 flex flex-wrap items-center justify-center gap-3.5 min-h-[240px]">
            {breakdown.map((item) => {
              const diameter = getBubbleDiameter(item.total, maxTotal, count);
              const isCompact = diameter < 100;

              return (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => onOpenCategory(item.category)}
                  aria-label={`${item.category}, ${item.percentage}%. See its expenses`}
                  style={{ width: `${diameter}px`, height: `${diameter}px` }}
                  className="rounded-full bg-gradient-to-br from-white/30 via-white/10 to-transparent backdrop-blur-md border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] flex flex-col items-center justify-center p-2.5 text-center transition-transform duration-200 hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <CategoryIcon
                    category={item.category}
                    className={isCompact ? 'w-4 h-4 text-white' : 'w-5 h-5 text-white'}
                  />
                  <span
                    className={`mt-1.5 font-medium text-white/95 leading-tight line-clamp-2 px-1 ${
                      isCompact ? 'text-[10px]' : 'text-[11px]'
                    }`}
                  >
                    {item.category}
                  </span>
                  <span
                    className={`mt-0.5 font-semibold text-white tabular-nums ${
                      isCompact ? 'text-[11px]' : 'text-xs'
                    }`}
                  >
                    {item.percentage}%
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom White Sheet */}
      <main className="-mt-6 rounded-t-[28px] bg-white dark:bg-[#0D0F14] px-5 pt-6 pb-4 flex flex-col gap-5 flex-1">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-semibold text-[#111111] dark:text-[#F3F4F6]">
            Expenses
          </h2>
          {monthExpenses.length > 0 && (
            <button
              type="button"
              onClick={onSeeAllHistory}
              className="tap-target text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-white transition-colors"
            >
              View All
            </button>
          )}
        </div>

        <p className="font-sans text-3xl font-semibold tracking-tight text-[#111111] dark:text-[#F3F4F6] tabular-nums -mt-2">
          ₹{formatINRPlain(totalSpent)}
        </p>

        {breakdown.length === 0 ? (
          <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            Add an expense to see your category breakdown.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {breakdown.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => onOpenCategory(item.category)}
                className="text-left transition-transform active:scale-[0.98] rounded-2xl bg-[#F9FAFB] dark:bg-[#171A21] border border-black/5 dark:border-white/10 p-3.5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] truncate">
                    {item.category}
                  </span>
                  <CategoryIcon
                    category={item.category}
                    className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] shrink-0"
                  />
                </div>
                <p className="font-sans text-base font-semibold text-[#111111] dark:text-[#F3F4F6] tabular-nums">
                  ₹{formatINRPlain(item.total)}
                </p>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
