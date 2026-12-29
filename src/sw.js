// Lets the app open without internet. vite.config.js fills in the version and file list.
const CACHE = 'paisa-app-__VERSION__';
const FONT_CACHE = 'paisa-fonts';
const FILES = __FILES__;
// Servers add a Vary header that would otherwise stop saved files from matching
const MATCH = { ignoreSearch: true, ignoreVary: true };
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((n) => n.startsWith('paisa-app-') && n !== CACHE).map((n) => caches.delete(n))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Pages: always the newest when online, the saved one when not
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/', MATCH)));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(request, MATCH).then((hit) => hit || fetch(request)));
    return;
  }

  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(request, { ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(FONT_CACHE).then((cache) => cache.put(request, copy));
            return response;
          })
      )
    );
  }
});
