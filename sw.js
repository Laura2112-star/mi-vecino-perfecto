/* Guarda la app en el móvil para que funcione sin conexión. Sube VERSION al publicar cambios. */
const VERSION = 'mvp-1.3.0';
const FILES = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest', './vendor/jspdf.umd.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  /* El formulario de clientes (pedido/) no es parte de la app: siempre de la red */
  if (url.pathname.startsWith(new URL('./pedido/', self.registration.scope).pathname)) return;
  if (req.mode === 'navigate') {
    /* Páginas: la copia guardada al instante; si hay red, se actualiza para la próxima vez */
    e.respondWith(caches.match('./index.html').then((hit) => {
      const net = fetch(req).then((r) => { if (r.ok) caches.open(VERSION).then((c) => c.put('./index.html', r.clone())); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); }
    return r;
  })));
});
