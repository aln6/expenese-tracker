import React from 'react';
import { STEPS } from '@/features/onboarding/onboardingSteps';

export default function StepHeader({ index, onBack }) {
  return (
    <div className="shrink-0 grid grid-cols-[40px_1fr_40px] items-center h-10">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to the previous question"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 border border-white/20 text-white active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
      ) : (
        <div aria-hidden="true" />
      )}
      <div
        role="img"
        aria-label={`Step ${index + 1} of ${STEPS.length}`}
        className="flex items-center justify-center gap-1.5"
      >
        {STEPS.map((step, i) => (
          <span
            key={step}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === index ? 'w-[26px] bg-white' : 'w-2 bg-white/35'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
