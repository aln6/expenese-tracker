import React, { useEffect, useMemo, useRef, useState } from 'react';

function segmentGraphemes(text) {
  if (!text) return [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('ml', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

const PAUSE_CHARS = new Set(['.', '!', '?', '…', ',']);

export default function SpeechBubble({
  text,
  visible,
  reducedMotion = false,
  isPaused = false,
  instant = false,
  tailDirection = 'right',
  holdMs = 6800,
  onTypingStateChange,
  onAutoDismiss,
}) {
  const graphemes = useMemo(() => segmentGraphemes(text), [text]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  const onTypingRef = useRef(onTypingStateChange);
  onTypingRef.current = onTypingStateChange;
  const onDismissRef = useRef(onAutoDismiss);
  onDismissRef.current = onAutoDismiss;

  // Reset and run grapheme-safe typewriter when text or visibility changes
  useEffect(() => {
    if (!visible || !text) {
      setRevealedCount(0);
      setIsExiting(false);
      onTypingRef.current?.(false);
      return undefined;
    }

    if (reducedMotion || instant) {
      setRevealedCount(graphemes.length);
      setIsExiting(false);
      onTypingRef.current?.(false);
      return undefined;
    }

    setRevealedCount(0);
    setIsExiting(false);
    onTypingRef.current?.(true);

    let timer;
    let idx = 0;
    let cancelled = false;

    const step = () => {
      if (cancelled) return;
      idx += 1;
      setRevealedCount(idx);
      if (idx >= graphemes.length) {
        onTypingRef.current?.(false);
        return;
      }
      const ch = graphemes[idx - 1];
      const delay = PAUSE_CHARS.has(ch) ? 135 : 28;
      timer = setTimeout(step, delay);
    };

    timer = setTimeout(step, 40);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, visible, graphemes, reducedMotion, instant]);

  const isComplete = revealedCount >= graphemes.length;

  // Start the auto-dismissal timer ONLY after typing completes
  useEffect(() => {
    if (!visible || !isComplete || isPaused) return undefined;

    let fadeTimer;
    const holdTimer = setTimeout(() => {
      setIsExiting(true);
      fadeTimer = setTimeout(() => {
        onDismissRef.current?.();
      }, 220);
    }, holdMs);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(fadeTimer);
    };
  }, [visible, isComplete, isPaused, text, holdMs]);

  if (!visible || !text) return null;

  const displayedText = graphemes.slice(0, revealedCount).join('');

  const handleBubbleTap = () => {
    if (!isComplete) {
      setRevealedCount(graphemes.length);
      onTypingRef.current?.(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={handleBubbleTap}
      className={`pointer-events-auto relative origin-right select-none ${
        reducedMotion
          ? ''
          : isExiting
            ? 'opacity-0 scale-95 transition-all duration-200 ease-in'
            : 'speech-bubble-enter'
      }`}
    >
      <div className="relative w-max min-w-[116px] max-w-[min(240px,calc(100vw-118px))] rounded-[14px] bg-white dark:bg-[#1C1E24] border border-[#E5E7EB] dark:border-[#41444C] px-3 py-2.5 shadow-[0_8px_24px_-4px_rgba(17,17,17,0.14)] dark:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.45)]">
        {/* Grid overlap reserves exact final bubble size to prevent layout shift during typing */}
        <p className="grid font-sans text-[12.5px] font-medium leading-[1.35] text-[#111111] dark:text-[#F2F2F2] break-words">
          <span className="col-start-1 row-start-1 invisible" aria-hidden="true">
            {text}
          </span>
          <span className="col-start-1 row-start-1">{displayedText}</span>
        </p>

        {/* Continuous SVG speech bubble tail */}
        {tailDirection === 'down' ? (
          <svg
            width="16"
            height="10"
            viewBox="0 0 16 10"
            fill="none"
            aria-hidden="true"
            className="absolute left-1/2 -translate-x-1/2 -bottom-[9px] pointer-events-none"
          >
            <path
              d="M1 0 L8 9 L15 0"
              className="fill-white dark:fill-[#1C1E24] stroke-[#E5E7EB] dark:stroke-[#41444C]"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <rect
              x="1.5"
              y="-1"
              width="13"
              height="2"
              className="fill-white dark:fill-[#1C1E24]"
            />
          </svg>
        ) : (
          <svg
            width="10"
            height="16"
            viewBox="0 0 10 16"
            fill="none"
            aria-hidden="true"
            className="absolute -right-[9px] top-[20px] pointer-events-none"
          >
            <path
              d="M0 1 L9 8 L0 15"
              className="fill-white dark:fill-[#1C1E24] stroke-[#E5E7EB] dark:stroke-[#41444C]"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <rect
              x="-1"
              y="1.5"
              width="2"
              height="13"
              className="fill-white dark:fill-[#1C1E24]"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
