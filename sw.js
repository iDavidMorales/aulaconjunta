/* Cache versioned: never pin old application code or API responses. */
const CACHE = "aula-conjunta-campus-v2";
const CORE = ["/", "/index.html", "/estudio", "/estudio.html", "/progreso", "/progreso.html", "/app.js", "/campus.js", "/campus.css", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* Datos personales, progreso, Wallet y chat nunca se guardan en caché. */
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/oauth/")) {
    event.respondWith(fetch(request));
    return;
  }

  /* El HTML y el código siempre consultan primero a producción. */
  const isCode = /\\.(js|css)$/i.test(url.pathname);
  if (request.mode === "navigate" || isCode) {
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request).then((cached) => cached || (request.mode === "navigate" ? caches.match("/index.html") : Promise.reject(new Error("Recurso no disponible sin conexión")))))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response && response.ok) caches.open(CACHE).then((cache) => cache.put(request, response.clone()));
      return response;
    }))
  );
});
