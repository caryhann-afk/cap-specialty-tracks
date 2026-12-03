// Offline cache. Bump VERSION whenever you change any file so installed copies pick up the update.
const VERSION = 'specialty-tracks-v11';
const ASSETS = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'vendor/pdf-lib.min.js',
  'img/seal.png', 'img/patch.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'tracks/ae-checklists.pdf', 'tracks/ae.js', 'tracks/cc-checklists.pdf', 'tracks/cc.js', 'tracks/cdi-checklists.pdf', 'tracks/cdi.js', 'tracks/cp-checklists.pdf', 'tracks/cp.js', 'tracks/da-checklists.pdf', 'tracks/da.js', 'tracks/dc-checklists.pdf', 'tracks/dc.js', 'tracks/dov-checklists.pdf', 'tracks/dov.js', 'tracks/dp-checklists.pdf', 'tracks/dp.js', 'tracks/es-checklists.pdf', 'tracks/es.js', 'tracks/et-checklists.pdf', 'tracks/et.js', 'tracks/fm-checklists.pdf', 'tracks/fm.js', 'tracks/hc-checklists.pdf', 'tracks/hc.js', 'tracks/ho-checklists.pdf', 'tracks/ho.js', 'tracks/ig.js', 'tracks/it.js', 'tracks/ja-checklists.pdf', 'tracks/ja.js', 'tracks/lg-checklists.pdf', 'tracks/lg.js', 'tracks/ops-checklists.pdf', 'tracks/ops.js', 'tracks/pa-checklists.pdf', 'tracks/pa.js', 'tracks/rr.js', 'tracks/se.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first (so updates show up when online), cache fallback (works with no signal).
self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // sync calls always go to the network
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
