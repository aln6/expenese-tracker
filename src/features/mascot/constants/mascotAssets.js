import thankanNeutral from '@/assets/mascot/expressions/thankan-neutral.webp';
import thankanPayday from '@/assets/mascot/expressions/thankan-payday.webp';
import thankanJudging from '@/assets/mascot/expressions/thankan-judging.webp';
import thankanShocked from '@/assets/mascot/expressions/thankan-shocked.webp';
import thankanSaved from '@/assets/mascot/expressions/thankan-saved.webp';
import thankanBlink01 from '@/assets/mascot/animations/thankan-blink-01.webp';
import thankanChaya01 from '@/assets/mascot/animations/thankan-chaya-01.webp';
import thankanChaya02 from '@/assets/mascot/animations/thankan-chaya-02.webp';

export const MOOD_POSE_SRC = {
  neutral: thankanNeutral,
  mood_payday: thankanPayday,
  mood_judging: thankanJudging,
  mood_shocked: thankanShocked,
  mood_saved: thankanSaved,
};

export const BLINK_SRC = thankanBlink01;

// Mid-lift -> sip hold -> mid-lift back to active mood pose
export const CHAYA_SEQUENCE = [thankanChaya01, thankanChaya02, thankanChaya02, thankanChaya01];

export const PRELOAD_SOURCES = [
  thankanNeutral,
  thankanPayday,
  thankanJudging,
  thankanShocked,
  thankanSaved,
  thankanBlink01,
];

export const LAZY_SOURCES = [thankanChaya01, thankanChaya02];

export function preloadImages(urls) {
  return Promise.all(
    urls.map((src) => {
      const img = new Image();
      img.src = src;
      if (typeof img.decode === 'function') {
        return img.decode().catch(() => {});
      }
      return Promise.resolve();
    })
  );
}
