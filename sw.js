/* Cache versioned: never pin old application code or API responses. */
/* v5 (7 dic 2026): la vista del curso privado se reescribió desde cero y ya
   no existe la página "Verificando tu acceso…". Subir la versión obliga al
   navegador a instalar este SW y a borrar las cachés viejas, para que
   ninguna pestaña siga sirviendo el loader anterior desde caché. */
const CACHE = "aula-conjunta-campus-v5";
const CORE = ["/", "/index.html", "/estudio", "/estudio.html", "/progreso", "/progreso.html", "/app.js", "/campus.js", "/campus.css", "/manifest.webmanifest", "/icon.svg"];
const PRIVATE_COURSES = new Set([
  "de-cero-a-vender", "muse-de-0-a-100", "automatizacion-con-muse", "marketing-redes-sociales",
  "campanas-publicitarias", "ventas-whatsapp-marketplace", "routicket-para-negocios",
  "contabilidad-basica", "excel-desde-cero", "integraciones-mercado-pago-libre"
]);

const OFFLINE_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Sin conexión · Aula Conjunta</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f7fb;color:#17243b;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}
main{width:min(100%,520px);padding:clamp(24px,5vw,38px);border:1px solid #e2e8f0;border-radius:22px;background:#fff;box-shadow:0 18px 55px #14213d12;text-align:center}
.mark{width:58px;height:58px;margin:0 auto 18px;display:grid;place-items:center;border-radius:18px;background:#fff3d6;color:#9a6500;font-size:27px;font-weight:800}
h1{font-size:clamp(1.35rem,4vw,1.7rem);line-height:1.2;margin:0 0 10px}p{color:#526078;margin:8px 0 20px}
button,a{display:flex;justify-content:center;align-items:center;width:100%;min-height:48px;margin-top:10px;padding:12px 18px;border:0;border-radius:12px;background:#00aeb8;color:#fff;text-decoration:none;font:inherit;font-weight:700;cursor:pointer}
a{background:#edf2f7;color:#24324a}small{display:block;color:#738096;margin-top:18px}
</style>
</head>
<body>
<main>
<div class="mark" aria-hidden="true">!</div>
<h1>No pudimos conectar con Aula Conjunta</h1>
<p>Para proteger tu cuenta y tus cursos, necesitamos verificar tu sesión con el servidor. El contenido privado no se guarda para abrirlo sin conexión.</p>
<button type="button" onclick="location.reload()">Reintentar conexión</button>
<a href="/">Volver al inicio</a>
<small>Cuando recuperes la conexión, también puedes volver a intentar esta página.</small>
</main>
<script>window.addEventListener("online", function () { location.reload(); }, { once: true });</script>
</body>
</html>`;

function offlineResponse(request) {
  const accept = request.headers.get("accept") || "";
  if (request.mode === "navigate" || request.destination === "document") {
    return new Response(OFFLINE_HTML, {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "30"
      }
    });
  }
  if (accept.includes("application/json")) {
    return new Response(JSON.stringify({
      ok: false,
      offline: true,
      error: "No hay conexión con Aula Conjunta. Comprueba tu conexión e inténtalo de nuevo."
    }), {
      status: 503,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "30"
      }
    });
  }
  return new Response("Sin conexión. Comprueba tu conexión e inténtalo de nuevo.", {
    status: 503,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "30"
    }
  });
}

function fetchNetworkOnly(request) {
  return fetch(request).catch(() => offlineResponse(request));
}

function cacheResponse(request, response) {
  if (!response || !response.ok) return;
  caches.open(CACHE)
    .then((cache) => cache.put(request, response.clone()))
    .catch(() => {
      /* Un fallo de almacenamiento nunca debe romper la respuesta de red. */
    });
}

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
    event.respondWith(fetchNetworkOnly(request));
    return;
  }

  // Never cache protected course routes: the same URL can return a loader or paid HTML
  // depending on the signed access cookie, which is not part of a Cache Storage key.
  const courseRoute = /^\/([a-z0-9-]+)(?:\.html?)?$/i.exec(url.pathname);
  const courseSlug = courseRoute ? courseRoute[1].replace(/-examen$/i, "") : "";
  if (PRIVATE_COURSES.has(courseSlug)) {
    // Never fall back to cached course HTML: access must be checked by the server.
    event.respondWith(fetchNetworkOnly(request));
    return;
  }

  /* El HTML y el código siempre consultan primero a producción. */
  const isCode = /\.(js|css)$/i.test(url.pathname);
  if (request.mode === "navigate" || isCode) {
    event.respondWith(
      fetch(request).then((response) => {
        cacheResponse(request, response);
        return response;
      }).catch(() => caches.match(request).then((cached) => {
        if (cached) return cached;
        return request.mode === "navigate" ? caches.match("/index.html").then((fallback) => fallback || offlineResponse(request)) : offlineResponse(request);
      }))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      cacheResponse(request, response);
      return response;
    }).catch(() => offlineResponse(request)))
  );
});
