/* PWA Service Worker: caché app shell + runtime cache CDN/logo */
const CACHE_NAME = 'ee-task-pwa-v1';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest'
];

const RUNTIME_CDN_PREFIXES = [
  'https://cdn.jsdelivr.net/',
  'https://i.imgur.com/'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;

  if (isSameOrigin) {
    if (req.mode === 'navigate' || APP_SHELL.some(p => url.pathname.endsWith(p.replace('./','/')))) {
      event.respondWith(
        caches.match(req).then(cached => cached || fetch(req).then(resp => {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
          return resp;
        }).catch(() => caches.match('./index.html')))
      );
      return;
    }
  }

  if (RUNTIME_CDN_PREFIXES.some(prefix => url.href.startsWith(prefix))) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      const fetchPromise = fetch(req).then(resp => {
        cache.put(req, resp.clone());
        return resp;
      }).catch(() => cached);
      return cached || fetchPromise;
    })());
    return;
  }

  event.respondWith(
    fetch(req).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE_NAME).then(c => c.put(req, copy));
      return resp;
    }).catch(() => caches.match(req))
  );
});
