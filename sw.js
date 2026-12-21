/* Service worker de "GRE y TOEFL · Práctica diaria".
   Guarda una copia de la app para que abra sin internet.
   La página se busca primero en internet (así ves siempre la versión más nueva que subas)
   y, si no hay conexión, usa la copia guardada. Las llamadas a tu script de Google no pasan por aquí. */
const CACHE = 'practica-v3';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isPage(req, url) {
  return req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
}

// Primero internet; si tarda más de 4 segundos o no hay conexión, la copia guardada.
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  // cache: 'no-cache' pide a GitHub la versión actual en lugar de una copia guardada por el navegador (hasta 10 min vieja).
  const fromNet = fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}).then((res) => {
    if (res && res.ok) cache.put('./index.html', res.clone());
    return res;
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
  try {
    const res = await Promise.race([fromNet, timeout.then(() => null)]);
    if (res) return res;
  } catch (e) { /* sin conexión */ }
  const cached = await cache.match('./index.html');
  if (cached) return cached;
  return fromNet; // sin copia guardada: espera a internet
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Google y otros sitios: directo a internet
  event.respondWith(isPage(req, url) ? networkFirst(req) : cacheFirst(req));
});
