import React, { useRef, useState } from 'react';
import { readBackup, restoreBackup, saveBackup } from '@/utils/backup';
import { formatExpenseDate } from '@/utils/date';

const BUTTON =
  'w-full min-h-[50px] rounded-full px-5 py-3 font-sans text-[15px] font-semibold transition-transform duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] focus-visible:ring-offset-2';
const PRIMARY = `${BUTTON} bg-[#111111] dark:bg-white text-white dark:text-[#111111]`;
const SECONDARY = `${BUTTON} bg-[#F3F4F6] dark:bg-[#222630] text-[#111111] dark:text-[#F3F4F6]`;
const TEXT = 'font-sans text-sm text-[#6B7280] dark:text-[#9CA3AF]';

/** `hasData` is false for a new visitor, who has nothing to save or lose yet. */
export default function BackupPanel({ hasData = true }) {
  const fileRef = useRef(null);
  const [backup, setBackup] = useState(null);
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    setMessage('');
    try {
      if (await saveBackup()) setMessage('Backup saved. Keep the file somewhere safe.');
    } catch {
      setMessage("The backup couldn't be saved. Please try again.");
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const found = readBackup(await file.text());
    setBackup(found);
    setMessage(found ? '' : "This isn't a PaisaEvide? backup file.");
  };

  const handleRestore = () => {
    try {
      restoreBackup(backup);
    } catch {
      setBackup(null);
      setMessage("The backup couldn't be restored. Nothing was changed.");
    }
  };

  if (backup) {
    const count = backup.budget.expenses.length;
    return (
      <div className="flex flex-col gap-3 pb-1 text-center">
        <p className="font-sans text-sm text-[#111111] dark:text-[#F3F4F6]">
          <b className="font-semibold">{backup.budget.profile.name || 'This backup'}</b>
          {`: ${count} ${count === 1 ? 'expense' : 'expenses'}`}
          {backup.savedOn && `, saved on ${formatExpenseDate(backup.savedOn)}`}.
          {hasData && ' It replaces everything on this phone now.'}
        </p>
        <button type="button" onClick={handleRestore} className={PRIMARY}>
          Restore this backup
        </button>
        <button type="button" onClick={() => setBackup(null)} className={SECONDARY}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-1 text-center">
      <p className={TEXT}>
        {hasData
          ? 'Save a file to keep your expenses safe, or to move them to another phone or the Home Screen app.'
          : 'Choose the backup file you saved from your other phone or browser.'}
      </p>
      {hasData && (
        <button type="button" onClick={handleSave} className={PRIMARY}>
          Save a backup
        </button>
      )}
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className={hasData ? SECONDARY : PRIMARY}
      >
        {hasData ? 'Restore a backup' : 'Choose backup file'}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFile}
        aria-label="Backup file"
        className="hidden"
      />
      <p role="status" className={`min-h-[1.25rem] ${TEXT}`}>
        {message}
      </p>
    </div>
  );
}
