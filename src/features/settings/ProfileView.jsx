import React, { useState } from 'react';
import Avatar from '@/components/common/Avatar';
import { useSarcasmMode } from '@/features/mascot/useSarcasmMode';
import BudgetCard from '@/features/settings/components/BudgetCard';
import CategoryManagerCard from '@/features/settings/components/CategoryManagerCard';
import SavedMonthsCard from '@/features/settings/components/SavedMonthsCard';
import { MAX_NAME_LENGTH } from '@/utils/budget';

export default function ProfileView({
  profileName,
  settings,
  categories,
  expenses,
  selectedMonthKey,
  savedMonthKeys,
  isWelcome = false,
  onBack,
  onUpdateName,
  onUpdateSettings,
  onAddCategory,
  onRemoveCategory,
  onSelectMonthAndGoHome,
  onResetCurrentMonth,
}) {
  const [nameText, setNameText] = useState(profileName);
  const { sarcasmEnabled, toggleSarcasm } = useSarcasmMode();

  // An empty name is not saved: leaving the field puts the old one back
  const commitName = () => {
    const trimmed = nameText.trim();
    if (trimmed) onUpdateName(trimmed);
    setNameText(trimmed || profileName);
  };

  return (
    <div className="flex flex-col flex-1">
      <section
        aria-label="Profile"
        className="crimson-gradient rounded-b-[32px] px-5 pt-4 pb-7 text-white shadow-[0_14px_32px_-10px_rgba(90,11,5,0.35)]"
      >
        <header className="grid grid-cols-[40px_1fr_40px] items-center gap-gutter-sm min-h-10">
          {isWelcome ? (
            <div aria-hidden="true" />
          ) : (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back to Budget Home"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white hover:bg-white/25 transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
          )}
          <p className="font-sans text-base font-semibold text-center">Profile</p>
          <div aria-hidden="true" />
        </header>

        <div className="mt-4 flex flex-col items-center text-center">
          <Avatar name={profileName} className="w-20 h-20 text-4xl shadow-lg" />
          <h1 className="mt-3 max-w-full truncate font-sans text-2xl font-bold tracking-tight">
            {isWelcome ? `All set, ${profileName}!` : profileName}
          </h1>
          {isWelcome && (
            <p className="mt-1 text-sm text-white/85">
              Check your details. You can change them here anytime.
            </p>
          )}
        </div>
      </section>

      <main className={`px-5 pt-5 flex flex-col gap-gutter-lg ${isWelcome ? 'pb-4' : 'pb-6'}`}>
        <section aria-label="Your name">
          <article className="rounded-lg border border-black/[0.08] dark:border-white/10 bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-xs">
            <label
              htmlFor="profile-name-input"
              className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-[#9CA3AF]"
            >
              Name
            </label>
            <input
              id="profile-name-input"
              type="text"
              autoComplete="given-name"
              maxLength={MAX_NAME_LENGTH}
              value={nameText}
              onChange={(e) => setNameText(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              className="w-full rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md font-headline text-headline-md text-light-on-surface dark:text-[#F3F4F6] focus:border-light-primary dark:focus:border-white focus:ring-0 focus:outline-none"
            />
          </article>
        </section>

        <BudgetCard
          settings={settings}
          selectedMonthKey={selectedMonthKey}
          onUpdateSettings={onUpdateSettings}
        />

        <section aria-label="Mascot personality">
          <article className="rounded-lg border border-black/[0.08] dark:border-white/10 bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex items-center justify-between gap-gutter-md">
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
        <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-[#9CA3AF]">
          Saved only on this device. Clearing your browser data will erase it.
        </p>
      </main>

      {isWelcome && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white/90 dark:bg-[#0D0F14]/90 backdrop-blur-md">
          <button
            type="button"
            onClick={onBack}
            className="w-full h-14 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-sans text-base font-semibold transition-transform duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] focus-visible:ring-offset-2"
          >
            Start tracking
          </button>
        </div>
      )}
    </div>
  );
}
