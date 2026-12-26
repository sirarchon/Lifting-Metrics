// Keeps a copy of the app on the phone so it opens and logs without a connection.
// VERSION and FILES are written by `npm run stamp`. Run it after any change, or
// phones keep the old copy. `npm test` fails if it was forgotten.
const VERSION = '1668c75016c7';
const FILES = ["./","css/style.css","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","js/app.js","js/backup.js","js/controls.js","js/defaults.js","js/dom.js","js/drawings.js","js/export.js","js/figure.js","js/food.js","js/form.js","js/howto.js","js/rest.js","js/rules.js","js/screens/exercise.js","js/screens/finished.js","js/screens/food.js","js/screens/history.js","js/screens/how.js","js/screens/plan.js","js/screens/progress.js","js/screens/setup.js","js/screens/today.js","js/screens/welcome.js","js/stepper.js","js/store.js","js/update.js","js/words.js","manifest.webmanifest"];

const CACHE = `lifting-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(FILES.map(async (file) => {
        // The version in the address gets past older copies kept along the way.
        const response = await fetch(`${file}?v=${VERSION}`, { cache: 'reload' });
        if (!response.ok) throw new Error(`${file}: ${response.status}`);
        await cache.put(file, response);
      })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('lifting-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) =>
      (await cache.match(event.request, { ignoreSearch: true })) ??
      (event.request.mode === 'navigate' ? (await cache.match('./')) ?? fetch(event.request) : fetch(event.request))),
  );
});
