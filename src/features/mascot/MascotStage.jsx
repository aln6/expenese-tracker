import React, { useEffect, useRef, useState } from 'react';
import UncleModel from '@/features/mascot/UncleModel';
import {
  getLinesForMood,
  OPENING_LINE,
} from '@/features/mascot/sarcasmLines';
import { deriveMascotMood } from '@/features/mascot/utils/mascotMood';

export default function MascotStage({
  budgetMetrics,
  sarcasmEnabled,
  entranceSignal = 0,
}) {
  const mood = deriveMascotMood(budgetMetrics);
  const lines = getLinesForMood(mood, sarcasmEnabled);

  const [collapsed, setCollapsed] = useState(false);
  const [entered, setEntered] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [showOpening, setShowOpening] = useState(true);
  const [replayToken, setReplayToken] = useState(0);
  const [reactionToken, setReactionToken] = useState(0);

  const prevMoodRef = useRef(mood);

  // Trigger right-edge slide-in on mount and whenever entranceSignal changes (e.g. month switch)
  useEffect(() => {
    setEntered(false);
    setShowOpening(true);
    setLineIndex(0);
    setReplayToken((t) => t + 1);
    const timer = setTimeout(() => setEntered(true), 40);
    return () => clearTimeout(timer);
  }, [entranceSignal]);

  // Trigger reaction animation when budget mood shifts
  useEffect(() => {
    if (prevMoodRef.current !== mood) {
      prevMoodRef.current = mood;
      setShowOpening(false);
      setLineIndex(0);
      setReactionToken((t) => t + 1);
    }
  }, [mood]);

  const handleCycleLine = () => {
    if (showOpening) {
      setShowOpening(false);
      setLineIndex(0);
    } else {
      setLineIndex((prev) => (prev + 1) % lines.length);
    }
    setReactionToken((t) => t + 1);
  };

  const handleReplayEntrance = (e) => {
    e.stopPropagation();
    setCollapsed(false);
    setEntered(false);
    setShowOpening(true);
    setLineIndex(0);
    setReplayToken((t) => t + 1);
    setTimeout(() => setEntered(true), 40);
  };

  const activeLine = showOpening ? OPENING_LINE : lines[lineIndex % lines.length];

  if (collapsed) {
    return (
      <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-20 pointer-events-none flex justify-end">
        <button
          type="button"
          onClick={handleReplayEntrance}
          aria-label="Show PaisaEvide? Uncle"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#111111] dark:bg-[#F4F1EC] text-[#F4F1EC] dark:text-[#111111] border border-[#E05319]/40 px-3 py-1.5 text-xs font-semibold shadow-lg transition-transform active:scale-95"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            face
          </span>
          <span>Uncle</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-[84px] left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-20 pointer-events-none flex items-end justify-end gap-2">
      {/* Speech Bubble */}
      <div
        className={`pointer-events-auto max-w-[215px] mb-3 rounded-2xl rounded-br-sm bg-[#F4F1EC] dark:bg-[#171A21] border border-[#9E1B08]/25 dark:border-[#E05319]/35 px-3.5 py-2.5 shadow-[0_10px_28px_-6px_rgba(17,17,17,0.22)] transition-all duration-300 ease-out ${
          entered ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#9E1B08] dark:text-[#E05319]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E05319]" aria-hidden="true" />
            <span>{sarcasmEnabled ? 'Mallu Uncle' : 'Budget Coach'}</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleReplayEntrance}
              aria-label="Replay Uncle entrance"
              title="Replay entrance"
              className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#111111]/60 dark:text-[#F4F1EC]/60 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                replay
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Hide Uncle"
              title="Hide Uncle"
              className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#111111]/60 dark:text-[#F4F1EC]/60 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCycleLine}
          className="text-left w-full font-sans text-xs font-medium leading-snug text-[#111111] dark:text-[#F4F1EC] hover:opacity-80 transition-opacity"
        >
          “{activeLine}”
        </button>
      </div>

      {/* 3D Mascot Stage */}
      <button
        type="button"
        onClick={handleCycleLine}
        aria-label="Tap Uncle for next reaction"
        className={`pointer-events-auto w-[108px] h-[136px] shrink-0 cursor-pointer focus:outline-none transition-all duration-500 ease-out ${
          entered ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0'
        }`}
      >
        <UncleModel
          mood={mood}
          replayToken={replayToken}
          reactionToken={reactionToken}
        />
      </button>
    </div>
  );
}
