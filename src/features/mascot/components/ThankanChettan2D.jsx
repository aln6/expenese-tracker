import React from 'react';

export default function ThankanChettan2D({
  src,
  animState = 'idle',
  shouldBreathe = false,
}) {
  const isEntering = animState === 'entering';
  const isExiting = animState === 'exiting';
  const isReacting = animState === 'reacting';

  return (
    <div
      className={`w-full h-full flex items-end justify-center select-none pointer-events-none origin-bottom transition-transform duration-200 ease-out ${
        isEntering ? 'thankan-enter-sway' : ''
      } ${isExiting ? 'thankan-exit-slide' : ''} ${
        isReacting ? 'scale-[1.04] -rotate-1' : 'scale-100 rotate-0'
      }`}
    >
      <img
        src={src}
        alt="Thankan Chettan (തങ്കൻ ചേട്ടൻ)"
        width={512}
        height={1024}
        decoding="async"
        draggable={false}
        className={`w-full h-full object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.2)] origin-bottom ${
          shouldBreathe ? 'animate-thankan-breathe' : ''
        }`}
      />
    </div>
  );
}
