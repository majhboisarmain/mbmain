"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Unregister any stale service workers so refreshes never serve old cached versions
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          registrations.forEach((registration) => {
            registration.unregister().catch(() => {});
          });
        })
        .catch(() => {});
    }

    // 2. Delete any leftover Cache Storage entries created by older service workers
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
  }, []);

  return null;
}
