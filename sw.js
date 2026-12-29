const CACHE_NAME = 'layer-day-pwa-v14';
const APP_SHELL = [
  './', './index.html', './manifest.json', './styles.css?v=14', './icon.png',
  './js/config.js', './js/gcal.js', './js/store.js', './js/decor.js',
  './js/floors_core.js', './js/modals.js', './js/app.js?v=14'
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
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, cp)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
  );
});
