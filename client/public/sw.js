const CACHE_VERSION = 'v1';
const SHELL_CACHE = `metromitra-shell-${CACHE_VERSION}`;
const DATA_CACHE = `metromitra-data-${CACHE_VERSION}`;
const VALID_CACHES = new Set([SHELL_CACHE, DATA_CACHE]);

const SHELL_ASSETS = ['/', '/index.html', '/offline.html', '/manifest.webmanifest', '/favicon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !VALID_CACHES.has(k)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never cache AI, reports, or health pings; allow public stations & static emergency info to update safely
  if (url.pathname === '/api/stations' || url.pathname === '/api/emergency/info') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match(request).then((cached) => cached || new Response('{"error":{"code":"OFFLINE"}}', { status: 503, headers: { 'Content-Type': 'application/json' } }))),
    );
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // SPA navigation requests: Network-first with cached app-shell / offline.html fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(async () => {
          const shell = await caches.match('/index.html');
          if (shell) return shell;
          const fallback = await caches.match('/offline.html');
          return fallback || Response.error();
        }),
    );
    return;
  }

  // Static JS/CSS/images/icons: Cache-first with background refresh
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((res) => {
          if (res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => undefined);

      return cached || fetchPromise.then((res) => res || Response.error());
    }),
  );
});
