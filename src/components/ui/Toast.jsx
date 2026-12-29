import React from 'react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const { message, action } = toast;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] pl-gutter-lg pr-gutter-lg py-gutter-sm font-label text-label-lg shadow-[0_10px_24px_-4px_rgba(17,17,17,0.3)] flex items-center gap-gutter-xs whitespace-nowrap sheet-enter"
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        check_circle
      </span>
      <span>{message}</span>
      {action && (
        <button
          type="button"
          onClick={() => {
            onDismiss();
            action.onClick();
          }}
          className="tap-target ml-2 px-1 py-1 font-bold underline underline-offset-2 text-[#FFB347] dark:text-[#9E1B08]"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
