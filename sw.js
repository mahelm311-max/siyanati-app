const CACHE_NAME = 'siyanati-pro-v11';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css?v=11',
  './js/i18n.js?v=11',
  './js/security.js?v=11',
  './js/db.js?v=11',
  './js/gemini.js?v=11',
  './js/firebase-config.js?v=11',
  './js/firebase-sync.js?v=11',
  './js/qr.js?v=11',
  './js/pattern.js?v=11',
  './js/signature.js?v=11',
  './js/receipt.js?v=11',
  './js/app.js?v=11',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-First for same-origin app files so latest v11 updates always load immediately online,
// with seamless automatic cache fallback when offline.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') return caches.match('./index.html');
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        })
      )
  );
});
