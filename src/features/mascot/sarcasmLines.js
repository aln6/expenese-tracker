import { STORAGE_KEYS } from '@/constants/storage';
import { deriveMascotMood } from '@/features/mascot/utils/mascotMood';

export const SARCASM_STORAGE_KEY = STORAGE_KEYS.SARCASM;

export const OPENING_LINE = 'Appo thodanguvale?';

export const MOOD_LINES = {
  mood_payday: {
    sarcastic: [
      'Appo thodanguvale? Salary vannallo, ini Zomato-kkaru happy aakum!',
      'Rich vibes only! Two days kazhinjal ee chiriyokke kaanam.',
      'Kidu! Save cheyyanulla mood okke ippo undallo, alle?',
    ],
    polite: [
      'Appo thodanguvale? Great start to the month!',
      'Your budget is fresh and on track.',
      'Plenty of room to hit your savings target.',
    ],
  },
  mood_saved: {
    sarcastic: [
      'Appo thodanguvale? Aaha, savings target safe aanallo!',
      'Chaya kudichu chill aayikko, budget control-il aanu.',
      'Nalla kutti! Ee discipline month end vare venam tto.',
    ],
    polite: [
      'Appo thodanguvale? You are right on track!',
      'Steady spending—your savings target is safe.',
      'Keep up this pace for the rest of the month.',
    ],
  },
  mood_judging: {
    sarcastic: [
      'Appo thodanguvale? Aa coffee valya aavashyam aayirunno?',
      'Budget tight aavunnundu... Thankan Chettan kannu vechittundu tto.',
      'Kurachu control cheyyu mone, month theeraan iniyum divasam undu.',
    ],
    polite: [
      'Appo thodanguvale? Spending is picking up.',
      'Keep an eye on your daily safe spend.',
      'A few mindful days will keep your target safe.',
    ],
  },
  mood_shocked: {
    sarcastic: [
      'Appo thodanguvale? Ayyo! Savings target-um poyi, paisa evide?!',
      'Kandittilla! Ee month-inte salary motham evide poyi?',
      'Red alert! Ini chaya mathram kudichu jeevikendi varum!',
    ],
    polite: [
      'Appo thodanguvale? You have dipped into your savings target.',
      'Daily safe spend is ₹0—time to pause non-essentials.',
      'Review recent expenses to get back on track.',
    ],
  },
};

export { deriveMascotMood };

export function getLinesForMood(mood, sarcasmEnabled) {
  const bucket = MOOD_LINES[mood] || MOOD_LINES.mood_saved;
  return sarcasmEnabled ? bucket.sarcastic : bucket.polite;
}
