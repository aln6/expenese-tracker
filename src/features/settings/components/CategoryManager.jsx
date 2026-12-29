import React, { useState } from 'react';
import { MAX_CATEGORY_LENGTH } from '@/utils/budget';

export default function CategoryManager({
  categories,
  onAddCategory,
  onRemoveCategory,
}) {
  const [newCategory, setNewCategory] = useState('');
  const [message, setMessage] = useState('');
  const [removing, setRemoving] = useState(null);

  const handleAddCat = (e) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    const existing = categories.find((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      setMessage(`You already have ${existing}.`);
      return;
    }
    onAddCategory(trimmed);
    setMessage(`${trimmed} added.`);
    setNewCategory('');
  };

  return (
    <div className="flex flex-col gap-gutter-lg pb-1">
      <form onSubmit={handleAddCat} className="flex items-center gap-gutter-sm">
        <label htmlFor="setup-new-category-input" className="sr-only">
          New category name
        </label>
        <input
          id="setup-new-category-input"
          type="text"
          placeholder="Type new category..."
          value={newCategory}
          maxLength={MAX_CATEGORY_LENGTH}
          onChange={(e) => {
            setNewCategory(e.target.value);
            setMessage('');
          }}
          className="flex-1 min-w-0 rounded-full border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] placeholder:text-light-on-surface-variant dark:placeholder:text-[#6B7280] focus:border-light-primary dark:focus:border-white focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-lg py-gutter-sm font-label text-label-lg shadow-sm transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 hover:opacity-90 shrink-0"
        >
          Add
        </button>
      </form>

      {removing ? (
        <div role="alertdialog" aria-label={`Remove ${removing}?`} className="flex flex-col gap-gutter-sm">
          <p className="text-center font-sans text-sm text-[#111111] dark:text-[#F3F4F6]">
            Remove <b className="font-semibold">{removing}</b>? Expenses already saved in it stay.
          </p>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              autoFocus
              onClick={() => setRemoving(null)}
              className="min-h-[44px] rounded-full bg-[#F3F4F6] dark:bg-[#222630] text-[#111111] dark:text-[#F3F4F6] font-label text-label-lg"
            >
              Keep
            </button>
            <button
              type="button"
              onClick={() => {
                onRemoveCategory(removing);
                setMessage(`${removing} removed.`);
                setRemoving(null);
              }}
              className="min-h-[44px] rounded-full bg-[#BF0715] text-white font-label text-label-lg"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        message && (
          <p role="status" className="text-center font-sans text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            {message}
          </p>
        )
      )}

      <div className="flex flex-wrap items-center gap-gutter-sm">
        {categories.map((cat) => (
          <span
            key={cat}
            className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] pl-gutter-md pr-gutter-sm py-gutter-xs"
          >
            <span className="font-label text-label-lg">{cat}</span>
            <button
              type="button"
              onClick={() => {
                setRemoving(cat);
                setMessage('');
              }}
              disabled={categories.length <= 1}
              aria-label={`Remove ${cat} category`}
              className="inline-flex items-center justify-center w-8 h-8 -my-1 -mr-1 rounded-full text-light-on-surface-variant dark:text-[#9CA3AF] hover:bg-light-surface-container dark:hover:bg-[#2C313E] hover:text-light-on-surface dark:hover:text-[#F3F4F6] transition-colors disabled:opacity-30"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                close
              </span>
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
