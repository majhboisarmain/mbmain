// Majh Boisar - Self-Cleaning Service Worker (v5)
// Clears all old stale caches and unregisters itself so users ALWAYS get the latest live site on refresh.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // 1. Delete every old cache (v1, v2, v3, v4, etc.)
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));

      // 2. Claim open clients and unregister this service worker
      await self.clients.claim();
      await self.registration.unregister();

      // 3. Reload open tabs once so they load fresh HTML & JS straight from the server
      const windowClients = await self.clients.matchAll({ type: 'window' });
      for (const client of windowClients) {
        try {
          if ('navigate' in client) {
            await client.navigate(client.url);
          }
        } catch {
          // ignore cross-origin or busy tab errors
        }
      }
    })()
  );
});

// Always pass through straight to the network (never serve cached pages)
self.addEventListener('fetch', () => {
  return;
});
