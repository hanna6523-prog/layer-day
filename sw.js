const CACHE_NAME = 'layer-day-pwa-v22';
const APP_SHELL = [
  './', './index.html', './manifest.json', './styles.css?v=22', './icon.png',
  './js/config.js?v=22', './js/gcal.js?v=22', './js/store.js?v=22',
  './js/decor.js?v=22', './js/floors_core.js?v=22', './js/modals.js?v=22', './js/app.js?v=22'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(APP_SHELL)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then((res) => {
      if (res && res.ok) {
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, cp)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
  );
});
// === END OF sw.js ===
