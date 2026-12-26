import React, { useState } from 'react';

export default function CategoryManagerCard({
  categories,
  onAddCategory,
  onRemoveCategory,
}) {
  const [newCategory, setNewCategory] = useState('');

  const handleAddCat = (e) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategory('');
  };

  return (
    <section aria-label="Custom categories">
      <article className="rounded-lg border border-black/[0.08] dark:border-white/10 bg-light-surface-container-lowest dark:bg-[#171A21] p-card-pad shadow-[0_4px_20px_-2px_rgba(17,17,17,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.35)] flex flex-col gap-gutter-lg">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6]">
          Your Categories
        </h2>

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
  );
}
