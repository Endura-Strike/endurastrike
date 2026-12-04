/* Endura Strike sin internet.
   - La página: primero la red (si hay señal, siempre la versión nueva); sin señal o si tarda más de 4 s, la guardada.
   - Íconos, three.js y los modelos de la Cámara AI: se guardan la primera vez que se usan y después salen del teléfono.
   Al publicar una versión nueva, cambia VERSION para que se borre lo viejo. */
const VERSION = 'es-2026-12-04';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/|unpkg\.com\/@mediapipe\/)/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('es-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function guardar(req, res) {
  if (res && (res.ok || res.type === 'opaque')) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put(req, copia)); }
  return res;
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    const red = fetch(req).then((res) => { if (res.ok) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copia)); } return res; });
    const espera = new Promise((ok) => setTimeout(ok, 4000)).then(() => caches.match('./index.html'));
    e.respondWith(Promise.race([red, espera]).then((r) => r || red).catch(() => caches.match('./index.html')));
    return;
  }
  const url = new URL(req.url);
  if (url.origin === self.location.origin || CDN.test(req.url)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => guardar(req, res))));
  }
});
