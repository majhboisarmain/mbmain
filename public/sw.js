// Majh Boisar - Network-First Service Worker (v7)
// Always serves fresh UI from the network (never caches HTML, /_next/, or API responses).
// Provides an offline fallback for navigation requests so PWABuilder & TWA checks pass.

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Offline — Majh Boisar</title>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; padding: 24px; text-align: center; }
    .card { max-width: 360px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px 24px; box-shadow: 0 4px 16px rgba(15,23,42,0.06); }
    h1 { font-size: 20px; margin: 0 0 8px; color: #0f766e; }
    p { font-size: 14px; color: #475569; margin: 0 0 20px; line-height: 1.5; }
    button { background: #0f766e; color: #fff; border: 0; border-radius: 10px; padding: 10px 20px; font-weight: 600; font-size: 14px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>You are offline</h1>
    <p>Please check your internet connection and try again to load the latest Majh Boisar updates.</p>
    <button onclick="location.reload()">Retry</button>
  </div>
</body>
</html>`;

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
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  // Always go straight to the network for non-GET requests and API/Next.js internals
  if (event.request.method !== 'GET') return;

  // For page navigations, always fetch fresh HTML from the network.
  // Only fall back to the inline offline page if the network is completely unreachable.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
      )
    );
  }
});
