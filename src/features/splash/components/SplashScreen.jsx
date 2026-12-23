import React from 'react';
import brandLogo from '@/assets/branding/logo.png';
import SpeechBubble from '@/features/mascot/components/SpeechBubble';
import SplashMascot from '@/features/splash/components/SplashMascot';
import { useSplashSequence } from '@/features/splash/hooks/useSplashSequence';
import '@/features/splash/styles/splash.css';

export default function SplashScreen({ onComplete }) {
  const {
    phase,
    mode,
    handleAnimatedReady,
    handleAnimatedError,
    handleFallbackError,
    skipSplash,
  } = useSplashSequence({ onComplete });

  if (phase === 'dashboard-ready') {
    return null;
  }

  const isExiting = phase === 'splash-exiting';

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      skipSplash();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="PaisaEvide? intro. Tap or press Enter to skip."
      onClick={skipSplash}
      onKeyDown={handleKeyDown}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#FAF8F5] dark:bg-[#111318] cursor-pointer focus:outline-none overflow-hidden transition-opacity duration-250 ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'chaya-splash-fade-in'
      }`}
    >
      {/* Single vertically centered composition */}
      <div className="w-full max-w-md max-h-[100dvh] flex flex-col items-center justify-center gap-4 px-6 py-[max(1.5rem,env(safe-area-inset-top))]">
        {/* Compact Brand + Tagline */}
        <header className="flex flex-col items-center text-center gap-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#111111] p-1.5 shadow-md border border-black/10 dark:border-white/15 flex items-center justify-center shrink-0">
              <img
                src={brandLogo}
                alt="PaisaEvide? logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-sans text-xl font-bold tracking-tight text-[#111111] dark:text-[#F4F1EC]">
              PaisaEvide?
            </span>
          </div>
          <p className="font-sans text-xs sm:text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            Salary vannu. Paisa evide?
          </p>
        </header>

        {/* Compact Speech Bubble directly above Thankan Chettan + Stationary Mascot */}
        <div className="flex flex-col items-center gap-2 mt-1">
          <SpeechBubble
            text="Chaya kudichittu nokkam!"
            visible={true}
            instant={true}
            isPaused={true}
            tailDirection="down"
          />

          <SplashMascot
            mode={mode}
            onAnimatedReady={handleAnimatedReady}
            onAnimatedError={handleAnimatedError}
            onFallbackError={handleFallbackError}
          />
        </div>
      </div>
    </div>
  );
}
