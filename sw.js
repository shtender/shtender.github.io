// Keeps a copy of the page itself so it opens without internet.
// The texts and commentaries are downloaded by the page into the "gc-offline-v1" cache; this worker does not touch them.
const SHELL = 'gc-shell-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', 'index.html'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // the page: try the network first (so updates arrive), fall back to the saved copy
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('config.js')) return;
    e.respondWith(
      fetch(req).then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
        return r;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(m => m || caches.match('index.html')))
    );
    return;
  }
  // Hebrew fonts: saved the first time, then served from the copy
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(SHELL).then(c => c.match(req).then(m => m || fetch(req).then(r => { c.put(req, r.clone()); return r; }))));
  }
});
