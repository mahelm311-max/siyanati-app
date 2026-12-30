const CACHE_NAME = 'siyanati-pro-v9.1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css?v=9.1',
  './js/security.js?v=9.1',
  './js/db.js?v=9.1',
  './js/firebase-config.js?v=9.1',
  './js/firebase-sync.js?v=9.1',
  './js/qr.js?v=9.1',
  './js/pattern.js?v=9.1',
  './js/signature.js?v=9.1',
  './js/receipt.js?v=9.1',
  './js/app.js?v=9.1',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-First for same-origin app files (always fresh when online, 100% offline-capable when disconnected)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true })
          .then((cached) => cached || caches.match('./index.html'))
      )
  );
});
