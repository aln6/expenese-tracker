import React, { useEffect, useRef, useState } from 'react';
import BottomSheet from '@/components/ui/BottomSheet';
import CategorySelector from '@/features/expenses/components/CategorySelector';
import DateQuickPicker from '@/features/expenses/components/DateQuickPicker';
import ExpenseSheetMascot from '@/features/expenses/components/ExpenseSheetMascot';
import { parsePositiveRupeeAmount, toAmountText } from '@/utils/currency';
import { getTodayDateStr, getYesterdayDateStr } from '@/utils/date';

const QUICK_ADD_AMOUNTS = [50, 100, 200, 500];

export default function ExpenseSheet({
  isOpen,
  expenseToEdit,
  categories,
  expenses = [],
  getSettingsForMonth,
  sarcasmEnabled = true,
  selectedMonthKey,
  onClose,
  onSave,
  onDelete,
  onAddCategory,
}) {
  const isEditMode = Boolean(expenseToEdit);
  const amountInputRef = useRef(null);

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Food');
  const [date, setDate] = useState(getTodayDateStr());
  const [note, setNote] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmDiscard(false);

    if (expenseToEdit) {
      setAmount(String(expenseToEdit.amount));
      setCategory(expenseToEdit.category);
      setDate(expenseToEdit.date);
      setNote(expenseToEdit.note || '');
      const today = getTodayDateStr();
      const yesterday = getYesterdayDateStr();
      setShowDatePicker(expenseToEdit.date !== today && expenseToEdit.date !== yesterday);
    } else {
      setAmount('');
      setCategory(categories[0] || 'Food');
      const today = getTodayDateStr();
      const currentMonthKey = today.slice(0, 7);
      if (selectedMonthKey && selectedMonthKey !== currentMonthKey) {
        setDate(`${selectedMonthKey}-01`);
        setShowDatePicker(true);
      } else {
        setDate(today);
        setShowDatePicker(false);
      }
      setNote('');
    }

    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 30);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, expenseToEdit]);

  const handleQuickAddAmount = (delta) => {
    setAmount((prev) => toAmountText(String((Number(prev) || 0) + delta)));
    if (error) setError('');
    amountInputRef.current?.focus();
  };

  // Closing by accident shouldn't lose what was typed
  const hasChanges = expenseToEdit
    ? amount !== String(expenseToEdit.amount) ||
      category !== expenseToEdit.category ||
      date !== expenseToEdit.date ||
      note !== (expenseToEdit.note || '')
    : amount !== '' || note !== '';
  const requestClose = () => {
    if (hasChanges && !confirmDiscard) setConfirmDiscard(true);
    else if (confirmDiscard) setConfirmDiscard(false);
    else onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parsePositiveRupeeAmount(amount);
    if (!numericAmount) {
      setError('Please enter an amount greater than ₹0.');
      amountInputRef.current?.focus();
      return;
    }
    const finalDate = date || getTodayDateStr();
    onSave({
      id: expenseToEdit ? expenseToEdit.id : undefined,
      amount: numericAmount,
      category: category || categories[0] || 'Other',
      date: finalDate,
      monthKey: finalDate.slice(0, 7),
      note: note.trim(),
    });
  };

  const footerActions = confirmDiscard ? (
    <div role="alertdialog" aria-label="Discard changes?" className="flex flex-col gap-gutter-sm">
      <p className="text-center font-sans text-sm font-medium text-[#111111] dark:text-[#F3F4F6]">
        {isEditMode ? 'Discard your changes?' : 'Discard this expense?'}
      </p>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          autoFocus
          onClick={() => setConfirmDiscard(false)}
          className="min-h-[48px] rounded-full bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] font-label text-label-lg"
        >
          Keep editing
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] rounded-full bg-[#BF0715] text-white font-label text-label-lg"
        >
          Discard
        </button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center gap-gutter-sm">
      <button
        type="submit"
        form="expense-sheet-form"
        className="w-full inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-xl py-gutter-md font-label text-label-lg shadow-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-[0.98] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-white focus-visible:ring-offset-2"
      >
        {isEditMode ? 'Update Expense' : 'Save Expense'}
      </button>

      {isEditMode && (
        <button
          type="button"
          onClick={() => onDelete(expenseToEdit.id)}
          className="inline-flex items-center justify-center rounded-full px-gutter-lg py-gutter-xs font-label text-label-lg text-light-error dark:text-red-400 hover:bg-light-error-container/50 dark:hover:bg-red-950/40 transition-colors duration-tap-feedback"
        >
          Delete Expense
        </button>
      )}
    </div>
  );

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={requestClose}
      title={isEditMode ? 'Edit Expense' : 'Add Expense'}
      titleId="sheet-title"
      closeLabel="Close expense sheet"
      scrollable
      footer={footerActions}
      topSlot={(viewport) => (
        <ExpenseSheetMascot
          isOpen={isOpen}
          isEditMode={isEditMode}
          viewport={viewport}
          expenses={expenses}
          settings={getSettingsForMonth(date.slice(0, 7) || selectedMonthKey)}
          selectedMonthKey={selectedMonthKey}
          draftAmount={amount}
          draftCategory={category}
          draftDate={date}
          expenseToEdit={expenseToEdit}
          sarcasmEnabled={sarcasmEnabled}
        />
      )}
    >
      <form id="expense-sheet-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg pb-1">
        {/* Giant Amount Input + Quick-Add Chips */}
        <div className="flex flex-col items-center justify-center gap-gutter-md py-gutter-xs">
          <label htmlFor="expense-amount-input" className="sr-only">
            Expense amount in Indian Rupees
          </label>
          <div className="inline-flex items-baseline justify-center gap-1">
            <span
              className="font-sans text-3xl font-medium text-light-on-surface/70 dark:text-[#9CA3AF]"
              aria-hidden="true"
            >
              ₹
            </span>
            <input
              ref={amountInputRef}
              autoFocus
              id="expense-amount-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={amount}
              onChange={(e) => {
                setAmount(toAmountText(e.target.value));
                if (error) setError('');
              }}
              style={{ width: `${Math.max(1.5, String(amount || '0').length + 0.4)}ch` }}
              className={`max-w-full text-center font-sans font-semibold tracking-tight ${
                amount.length > 10 ? 'text-3xl' : amount.length > 7 ? 'text-4xl' : 'text-5xl'
              } text-light-on-surface dark:text-[#F3F4F6] tabular-nums bg-transparent border-0 p-0 focus:ring-0 focus:outline-none placeholder:text-light-outline dark:placeholder:text-[#6B7280]`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
            {QUICK_ADD_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleQuickAddAmount(val)}
                className="inline-flex items-center justify-center rounded-full bg-light-surface-container-low dark:bg-[#222630] hover:bg-light-surface-container dark:hover:bg-[#2C313E] text-light-on-surface dark:text-[#F3F4F6] tap-target px-3.5 py-2 font-label text-label-sm tabular-nums transition-transform duration-tap-feedback active:scale-95"
              >
                +₹{val}
              </button>
            ))}
          </div>

          {error && (
            <p className="font-body text-body-sm text-light-error dark:text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <CategorySelector
          categories={categories}
          selectedCategory={category}
          onSelectCategory={setCategory}
          onAddCategory={onAddCategory}
        />

        <DateQuickPicker
          date={date}
          showDatePicker={showDatePicker}
          onSelectDate={setDate}
          onToggleDatePicker={setShowDatePicker}
        />

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="expense-note-input"
            className="font-label uppercase tracking-[0.12em] text-xs font-medium text-light-on-surface-variant dark:text-[#9CA3AF]"
          >
            Note
          </label>
          <input
            id="expense-note-input"
            type="text"
            placeholder="Add a note (optional)... e.g., Lunch & tea"
            value={note}
            onFocus={(e) => {
              const el = e.currentTarget;
              setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 120);
            }}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] placeholder:text-light-on-surface-variant dark:placeholder:text-[#6B7280] focus:border-light-primary dark:focus:border-white focus:outline-none"
          />
        </div>
      </form>
    </BottomSheet>
  );
}
