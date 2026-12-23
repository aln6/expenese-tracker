import React from 'react';
import { formatMonthLabel, shiftMonthKey } from '../utils/budget';

export default function TopHeader({
  selectedMonthKey,
  onSelectMonth,
  onOpenSetup,
  isDark,
  onToggleTheme,
  variant = 'light',
}) {
  const isGradient = variant === 'gradient';

  const pillBtnClass = isGradient
    ? 'bg-white/15 backdrop-blur-md border border-white/20 text-white hover:bg-white/25'
    : 'bg-light-surface-container-lowest dark:bg-[#171A21] text-light-on-surface dark:text-[#F3F4F6] shadow-[0_4px_16px_-2px_rgba(17,17,17,0.06)] dark:shadow-[0_4px_16px_-2px_rgba(0,0,0,0.4)] hover:bg-light-surface-container-low dark:hover:bg-[#222630]';

  const switcherShellClass = isGradient
    ? 'bg-white/15 backdrop-blur-md border border-white/20 text-white'
    : 'bg-light-surface-container-lowest dark:bg-[#171A21] shadow-[0_4px_16px_-2px_rgba(17,17,17,0.06)] dark:shadow-[0_4px_16px_-2px_rgba(0,0,0,0.4)]';

  const arrowBtnClass = isGradient
    ? 'text-white/80 hover:bg-white/15 hover:text-white'
    : 'text-light-on-surface-variant dark:text-[#9CA3AF] hover:bg-light-surface-container-low dark:hover:bg-[#222630] hover:text-light-on-surface dark:hover:text-[#F3F4F6]';

  const labelClass = isGradient
    ? 'text-white'
    : 'text-light-on-surface dark:text-[#F3F4F6]';

  return (
    <header className="grid grid-cols-[40px_1fr_40px] items-center gap-gutter-sm mb-4 relative z-20">
      {/* Dark / Light Mode Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
          isGradient ? 'focus-visible:ring-white' : 'focus-visible:ring-light-primary dark:focus-visible:ring-white'
        } ${pillBtnClass}`}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          {isDark ? 'light_mode' : 'dark_mode'}
        </span>
      </button>

      {/* Centered Frosted Pill Month Switcher */}
      <div className="flex justify-center">
        <div className={`inline-flex items-center rounded-full p-1 ${switcherShellClass}`}>
          <button
            type="button"
            onClick={() => onSelectMonth(shiftMonthKey(selectedMonthKey, -1))}
            aria-label="Previous month"
            className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition-colors duration-tap-feedback ${arrowBtnClass}`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_left
            </span>
          </button>

          <span className={`px-3 py-1 font-sans text-xs font-semibold tracking-wide select-none ${labelClass}`}>
            {formatMonthLabel(selectedMonthKey)}
          </span>

          <button
            type="button"
            onClick={() => onSelectMonth(shiftMonthKey(selectedMonthKey, 1))}
            aria-label="Next month"
            className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition-colors duration-tap-feedback ${arrowBtnClass}`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>
      </div>

      {/* Circular Settings Gear Icon */}
      <button
        type="button"
        onClick={onOpenSetup}
        aria-label="Settings"
        className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
          isGradient ? 'focus-visible:ring-white' : 'focus-visible:ring-light-primary dark:focus-visible:ring-white'
        } ${pillBtnClass}`}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          settings
        </span>
      </button>
    </header>
  );
}
