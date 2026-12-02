/* Service worker: app shell works offline; exercise images and fonts are cached as you view them */
const V = 'ironmat-v1', IMGC = 'ironmat-media';
const SHELL = ['./', 'index.html', 'style.css', 'data.js', 'core.js', 'plan.js', 'views.js', 'session.js', 'boot.js', 'exercises.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== IMGC).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'generativelanguage.googleapis.com') return;
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => {
      const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => m);
      return m || net;
    }));
    return;
  }
  e.respondWith(caches.open(IMGC).then(async c => {
    const m = await c.match(r); if (m) return m;
    try { const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }
    catch (err) { return m || Response.error(); }
  }));
});
