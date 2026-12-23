import React, { useEffect, useRef, useState } from 'react';
import { getTodayDateStr, getYesterdayDateStr } from '../utils/budget';

const QUICK_ADD_AMOUNTS = [50, 100, 200, 500];

export default function ExpenseSheet({
  isOpen,
  expenseToEdit,
  categories,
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
  const [showCustomCategory, setShowCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setShowCustomCategory(false);
    setCustomCategoryName('');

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
    // Only reset form state when opening the sheet or switching the edited expense
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, expenseToEdit]);

  if (!isOpen) return null;

  const todayStr = getTodayDateStr();
  const yesterdayStr = getYesterdayDateStr();
  const dateMode =
    !showDatePicker && date === todayStr
      ? 'Today'
      : !showDatePicker && date === yesterdayStr
        ? 'Yesterday'
        : 'Pick Date';

  const handleQuickAddAmount = (delta) => {
    setAmount((prev) => String((Number(prev) || 0) + delta));
    if (error) setError('');
    amountInputRef.current?.focus();
  };

  const handleSaveCategory = () => {
    const trimmed = customCategoryName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setCategory(trimmed);
    setCustomCategoryName('');
    setShowCustomCategory(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Math.round(Number(amount));
    if (!numericAmount || numericAmount <= 0) {
      setError('Please enter an amount greater than ₹0.');
      amountInputRef.current?.focus();
      return;
    }
    const finalDate = date || todayStr;
    onSave({
      id: expenseToEdit ? expenseToEdit.id : undefined,
      amount: numericAmount,
      category: category || categories[0] || 'Other',
      date: finalDate,
      monthKey: finalDate.slice(0, 7),
      note: note.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="w-full max-w-md rounded-t-xl bg-light-surface-container-lowest dark:bg-[#171A21] px-card-pad pt-gutter-md pb-gutter-xl shadow-[0_-12px_40px_-8px_rgba(17,17,17,0.18)] flex flex-col gap-gutter-lg max-h-[92vh] overflow-y-auto sheet-enter"
      >
        {/* Drag Handle + Header */}
        <div className="flex flex-col gap-gutter-md">
          <div className="w-10 h-1 rounded-full bg-light-outline-variant dark:bg-[#2A2F3A] mx-auto" aria-hidden="true" />
          <div className="grid grid-cols-[32px_1fr_32px] items-center">
            <div aria-hidden="true" />
            <h2 id="sheet-title" className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] text-center">
              {isEditMode ? 'Edit Expense' : 'Add Expense'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close expense sheet"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E] transition-colors duration-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-white"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          {/* Giant Amount Input + Quick-Add Chips */}
          <div className="flex flex-col items-center justify-center gap-gutter-md py-gutter-xs">
            <label htmlFor="expense-amount-input" className="sr-only">
              Expense amount in Indian Rupees
            </label>
            <div className="inline-flex items-baseline justify-center gap-1">
              <span className="font-sans text-3xl font-medium text-light-on-surface/70 dark:text-[#9CA3AF]" aria-hidden="true">
                ₹
              </span>
              <input
                ref={amountInputRef}
                autoFocus
                id="expense-amount-input"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                style={{ width: `${Math.max(1.5, String(amount || '0').length + 0.4)}ch` }}
                className="text-center font-sans font-semibold tracking-tight text-5xl text-light-on-surface dark:text-[#F3F4F6] tabular-nums bg-transparent border-0 p-0 focus:ring-0 focus:outline-none placeholder:text-light-outline dark:placeholder:text-[#6B7280]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
              {QUICK_ADD_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAddAmount(val)}
                  className="inline-flex items-center justify-center rounded-full bg-light-surface-container-low dark:bg-[#222630] hover:bg-light-surface-container dark:hover:bg-[#2C313E] text-light-on-surface dark:text-[#F3F4F6] px-gutter-md py-1.5 font-label text-label-sm tabular-nums transition-transform duration-tap-feedback active:scale-95"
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

          {/* Category Selector */}
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-mono uppercase tracking-[0.12em] text-[11px] font-medium text-light-on-surface-variant dark:text-[#9CA3AF]">
              Category
            </span>

            <div className="flex flex-wrap items-center gap-gutter-sm" role="radiogroup" aria-label="Expense category">
              {categories.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setCategory(cat)}
                    className={`inline-flex items-center rounded-full px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-tap-feedback ${
                      isSelected
                        ? 'bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111]'
                        : 'bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowCustomCategory((prev) => !prev)}
                className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-gutter-sm font-label text-label-lg border border-dashed border-light-outline dark:border-[#3A404E] text-light-on-surface-variant dark:text-[#9CA3AF] hover:border-light-primary dark:hover:border-white hover:text-light-on-surface dark:hover:text-[#F3F4F6] transition-colors duration-tap-feedback"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span>Add Category</span>
              </button>
            </div>

            {showCustomCategory && (
              <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                <label htmlFor="sheet-custom-category-input" className="sr-only">
                  Custom category name
                </label>
                <input
                  id="sheet-custom-category-input"
                  type="text"
                  autoFocus
                  placeholder="e.g., Health, Coffee"
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCategory();
                    }
                  }}
                  className="flex-1 rounded-full border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] placeholder:text-light-on-surface-variant dark:placeholder:text-[#6B7280] focus:border-light-primary dark:focus:border-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveCategory}
                  className="inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-lg py-gutter-sm font-label text-label-lg transition-transform duration-tap-feedback active:scale-95"
                >
                  Save
                </button>
              </div>
            )}
          </div>

          {/* Quick Date Row */}
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-mono uppercase tracking-[0.12em] text-[11px] font-medium text-light-on-surface-variant dark:text-[#9CA3AF]">
              Date
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm" role="radiogroup" aria-label="Expense date">
              <button
                type="button"
                role="radio"
                aria-checked={dateMode === 'Today'}
                onClick={() => {
                  setDate(todayStr);
                  setShowDatePicker(false);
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
                  setDate(yesterdayStr);
                  setShowDatePicker(false);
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
                onClick={() => setShowDatePicker(true)}
                className={`inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-tap-feedback ${
                  dateMode === 'Pick Date'
                    ? 'bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111]'
                    : 'bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E]'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  calendar_today
                </span>
                <span>{dateMode === 'Pick Date' && date ? date : 'Pick Date'}</span>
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
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] focus:border-light-primary dark:focus:border-white focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Note Input */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="expense-note-input"
              className="font-mono uppercase tracking-[0.12em] text-[11px] font-medium text-light-on-surface-variant dark:text-[#9CA3AF]"
            >
              Note
            </label>
            <input
              id="expense-note-input"
              type="text"
              placeholder="Add a note (optional)... e.g., Lunch & tea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] placeholder:text-light-on-surface-variant dark:placeholder:text-[#6B7280] focus:border-light-primary dark:focus:border-white focus:outline-none"
            />
          </div>

          {/* Bottom Actions */}
          <div className="flex flex-col items-center gap-gutter-sm pt-gutter-xs">
            <button
              type="submit"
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
        </form>
      </section>
    </div>
  );
}
