/* Cache versioned: never pin old application code or API responses. */
const CACHE = "aula-conjunta-campus-v3";
const CORE = ["/", "/index.html", "/estudio", "/estudio.html", "/progreso", "/progreso.html", "/app.js", "/campus.js", "/campus.css", "/manifest.webmanifest", "/icon.svg"];
const PRIVATE_COURSES = new Set([
  "de-cero-a-vender", "muse-de-0-a-100", "automatizacion-con-muse", "marketing-redes-sociales",
  "campanas-publicitarias", "ventas-whatsapp-marketplace", "routicket-para-negocios",
  "contabilidad-basica", "excel-desde-cero", "integraciones-mercado-pago-libre"
]);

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

  // Never cache protected course routes: the same URL can return a loader or paid HTML
  // depending on the signed access cookie, which is not part of a Cache Storage key.
  const courseRoute = /^\/([a-z0-9-]+)(?:\.html?)?$/i.exec(url.pathname);
  const courseSlug = courseRoute ? courseRoute[1].replace(/-examen$/i, "") : "";
  if (PRIVATE_COURSES.has(courseSlug)) {
    event.respondWith(fetch(request));
    return;
  }

  /* El HTML y el código siempre consultan primero a producción. */
  const isCode = /\.(js|css)$/i.test(url.pathname);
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
