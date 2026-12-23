import React, { useState } from 'react';
import { formatINRPlain, formatMonthLabel } from '../utils/budget';

export default function BudgetSetup({
  settings,
  categories,
  expenses,
  selectedMonthKey,
  savedMonthKeys,
  onBack,
  onUpdateSettings,
  onAddCategory,
  onRemoveCategory,
  onSelectMonthAndGoHome,
  onResetCurrentMonth,
}) {
  const [newCategory, setNewCategory] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [salaryStr, setSalaryStr] = useState(String(settings.salary));
  const [savingsStr, setSavingsStr] = useState(String(settings.savingsTarget));

  const handleAddCat = (e) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategory('');
  };

  return (
    <div className="px-5 pt-4 flex flex-col pb-6">
      {/* Header: Back arrow + Budget Setup title */}
      <header className="grid grid-cols-[40px_1fr_40px] items-center gap-gutter-sm mb-gutter-xl">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back to Budget Home"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-[#171A21] text-light-on-surface dark:text-[#F3F4F6] shadow-[0_4px_16px_-2px_rgba(17,17,17,0.06)] dark:shadow-[0_4px_16px_-2px_rgba(0,0,0,0.4)] transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 hover:bg-light-surface-container-low dark:hover:bg-[#222630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-white"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>

        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] text-center">
          Budget Setup
        </h1>

        <div aria-hidden="true" />
      </header>

      <main className="flex flex-col gap-gutter-lg">
        {/* Monthly Budget Card */}
        <section aria-label="Monthly budget settings">
          <article className="rounded-lg bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">Monthly Budget</h2>

            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="salary-input"
                  className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
                >
                  Monthly Salary
                </label>
                <div className="flex items-center rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md focus-within:border-light-primary dark:focus-within:border-white">
                  <span className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs" aria-hidden="true">
                    ₹
                  </span>
                  <input
                    id="salary-input"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={salaryStr}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setSalaryStr(raw);
                      if (raw !== '') {
                        onUpdateSettings({ salary: Math.max(0, Math.round(Number(raw) || 0)) });
                      }
                    }}
                    onBlur={() => {
                      const num = Math.max(0, Math.round(Number(salaryStr) || 0));
                      setSalaryStr(String(num));
                      onUpdateSettings({ salary: num });
                    }}
                    className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] tabular-nums focus:ring-0 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="savings-input"
                  className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
                >
                  Savings Target
                </label>
                <div className="flex items-center rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md focus-within:border-light-primary dark:focus-within:border-white">
                  <span className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs" aria-hidden="true">
                    ₹
                  </span>
                  <input
                    id="savings-input"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={savingsStr}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setSavingsStr(raw);
                      if (raw !== '') {
                        onUpdateSettings({ savingsTarget: Math.max(0, Math.round(Number(raw) || 0)) });
                      }
                    }}
                    onBlur={() => {
                      const num = Math.max(0, Math.round(Number(savingsStr) || 0));
                      setSavingsStr(String(num));
                      onUpdateSettings({ savingsTarget: num });
                    }}
                    className="w-full bg-transparent border-0 p-0 font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] tabular-nums focus:ring-0 focus:outline-none"
                  />
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF] pt-gutter-xs">
                  We&apos;ll alert you in red if you dip into this
                </p>
              </div>
            </div>
          </article>
        </section>

        {/* Custom Categories Card */}
        <section aria-label="Custom categories">
          <article className="rounded-lg bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">Your Categories</h2>

            <form onSubmit={handleAddCat} className="flex items-center gap-gutter-sm">
              <label htmlFor="setup-new-category-input" className="sr-only">
                New category name
              </label>
              <input
                id="setup-new-category-input"
                type="text"
                placeholder="Type new category..."
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="flex-1 min-w-0 rounded-full border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] placeholder:text-light-on-surface-variant dark:placeholder:text-[#6B7280] focus:border-light-primary dark:focus:border-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-lg py-gutter-sm font-label text-label-lg shadow-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 hover:opacity-90 shrink-0"
              >
                Add
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              {categories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] pl-gutter-md pr-gutter-sm py-gutter-xs"
                >
                  <span className="font-label text-label-lg">{cat}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveCategory(cat)}
                    disabled={categories.length <= 1}
                    aria-label={`Remove ${cat} category`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-light-on-surface-variant dark:text-[#9CA3AF] hover:bg-light-surface-container dark:hover:bg-[#2C313E] hover:text-light-on-surface dark:hover:text-[#F3F4F6] transition-colors disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </span>
              ))}
            </div>
          </article>
        </section>

        {/* Saved Months & Reset Current Month */}
        <section aria-label="Saved months and data management">
          <article className="rounded-lg bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">Saved Months</h2>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF]">
                  {savedMonthKeys.length} {savedMonthKeys.length === 1 ? 'month' : 'months'}
                </span>
              </div>

              <ul className="divide-y divide-light-outline-variant dark:divide-[#2A2F3A]">
                {savedMonthKeys.map((mk) => {
                  const monthItems = expenses.filter((e) => e.monthKey === mk);
                  const monthTotal = monthItems.reduce((s, e) => s + Number(e.amount || 0), 0);
                  const isSelected = mk === selectedMonthKey;
                  return (
                    <li key={mk}>
                      <button
                        type="button"
                        onClick={() => onSelectMonthAndGoHome(mk)}
                        className="w-full flex items-center justify-between gap-gutter-md py-gutter-sm text-left hover:opacity-80 transition-opacity"
                      >
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-title text-title-sm text-light-on-surface dark:text-[#F3F4F6]">
                            {formatMonthLabel(mk)}
                          </span>
                          {isSelected && (
                            <span className="rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-2 py-0.5 text-[11px] font-label">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF] tabular-nums">
                            {monthItems.length} {monthItems.length === 1 ? 'entry' : 'entries'} · ₹
                            {formatINRPlain(monthTotal)}
                          </span>
                          <span
                            className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-[#9CA3AF]"
                            aria-hidden="true"
                          >
                            chevron_right
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-light-outline-variant dark:border-[#2A2F3A] pt-gutter-lg">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center rounded-full border border-light-error-container dark:border-red-900/60 bg-light-surface-container-lowest dark:bg-[#171A21] text-light-error dark:text-red-400 px-gutter-xl py-gutter-md font-label text-label-lg hover:bg-light-error-container/40 dark:hover:bg-red-950/30 transition-colors duration-tap-feedback active:scale-[0.98]"
                >
                  Reset Current Month ({formatMonthLabel(selectedMonthKey)})
                </button>
              ) : (
                <div className="flex flex-col gap-gutter-sm rounded-md bg-light-error-container/40 dark:bg-red-950/40 p-gutter-md border border-light-error-container dark:border-red-900/60">
                  <p className="font-body text-body-sm text-light-on-error-container dark:text-red-200 text-center">
                    Clear all expenses for {formatMonthLabel(selectedMonthKey)}? This cannot be undone.
                  </p>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="inline-flex items-center justify-center rounded-full bg-light-surface-container-lowest dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] px-gutter-md py-gutter-sm font-label text-label-lg border border-light-outline-variant dark:border-[#2A2F3A]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetCurrentMonth();
                        setConfirmReset(false);
                      }}
                      className="inline-flex items-center justify-center rounded-full bg-light-error text-light-on-error px-gutter-md py-gutter-sm font-label text-label-lg"
                    >
                      Yes, Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
