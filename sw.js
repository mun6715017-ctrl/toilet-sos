const manifest = /* ASSET_MANIFEST */ {};
const prefix = 'toilet-sos-shell-';
const cacheName = prefix + Object.values(manifest).map(hash => hash.slice(0, 16)).join('-');

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const assets = await Promise.all(Object.entries(manifest).map(async ([path, expected]) => {
      const response = await fetch(path, {cache:'reload'});
      if (!response.ok) throw Error(path);
      const bytes = await response.clone().arrayBuffer();
      const bytesOfDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const digest = Array.from(bytesOfDigest, byte => byte.toString(16).padStart(2, '0')).join('');
      if (digest !== expected) throw Error('Asset changed during installation');
      return [path, response];
    }));
    const cache = await caches.open(cacheName);
    await Promise.all(assets.map(([path, response]) => cache.put(path, response)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (!Object.hasOwn(manifest, path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(path) || fetch(event.request);
  })());
});

