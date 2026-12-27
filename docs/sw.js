// Newest version when there is a signal, the last one seen when there is not. Scores are never cached.
const BOX = 'grand-tour-my59lyvi', FILES = ["./","game.js?my59lyvi","style.css?my59lyvi","fonts/bungee.woff2","fonts/dmsans.woff2","img/back-baggage.webp","img/back-compass.webp","img/back-night.webp","img/back-royal.webp","img/back-sunburst.webp","img/back-waves.webp"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(BOX).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== BOX).map((k) => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(BOX).then(async (c) => { try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (err) { const hit = await c.match(e.request) || await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')); if (hit) return hit; throw err; } }));
});
