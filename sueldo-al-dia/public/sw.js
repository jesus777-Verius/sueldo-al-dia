// Service worker de SueldoAlDía: cachea el shell de la app para que sea instalable
// y funcione con conexión inestable. Las llamadas al API siempre van a la red.
const CACHE_NAME = 'sueldoaldia-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/img/logo.svg', '/pwa-192.png', '/pwa-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Nunca cachear el API ni peticiones que no sean GET
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api')) return;

  // Navegación: red primero, caché como respaldo (SPA)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Assets: caché primero, red como respaldo (y se guarda al vuelo)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res.ok && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      });
    })
  );
});
