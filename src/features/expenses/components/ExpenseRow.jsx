import React from 'react';
import CategoryIcon from '@/components/common/CategoryIcon';
import { formatINRPlain } from '@/utils/currency';
import { formatExpenseDate } from '@/utils/date';

export default function ExpenseRow({ expense, onSelect, variant = 'home' }) {
  const isHome = variant === 'home';

  return (
    <li className={isHome ? 'py-1 first:pt-0 last:pb-0' : 'py-1 first:pt-0 last:pb-0'}>
      <button
        type="button"
        onClick={() => onSelect(expense)}
        aria-label={`Edit ${expense.category}${expense.note ? ` ${expense.note}` : ''} expense of ₹${formatINRPlain(expense.amount)}`}
        className={`w-full flex items-center justify-between gap-3 text-left rounded-xl transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] dark:focus-visible:ring-[#E05319] ${
          isHome ? 'py-2' : 'py-2.5'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 text-[#6B7280] dark:text-[#9CA3AF] ${
              isHome
                ? 'bg-[#F3F4F6] dark:bg-[#171A21]'
                : 'bg-[#F3F4F6] dark:bg-[#222630]'
            }`}
            aria-hidden="true"
          >
            <CategoryIcon category={expense.category} className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="font-sans text-sm font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
              {expense.category}
              {expense.note ? ` · ${expense.note}` : ''}
            </p>
            <p className="font-sans text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">
              {formatExpenseDate(expense.date)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="font-sans text-sm font-semibold tracking-tight text-[#111111] dark:text-[#F3F4F6] tabular-nums">
            ₹{formatINRPlain(expense.amount)}
          </span>
          <span
            className="material-symbols-outlined text-[16px] text-[#9CA3AF]"
            aria-hidden="true"
          >
            {isHome ? 'more_horiz' : 'chevron_right'}
          </span>
        </div>
      </button>
    </li>
  );
}
