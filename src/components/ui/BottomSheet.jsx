import React, { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function BottomSheet({
  isOpen,
  onClose,
  title,
  titleId,
  closeLabel = 'Close modal',
  scrollable = false,
  children,
}) {
  const sheetRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (
        previousFocusRef.current &&
        typeof previousFocusRef.current.focus === 'function'
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full max-w-md rounded-t-xl bg-light-surface-container-lowest dark:bg-[#171A21] px-card-pad pt-gutter-md pb-gutter-xl shadow-[0_-12px_40px_-8px_rgba(17,17,17,0.18)] flex flex-col gap-gutter-lg sheet-enter ${
          scrollable ? 'max-h-[92vh] overflow-y-auto' : ''
        }`}
      >
        <div className="flex flex-col gap-gutter-md">
          <div
            className="w-10 h-1 rounded-full bg-light-outline-variant dark:bg-[#2A2F3A] mx-auto"
            aria-hidden="true"
          />
          <div className="grid grid-cols-[32px_1fr_32px] items-center">
            <div aria-hidden="true" />
            <h2
              id={titleId}
              className="font-title text-title-md text-light-on-surface dark:text-[#F3F4F6] text-center"
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-[#222630] text-light-on-surface dark:text-[#F3F4F6] hover:bg-light-surface-container dark:hover:bg-[#2C313E] transition-colors duration-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-white"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        {children}
      </section>
    </div>
  );
}
