/* Kill-switch (7 dic 2026): el service worker se ELIMINA, no se actualiza.
   Este archivo reemplaza al SW v5. Al instalarse toma el control, borra
   TODAS las cachés y se desregistra a sí mismo. No tiene fetch handler:
   nada vuelve a pasar por un service worker en este origen. Las rutas de
   curso las sirve directamente el servidor (paywall v2), sin intermediarios. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
      .then(() => self.registration.unregister())
      .catch(() => {})
  );
});
