// Majh Boisar - Self-Cleaning Service Worker (v6)
// Silently clears old caches and unregisters itself with ZERO forced reloads.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      } catch {
        // ignore cache errors
      }
      try {
        await self.registration.unregister();
      } catch {
        // ignore unregister errors
      }
    })()
  );
});

self.addEventListener('fetch', () => {
  return;
});
