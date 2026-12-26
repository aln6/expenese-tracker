import React from 'react';

export default function PrimaryButton({ children }) {
  return (
    <button
      type="submit"
      className="w-full h-[54px] shrink-0 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-sans text-base font-semibold transition-transform duration-tap-feedback active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B08] focus-visible:ring-offset-2"
    >
      {children}
    </button>
  );
}
