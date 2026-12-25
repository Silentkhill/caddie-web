/* cAddIe service worker: keeps the app usable on the course without signal.
   Course data lives in localStorage, so only the app shell and fonts are cached here. */
const V = 'caddie-v20';
const SHELL = ['./', 'index.html', 'app.js', 'engine.js', 'analysis.js', 'drills.js', 'simimport.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
/* cache: 'reload' skips the browser's own cache, which GitHub Pages lets keep files for 10 minutes,
   so a new version never stores the old files */
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return; /* map, weather and search calls always go to the network */
  /* the saved copy first, so the app opens at once even with weak signal. New versions arrive as a new
     service worker (sw.js is checked on every open), which fills a fresh cache and tells the page to reload. */
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request);
    if (hit) return hit;
    return fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
  }));
});
