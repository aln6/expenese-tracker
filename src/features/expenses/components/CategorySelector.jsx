import React, { useState } from 'react';
import { MAX_CATEGORY_LENGTH } from '@/utils/budget';

export default function CategorySelector({
  categories,
  selectedCategory,
  onSelectCategory,
  onAddCategory,
}) {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customName, setCustomName] = useState('');

  // Keep orphaned category selectable if an edited expense's category was deleted
  const visibleCategories =
    selectedCategory && !categories.includes(selectedCategory)
      ? [selectedCategory, ...categories]
      : categories;

  const handleSaveCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    // Typing one that already exists just picks it
    const existing = visibleCategories.find((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (!existing) onAddCategory(trimmed);
    onSelectCategory(existing || trimmed);
    setCustomName('');
    setShowCustomInput(false);
  };

  return (
    <div className="flex flex-col gap-gutter-sm">
      <span className="font-label uppercase tracking-[0.12em] text-xs font-medium text-light-on-surface-variant dark:text-[#9CA3AF]">
        Category
      </span>

      <div className="flex flex-wrap items-center gap-gutter-sm" role="radiogroup" aria-label="Expense category">
        {visibleCategories.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectCategory(cat)}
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
          onClick={() => setShowCustomInput((prev) => !prev)}
          className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-gutter-sm font-label text-label-lg border border-dashed border-light-outline dark:border-[#3A404E] text-light-on-surface-variant dark:text-[#9CA3AF] hover:border-light-primary dark:hover:border-white hover:text-light-on-surface dark:hover:text-[#F3F4F6] transition-colors duration-tap-feedback"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            add
          </span>
          <span>Add Category</span>
        </button>
      </div>

      {showCustomInput && (
        <div className="flex items-center gap-gutter-sm pt-gutter-xs">
          <label htmlFor="sheet-custom-category-input" className="sr-only">
            Custom category name
          </label>
          <input
            id="sheet-custom-category-input"
            type="text"
            autoFocus
            maxLength={MAX_CATEGORY_LENGTH}
            placeholder="e.g., Health, Coffee"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveCustom();
              }
            }}
            className="flex-1 rounded-full border border-light-outline-variant dark:border-[#2A2F3A] bg-light-surface-container-low dark:bg-[#222630] px-gutter-lg py-gutter-sm font-body text-body-md text-light-on-surface dark:text-[#F3F4F6] placeholder:text-light-on-surface-variant dark:placeholder:text-[#6B7280] focus:border-light-primary dark:focus:border-white focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveCustom}
            className="inline-flex items-center justify-center rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-lg py-gutter-sm font-label text-label-lg transition-transform duration-tap-feedback active:scale-95"
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}
