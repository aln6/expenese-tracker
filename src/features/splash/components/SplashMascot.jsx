import React from 'react';
import chayaSplashWebp from '@/assets/splash/chaya-splash.webp';
import thankanNeutralWebp from '@/assets/mascot/expressions/thankan-neutral.webp';

export default function SplashMascot({
  mode = 'animated',
  onAnimatedReady,
  onAnimatedError,
  onFallbackError,
}) {
  if (mode === 'none') {
    return null;
  }

  const isFallback = mode === 'static-fallback';

  return (
    <div className="relative flex items-end justify-center">
      {/* Subtle warm orange ambient glow behind Thankan Chettan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-44 h-44 rounded-full bg-[#E05319]/15 dark:bg-[#E05319]/20 blur-3xl"
      />
      {/* Soft grounding shadow under sandals */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 mx-auto w-24 h-3 rounded-full bg-black/15 dark:bg-black/45 blur-sm"
      />

      {/* Stationary full-body Thankan Chettan */}
      <div className="relative h-[38dvh] min-h-[196px] max-h-[320px] aspect-[1/2] select-none">
        <img
          src={isFallback ? thankanNeutralWebp : chayaSplashWebp}
          alt=""
          aria-hidden="true"
          width={512}
          height={1024}
          decoding="async"
          draggable={false}
          onLoad={isFallback ? undefined : onAnimatedReady}
          onError={isFallback ? onFallbackError : onAnimatedError}
          className="w-full h-full object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.22)]"
        />
      </div>
    </div>
  );
}
