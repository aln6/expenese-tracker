const FONT_URL = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

// Text and icon fonts load before the worker is in charge, so keep copies of them too
async function copyFonts() {
  const cache = await caches.open('paisa-fonts');
  const urls = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((name) => FONT_URL.test(name));
  await Promise.all(
    urls.map(async (url) => (await cache.match(url)) || cache.add(url).catch(() => {}))
  );
}

/** Saves the app on the device after the first visit, so it opens without internet. */
export function enableOffline() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      document.fonts?.addEventListener('loadingdone', () => copyFonts().catch(() => {}));
      await copyFonts();
    } catch {
      // Offline support is a bonus: the app works without it
    }
  });
}
