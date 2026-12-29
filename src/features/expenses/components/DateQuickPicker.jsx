import React from 'react';
import { formatExpenseDate, getTodayDateStr, getYesterdayDateStr } from '@/utils/date';

export default function DateQuickPicker({
  date,
  showDatePicker,
  onSelectDate,
  onToggleDatePicker,
}) {
  const todayStr = getTodayDateStr();
  const yesterdayStr = getYesterdayDateStr();
  const dateMode =
    !showDatePicker && date === todayStr
      ? 'Today'
      : !showDatePicker && date === yesterdayStr
        ? 'Yesterday'
        : 'Pick Date';

  return (
    <div className="flex flex-col gap-gutter-sm">
      <span className="font-label uppercase tracking-[0.12em] text-xs font-medium text-light-on-surface-variant dark:text-[#9CA3AF]">
        Date
      </span>
      <div className="flex flex-wrap items-center gap-gutter-sm" role="radiogroup" aria-label="Expense date">
        <button
          type="button"
          role="radio"
          aria-checked={dateMode === 'Today'}
          onClick={() => {
            onSelectDate(todayStr);
            onToggleDatePicker(false);
          }}
          className={`inline-flex items-center justify-center rounded-full px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-tap-feedback ${
            dateMode === 'Today'
              ? 'bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111]'
              : 'bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E]'
          }`}
        >
          Today
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={dateMode === 'Yesterday'}
          onClick={() => {
            onSelectDate(yesterdayStr);
            onToggleDatePicker(false);
          }}
          className={`inline-flex items-center justify-center rounded-full px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-tap-feedback ${
            dateMode === 'Yesterday'
              ? 'bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111]'
              : 'bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E]'
          }`}
        >
          Yesterday
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={dateMode === 'Pick Date'}
          onClick={() => onToggleDatePicker(true)}
          className={`inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-tap-feedback ${
            dateMode === 'Pick Date'
              ? 'bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111]'
              : 'bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            calendar_today
          </span>
          <span>{dateMode === 'Pick Date' && date ? formatExpenseDate(date) : 'Pick Date'}</span>
        </button>
      </div>

      {showDatePicker && dateMode === 'Pick Date' && (
        <div className="pt-gutter-xs">
          <label htmlFor="native-date-input" className="sr-only">
            Choose custom date
          </label>
          <input
            id="native-date-input"
            type="date"
            value={date}
            onChange={(e) => onSelectDate(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] focus:border-light-primary dark:focus:border-white focus:outline-none"
          />
        </div>
      )}

      {date > todayStr && (
        <p role="status" className="font-sans text-sm font-medium text-[#B45309] dark:text-[#FBBF24]">
          This date is in the future. Is that right?
        </p>
      )}
    </div>
  );
}
