/* Pagine · service worker: abre sin internet y guarda los libros descargados. */
const VERSION = '0.12';
const SHELL = `pagine-app-${VERSION}`;
const DATA = 'pagine-datos';
const BOOKS = 'pagine-libros';
const FONTS = 'pagine-fuentes';
const V = `?v=${VERSION}`;
const ASSETS = ['./', 'index.html', `styles.css${V}`, `config.js${V}`, `sync.js${V}`, `reader.js${V}`, `app.js${V}`,
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })));
    // datos para la primera vez sin internet
    const d = await caches.open(DATA);
    await Promise.all(['data/it.json', 'data/disponibles.json', 'data/niveles_it.json'].map(u => d.add(new Request(u, { cache: 'reload' })).catch(() => {})));
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('pagine-app-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    const path = url.pathname.replace(/^\//, '');
    if (req.mode === 'navigate') return e.respondWith(caches.match('index.html', { cacheName: SHELL }).then(r => r || fetch(req)));
    if (/^books\/\d+\.json\.gz$/.test(path)) return e.respondWith(bookFirst(req));
    if (path.startsWith('data/')) return e.respondWith(networkFirst(req, DATA));
    return e.respondWith(caches.match(req, { cacheName: SHELL }).then(r => r || fetch(req)));
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return e.respondWith(staleWhileRevalidate(req, FONTS));
});

// Libro: si está guardado se abre desde el teléfono; si no, se baja y se guarda solo.
async function bookFirst(req) {
  const c = await caches.open(BOOKS);
  const key = new URL(req.url).pathname;
  const hit = await c.match(key);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(key, res.clone());
  return res;
}
async function networkFirst(req, name) {
  const c = await caches.open(name);
  const key = new URL(req.url).pathname;
  try {
    const res = await fetch(req);
    if (res.ok) c.put(key, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(key);
    if (hit) return hit;
    throw err;
  }
}
async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
