import React, { useCallback, useState } from 'react';
import Avatar from '@/components/common/Avatar';
import BottomSheet from '@/components/ui/BottomSheet';
import { useSarcasmMode } from '@/features/mascot/useSarcasmMode';
import BackupPanel from '@/features/settings/components/BackupPanel';
import CategoryManager from '@/features/settings/components/CategoryManager';
import LogoutOptions from '@/features/settings/components/LogoutOptions';
import SavedMonths from '@/features/settings/components/SavedMonths';
import { formatINRPlain } from '@/utils/currency';

const ROW_CLASS =
  'w-full flex items-center justify-between gap-4 py-[15px] text-left font-sans text-[15px] transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] rounded-lg';

function Row({ label, value, onClick }) {
  return (
    <li>
      <button type="button" onClick={onClick} className={ROW_CLASS}>
        <span className="shrink-0 font-medium text-[#111111] dark:text-[#F3F4F6]">{label}</span>
        <span className="min-w-0 flex items-center gap-0.5 text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
          <span className="truncate">{value}</span>
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            chevron_right
          </span>
        </span>
      </button>
    </li>
  );
}

export default function ProfileView({
  profileName,
  settings,
  categories,
  expenses,
  selectedMonthKey,
  savedMonthKeys,
  isWelcome = false,
  onBack,
  onEdit,
  onAddCategory,
  onRemoveCategory,
  onSelectMonthAndGoHome,
  onResetCurrentMonth,
  onLogout,
  onEraseAll,
}) {
  const [openSheet, setOpenSheet] = useState(null); // 'categories' | 'months' | 'backup' | 'logout'
  const { sarcasmEnabled, toggleSarcasm } = useSarcasmMode();
  const closeSheet = useCallback(() => setOpenSheet(null), []);

  return (
    <div className="flex flex-col flex-1">
      <section
        aria-label="Profile"
        className="crimson-gradient rounded-b-[32px] px-[18px] pt-4 pb-8 text-white shadow-[0_14px_32px_-10px_rgba(90,11,5,0.35)]"
      >
        <header className="grid grid-cols-[40px_1fr_40px] items-center">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back to Budget Home"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white hover:bg-white/25 transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              chevron_left
            </span>
          </button>
          <p className="font-sans text-base font-semibold text-center">Profile</p>
          <div aria-hidden="true" />
        </header>

        <div className="mt-7 flex flex-col items-center text-center">
          <Avatar name={profileName} className="w-[84px] h-[84px] text-[38px]" />
          <h1 className="mt-3 max-w-full truncate font-sans text-2xl font-bold">{profileName}</h1>
        </div>
      </section>

      <main className={`px-[22px] pt-4 ${isWelcome ? 'pb-10' : 'pb-4'}`}>
        <ul className="divide-y divide-black/[0.07] dark:divide-white/10 border-b border-black/[0.07] dark:border-white/10">
          <Row label="Name" value={profileName} onClick={() => onEdit('name')} />
          <Row
            label="Monthly salary"
            value={`₹${formatINRPlain(settings.salary)}`}
            onClick={() => onEdit('salary')}
          />
          <Row
            label="Savings target"
            value={`₹${formatINRPlain(settings.savingsTarget)}`}
            onClick={() => onEdit('savingsTarget')}
          />
          <Row
            label="Categories"
            value={categories.length}
            onClick={() => setOpenSheet('categories')}
          />
          <Row
            label="Saved months"
            value={savedMonthKeys.length}
            onClick={() => setOpenSheet('months')}
          />
          <Row label="Backup" value="Save or restore" onClick={() => setOpenSheet('backup')} />
          <li>
            <button
              type="button"
              role="switch"
              aria-checked={sarcasmEnabled}
              onClick={toggleSarcasm}
              className={ROW_CLASS}
            >
              <span className="font-medium text-[#111111] dark:text-[#F3F4F6]">
                Sarcasm mode
                <span className="block text-[12.5px] font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                  {sarcasmEnabled
                    ? 'Thankan Chettan roasts your spending'
                    : 'Polite and encouraging tips'}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`shrink-0 font-bold ${
                  sarcasmEnabled
                    ? 'text-[#B8220B] dark:text-[#FF8A5C]'
                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                {sarcasmEnabled ? 'On' : 'Off'}
              </span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => setOpenSheet('logout')} className={ROW_CLASS}>
              <span className="font-medium text-[#BF0715] dark:text-red-400">Log out</span>
              <span
                className="material-symbols-outlined text-[20px] text-[#BF0715] dark:text-red-400"
                aria-hidden="true"
              >
                logout
              </span>
            </button>
          </li>
        </ul>
        <p className="mt-4 text-center text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]">
          Saved only on this phone. Clearing your browser data or removing the app erases it, so keep a backup.
        </p>
      </main>

      {isWelcome && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-5 pt-3 pb-[max(1.375rem,env(safe-area-inset-bottom))] bg-white dark:bg-[#0D0F14]">
          <button
            type="button"
            onClick={onBack}
            className="w-full h-[54px] rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-sans text-base font-semibold transition-transform duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] focus-visible:ring-offset-2"
          >
            Start tracking
          </button>
        </div>
      )}

      <BottomSheet
        isOpen={openSheet === 'categories'}
        onClose={closeSheet}
        title="Categories"
        titleId="categories-sheet-title"
        closeLabel="Close categories"
        scrollable
      >
        <CategoryManager
          categories={categories}
          onAddCategory={onAddCategory}
          onRemoveCategory={onRemoveCategory}
        />
      </BottomSheet>

      <BottomSheet
        isOpen={openSheet === 'months'}
        onClose={closeSheet}
        title="Saved Months"
        titleId="months-sheet-title"
        closeLabel="Close saved months"
        scrollable
      >
        <SavedMonths
          expenses={expenses}
          selectedMonthKey={selectedMonthKey}
          savedMonthKeys={savedMonthKeys}
          onSelectMonthAndGoHome={onSelectMonthAndGoHome}
          onResetCurrentMonth={onResetCurrentMonth}
        />
      </BottomSheet>

      <BottomSheet
        isOpen={openSheet === 'backup'}
        onClose={closeSheet}
        title="Backup"
        titleId="backup-sheet-title"
        closeLabel="Close backup"
        scrollable
      >
        <BackupPanel />
      </BottomSheet>

      <BottomSheet
        isOpen={openSheet === 'logout'}
        onClose={closeSheet}
        title="Log out?"
        titleId="logout-sheet-title"
        closeLabel="Close log out"
        scrollable
      >
        <LogoutOptions onLogout={onLogout} onEraseAll={onEraseAll} />
      </BottomSheet>
    </div>
  );
}
