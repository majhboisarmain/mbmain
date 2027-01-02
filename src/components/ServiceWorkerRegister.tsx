"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Delete any leftover Cache Storage entries created by older service workers
    if ("caches" in window) {
      caches
        .keys()
        .then((keys) => {
          keys.forEach((key) => {
            if (key.toLowerCase().includes("majhboisar") || key.toLowerCase().includes("next-")) {
              caches.delete(key).catch(() => {});
            }
          });
        })
        .catch(() => {});
    }

    // 2. Register the network-first service worker (v7) so PWABuilder/TWA checks pass
    // without ever serving stale HTML or causing reload loops.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((registration) => {
          registration.update().catch(() => {});
        })
        .catch(() => {});
    }
  }, []);

  return null;
}
