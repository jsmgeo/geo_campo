// GEO Campo · service worker: guarda la app en el teléfono para abrirla sin internet.
// Al publicar una versión nueva, cambia el número de CACHE para que los teléfonos la descarguen.
const CACHE = 'geo-campo-v10-5c-2';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  if(req.mode === 'navigate') {
    // con internet: trae la versión más nueva (máx. 3 s); sin internet: la guardada
    e.respondWith((async () => {
      const cached = await caches.match('./index.html');
      try {
        const net = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('lento')), 3000))]);
        if(net && net.ok) { const c = await caches.open(CACHE); c.put('./index.html', net.clone()); }
        return net;
      } catch(err) { return cached || Response.error(); }
    })());
    return;
  }
  // resto (íconos, fuentes): primero lo guardado, si no, la red y se guarda
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if(res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => hit)));
});
