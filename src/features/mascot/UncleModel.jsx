import React, { useEffect, useRef } from 'react';
import { loadMascot } from '@/features/mascot/loadMascot';

const REACTION_CLIPS = {
  mood_judging: 'react_judging',
  mood_shocked: 'react_shocked',
};

function clipFor(animState, mood) {
  if (animState === 'drinking') return 'sip_chaya';
  if (animState === 'reacting') return REACTION_CLIPS[mood] || 'react_saved';
  return null;
}

/** 3D Thankan Chettan, filling its parent's height. Renders nothing visible if WebGL is unavailable. */
export default function UncleModel({
  mood = 'neutral',
  animState = 'idle',
  priority = 0,
  onReady,
  onError,
  onArrived,
}) {
  const hostRef = useRef(null);
  const handleRef = useRef(null);

  const latestRef = useRef(null);
  latestRef.current = { mood, animState, onReady, onError, onArrived };

  const act = () => {
    const { mood: nowMood, animState: nowState } = latestRef.current;
    if (nowState === 'entering') {
      handleRef.current?.walkIn(() => latestRef.current.onArrived?.());
      return;
    }
    const clip = clipFor(nowState, nowMood);
    if (clip) handleRef.current?.play(clip);
  };

  useEffect(() => {
    let cancelled = false;
    loadMascot().then(
      (stage) => {
        if (cancelled) return;
        handleRef.current = stage.attach(hostRef.current, {
          priority,
          mood: latestRef.current.mood,
        });
        act();
        latestRef.current.onReady?.();
      },
      (error) => {
        if (cancelled) return;
        console.warn('Thankan Chettan could not be shown in 3D.', error);
        latestRef.current.onError?.();
        if (latestRef.current.animState === 'entering') latestRef.current.onArrived?.();
      }
    );
    return () => {
      cancelled = true;
      handleRef.current?.detach();
      handleRef.current = null;
    };
  }, [priority]);

  useEffect(() => {
    handleRef.current?.setMood(mood);
  }, [mood]);

  // Keyed on animState so a mood change mid-reaction doesn't restart the clip
  useEffect(act, [animState]);

  return (
    <div
      ref={hostRef}
      className={`relative w-full h-full select-none pointer-events-none [&>canvas]:absolute [&>canvas]:bottom-0 [&>canvas]:left-1/2 [&>canvas]:-translate-x-1/2 [&>canvas]:max-w-none ${
        animState === 'exiting' ? 'thankan-exit-slide' : ''
      }`}
    />
  );
}
