import React, { useState } from 'react';
import { saveBackup } from '@/utils/backup';

const BUTTON =
  'w-full min-h-[50px] rounded-full px-5 py-3 font-sans text-[15px] font-semibold transition-transform duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] focus-visible:ring-offset-2';

/** There is no account to sign back in to, so logging out says plainly what happens to the data. */
export default function LogoutOptions({ onLogout, onEraseAll }) {
  const [confirmErase, setConfirmErase] = useState(false);

  if (confirmErase) {
    return (
      <div className="flex flex-col gap-3 pb-1 text-center">
        <p role="alert" className="font-sans text-sm text-[#111111] dark:text-[#F3F4F6]">
          This erases your name, salary, categories and every expense from this phone.{' '}
          <b className="font-semibold">It cannot be undone.</b>
        </p>
        <button
          type="button"
          onClick={() => saveBackup().catch(() => {})}
          className={`${BUTTON} bg-[#111111] dark:bg-white text-white dark:text-[#111111]`}
        >
          Save a backup first
        </button>
        <button type="button" onClick={onEraseAll} className={`${BUTTON} bg-[#BF0715] text-white`}>
          Yes, erase everything
        </button>
        <button
          type="button"
          onClick={() => setConfirmErase(false)}
          className={`${BUTTON} bg-[#F3F4F6] dark:bg-[#222630] text-[#111111] dark:text-[#F3F4F6]`}
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-1 text-center">
      <p className="font-sans text-sm text-[#6B7280] dark:text-[#9CA3AF]">
        Your expenses are saved only on this phone. If you keep them, anyone who opens the app here
        can still see them.
      </p>
      <button
        type="button"
        onClick={onLogout}
        className={`${BUTTON} bg-[#111111] dark:bg-white text-white dark:text-[#111111]`}
      >
        Log out and keep my data
      </button>
      <button
        type="button"
        onClick={() => setConfirmErase(true)}
        className={`${BUTTON} border border-[#BF0715]/30 dark:border-red-400/40 text-[#BF0715] dark:text-red-400`}
      >
        Log out and erase my data
      </button>
    </div>
  );
}
