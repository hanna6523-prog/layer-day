const CACHE_NAME = 'layer-day-pwa-v33';
const IMG_CACHE = 'layer-day-imgs-v1';
const APP_SHELL = [
  './', './index.html', './manifest.json', './styles.css?v=33', './icon.png',
  './js/config.js?v=33', './js/gcal.js?v=33', './js/store.js?v=33',
  './js/decor.js?v=33', './js/floors_core.js?v=33', './js/modals.js?v=33', './js/app.js?v=33'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(APP_SHELL)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) =>
      Promise.all(ks.filter((k) => k !== CACHE_NAME && k !== IMG_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // 이미지는 캐시 우선(Cache-First)으로 빠르게 띄우고 HTML로 대체하지 않음
  const isImage = req.destination === 'image' || /\.(png|jpe?g|webp|svg|ico)$/i.test(url.pathname);
  if (isImage) {
    e.respondWith(
      caches.open(IMG_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
    return;
  }

  // HTML/JS/CSS는 최신 버전 우선(Network-First)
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
