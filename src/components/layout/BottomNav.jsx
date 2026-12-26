import React from 'react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'analytics', label: 'Charts', icon: 'bar_chart' },
  { id: 'history', label: 'History', icon: 'history' },
];

export default function BottomNav({ activeTab, onSelectTab, onAddClick, mascotSlot = null }) {
  return (
    <>
      {/* Fades the page out behind the buttons so rows don't show through the gaps */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 z-20 w-full max-w-md h-28 pointer-events-none bg-gradient-to-t from-white via-white/90 to-white/0 dark:from-[#0D0F14] dark:via-[#0D0F14]/90 dark:to-[#0D0F14]/0"
      />
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-30 flex items-center justify-center gap-3 pointer-events-none">
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto h-14 p-1.5 rounded-full bg-white dark:bg-[#171A21] shadow-lg border border-black/5 dark:border-white/10 flex items-center gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`h-11 rounded-full flex items-center justify-center transition-all duration-200 ease-out active:scale-95 ${
                  isActive
                    ? 'px-4 gap-2 bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                    : 'w-11 text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#222630] hover:text-[#111111] dark:hover:text-[#F3F4F6]'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[21px] shrink-0"
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                {isActive && (
                  <span className="font-body text-[14px] leading-none font-bold tracking-normal whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="relative shrink-0">
          {mascotSlot}
          <button
            type="button"
            onClick={onAddClick}
            aria-label="Log new expense"
            className="pointer-events-auto w-14 h-14 rounded-full shrink-0 flex items-center justify-center bg-[#111111] dark:bg-white text-white dark:text-[#111111] shadow-lg transition-transform duration-tap-feedback ease-tap-feedback active:scale-95 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-white focus-visible:ring-offset-2"
          >
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              add
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
