import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import brandLogo from '@/assets/branding/logo.svg';
import { SPLASH_TIMINGS } from '@/features/splash/constants/splashTimings';
import { useSplashSequence } from '@/features/splash/hooks/useSplashSequence';
import { whenBrandFontReady } from '@/features/splash/utils/brandFont';

export default function SplashScreen({ onComplete }) {
  const { phase, skipSplash } = useSplashSequence({ onComplete });
  const curtainRef = useRef(null);
  const [showName, setShowName] = useState(false);

  useEffect(() => {
    let cancelled = false;
    whenBrandFontReady().then(() => {
      if (!cancelled) setShowName(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isExiting = phase === 'exiting';

  // The red curtain shrinks onto the Home header, which has the same gradient and corners.
  // Onboarding is all red, so there it stays full size and only fades
  useLayoutEffect(() => {
    if (!isExiting) return;
    const header = document.getElementById('home-hero')?.getBoundingClientRect();
    const { innerHeight } = window;
    const innerWidth = document.documentElement.clientWidth;
    curtainRef.current?.animate?.(
      [
        { left: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`, borderRadius: '0px' },
        {
          left: `${header?.left ?? 0}px`,
          width: `${header?.width ?? innerWidth}px`,
          height: `${header?.height ?? innerHeight}px`,
          borderRadius: header ? '0px 0px 32px 32px' : '0px',
        },
      ],
      {
        duration: SPLASH_TIMINGS.curtainDuration,
        easing: 'cubic-bezier(0.65, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );
    const { curtainDuration, curtainFade } = SPLASH_TIMINGS;
    curtainRef.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], {
      delay: curtainDuration - curtainFade,
      duration: curtainFade,
      easing: 'ease-in-out',
      fill: 'forwards',
    });
  }, [isExiting]);

  if (phase === 'done') {
    return null;
  }

  const riseClass = `transition-all duration-500 ease-out ${
    showName ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
  }`;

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
      className={`fixed inset-0 z-50 cursor-pointer focus:outline-none overflow-hidden ${
        isExiting ? 'pointer-events-none' : ''
      }`}
    >
      <div
        ref={curtainRef}
        className="crimson-gradient absolute top-0 left-0 w-full h-full overflow-hidden"
      >
        {/* Position and sizes match the loading shell in index.html, so nothing jumps */}
        <div
          className={`absolute top-0 inset-x-0 h-[100dvh] flex flex-col items-center justify-center text-center text-white transition-all duration-300 ease-out ${
            isExiting ? 'opacity-0 -translate-y-24' : 'opacity-100'
          }`}
        >
          <img src={brandLogo} alt="" className="w-32 h-32" />
          <p
            className={`mt-3 font-headline text-4xl leading-10 font-bold tracking-tight ${riseClass}`}
          >
            PaisaEvide?
          </p>
          <p
            className={`mt-2 font-headline text-base leading-6 font-medium text-white/85 delay-150 ${riseClass}`}
          >
            Salary vannu. Paisa evide?
          </p>
        </div>
      </div>
    </div>
  );
}
