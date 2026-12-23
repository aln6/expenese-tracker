import React, { useEffect, useState } from 'react';
import { useSarcasmMode } from '@/features/mascot/useSarcasmMode';
import CategoryManagerCard from '@/features/settings/components/CategoryManagerCard';
import SavedMonthsCard from '@/features/settings/components/SavedMonthsCard';
import { parseNonNegativeRupeeAmount } from '@/utils/currency';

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
  const [salaryStr, setSalaryStr] = useState(String(settings.salary));
  const [savingsStr, setSavingsStr] = useState(String(settings.savingsTarget));
  const { sarcasmEnabled, toggleSarcasm } = useSarcasmMode();

  useEffect(() => {
    setSalaryStr(String(settings.salary));
  }, [settings.salary]);

  useEffect(() => {
    setSavingsStr(String(settings.savingsTarget));
  }, [settings.savingsTarget]);

  return (
    <div className="px-5 pt-4 flex flex-col pb-6">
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
        <section aria-label="Monthly budget settings">
          <article className="rounded-lg bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">
              Monthly Budget
            </h2>

            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="salary-input"
                  className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
                >
                  Monthly Salary
                </label>
                <div className="flex items-center rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md focus-within:border-light-primary dark:focus-within:border-white">
                  <span
                    className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs"
                    aria-hidden="true"
                  >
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
                        onUpdateSettings({ salary: parseNonNegativeRupeeAmount(raw) });
                      }
                    }}
                    onBlur={() => {
                      const num = parseNonNegativeRupeeAmount(salaryStr);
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
                  <span
                    className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] mr-gutter-xs"
                    aria-hidden="true"
                  >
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
                        onUpdateSettings({
                          savingsTarget: parseNonNegativeRupeeAmount(raw),
                        });
                      }
                    }}
                    onBlur={() => {
                      const num = parseNonNegativeRupeeAmount(savingsStr);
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

        <section aria-label="Mascot personality">
          <article className="rounded-lg bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-0.5 min-w-0">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">
                Mallu Sarcasm Mode
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF]">
                {sarcasmEnabled
                  ? 'Thankan Chettan roasts your spending in Manglish'
                  : 'Polite & encouraging budget tips'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sarcasmEnabled}
              aria-label="Toggle Mallu Sarcasm Mode"
              onClick={toggleSarcasm}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] ${
                sarcasmEnabled ? 'bg-[#9E1B08]' : 'bg-[#D1D5DB] dark:bg-[#2A2F3A]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                  sarcasmEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </article>
        </section>

        <CategoryManagerCard
          categories={categories}
          onAddCategory={onAddCategory}
          onRemoveCategory={onRemoveCategory}
        />

        <SavedMonthsCard
          expenses={expenses}
          selectedMonthKey={selectedMonthKey}
          savedMonthKeys={savedMonthKeys}
          onSelectMonthAndGoHome={onSelectMonthAndGoHome}
          onResetCurrentMonth={onResetCurrentMonth}
        />
      </main>
    </div>
  );
}
