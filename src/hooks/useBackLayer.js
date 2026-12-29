import { useEffect, useRef } from 'react';

// Everything the phone's back button should close, newest last: pages, sheets, onboarding steps.
// While anything is open there is one extra history entry, so "back" closes it instead of
// leaving the app.
const layers = [];
let hasEntry = false;
let ignoreNextPop = false;
let syncTimer = 0;

function sync() {
  if (ignoreNextPop) return; // our own back() is still on its way
  if (layers.length > 0 && !hasEntry) {
    window.history.pushState({ paisaLayer: true }, '');
    hasEntry = true;
  } else if (layers.length === 0 && hasEntry) {
    hasEntry = false;
    ignoreNextPop = true;
    window.history.back();
  }
}

// Delayed, so closing one layer and opening another in the same moment changes nothing
function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sync, 0);
}

window.addEventListener('popstate', () => {
  if (ignoreNextPop) {
    ignoreNextPop = false;
    scheduleSync();
    return;
  }
  hasEntry = false;
  layers[layers.length - 1]?.current();
  scheduleSync();
});

export function useBackLayer(isOpen, onBack) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!isOpen) return undefined;
    layers.push(onBackRef);
    scheduleSync();
    return () => {
      layers.splice(layers.indexOf(onBackRef), 1);
      scheduleSync();
    };
  }, [isOpen]);
}
