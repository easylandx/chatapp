/* ChatApp service worker: abre al instante y sin conexión (portada e iconos). */
const VERSION = 'chatapp-v13';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'favicon.svg', 'favicon.ico', 'favicon-16.png', 'favicon-32.png',
  'icon-192.png', 'icon-512.png', 'maskable-192.png', 'maskable-512.png', 'apple-touch-icon.png', 'og-image.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Solo gestionamos nuestro propio origen y la librería PeerJS fijada; el resto (analítica, IA, señalización) va directo a la red.
  const isPeer = url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/peerjs@');
  if (url.origin !== location.origin && !isPeer) return;

  if (req.mode === 'navigate') {              // red primero, portada en caché si no hay conexión
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {   // caché primero + actualización en segundo plano
    const net = fetch(req).then(r => { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
