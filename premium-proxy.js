import { createHmac, timingSafeEqual } from "node:crypto";
import { next } from "@vercel/functions";

/*
 * Vista del curso privado — reescrita desde cero (v2, 7 dic 2026).
 *
 * Principio: la navegación a un curso de paga SIEMPRE devuelve un documento
 * final y usable, sin pasos intermedios que se puedan quedar colgados.
 *
 * - Con cookie de acceso válida -> se redirige (302) al contenido directo
 *   de la API: el fetch interno del proxy a la API se atora y deja la
 *   pestaña en blanco; la API directa sí responde, inyecta <base> y
 *   replaceState, así que la barra queda en la URL bonita del curso.
 * - Sin cookie válida -> se sirve la pantalla de compra (paywall) completa:
 *   precio, compra con Wallet, inicio de sesión y verificación de acceso.
 *   La página es usable sin JavaScript; el JS solo mejora (verificación
 *   automática en segundo plano + navegación directa al contenido al confirmar el acceso).
 * - Si el contenido no se puede entregar -> página de error con reintento.
 *
 * Lo que YA NO EXISTE: la página "Verificando tu acceso…" (loader), el
 * segundo fetch al contenido desde el navegador, ni la navegación a
 * /api/aula-conjunta?action=course-content&view=1 con history.replaceState.
 * Cada uno de esos pasos podía dejar la pestaña en blanco y ninguno
 * aportaba nada que el proxy no pueda hacer en la propia navegación.
 */

const PAID_COURSES = new Set([
  "de-cero-a-vender", "muse-de-0-a-100", "automatizacion-con-muse", "marketing-redes-sociales",
  "campanas-publicitarias", "ventas-whatsapp-marketplace", "routicket-para-negocios",
  "contabilidad-basica", "excel-desde-cero", "integraciones-mercado-pago-libre"
]);

const COURSE_TITLES = {
  "de-cero-a-vender": "De cero a vender con tu negocio",
  "muse-de-0-a-100": "Tu asistente de IA de 0 a 100",
  "automatizacion-con-muse": "Automatización con tu asistente de IA",
  "marketing-redes-sociales": "Marketing en redes sociales",
  "campanas-publicitarias": "Campañas publicitarias",
  "ventas-whatsapp-marketplace": "Ventas por WhatsApp y compraventa",
  "routicket-para-negocios": "Negocios locales: menús, reservas y mapa",
  "contabilidad-basica": "Contabilidad básica para empezar un negocio",
  "excel-desde-cero": "Excel desde cero",
  "integraciones-mercado-pago-libre": "Integraciones con Mercado Pago y Mercado Libre"
};

const COURSE_IMAGES = {
  "de-cero-a-vender": "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80",
  "muse-de-0-a-100": "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
  "automatizacion-con-muse": "https://aulaconjunta.vercel.app/img/automatizacion-con-muse.webp",
  "marketing-redes-sociales": "https://aulaconjunta.vercel.app/img/marketing-redes-sociales.webp",
  "campanas-publicitarias": "https://aulaconjunta.vercel.app/img/campanas-publicitarias.webp",
  "ventas-whatsapp-marketplace": "https://aulaconjunta.vercel.app/img/ventas-whatsapp-marketplace.webp",
  "routicket-para-negocios": "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=80",
  "contabilidad-basica": "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80",
  "excel-desde-cero": "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80",
  "integraciones-mercado-pago-libre": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80"
};
const COURSE_PRICE_MXN = 10;
const ACCESS_CHECK_TIMEOUT_MS = 8000;

/* --- Cookies firmadas (misma firma y validación que antes, sin cambios) --- */

function cookieValue(header, name) {
  const prefix = name + "=";
  const part = String(header || "").split(";").map(item => item.trim()).find(item => item.startsWith(prefix));
  return part ? part.slice(prefix.length) : "";
}

function signingKey(purpose) {
  const masterKey = Buffer.from(process.env.GITHUB_DATA_ENCRYPTION_KEY || "", "base64");
  if (masterKey.length !== 32) return null;
  return createHmac("sha256", masterKey).update(purpose).digest();
}

function validCookie(value, kind, purpose) {
  const key = signingKey(purpose);
  if (!key) return null;
  const dot = String(value || "").lastIndexOf(".");
  if (dot < 1) return null;
  const payload = value.slice(0, dot);
  const supplied = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(createHmac("sha256", key).update(payload).digest("base64url"));
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed.v !== 1 || parsed.kind !== kind || !Number.isInteger(parsed.sub) || parsed.sub < 1 || Number(parsed.exp) <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch (_) { return null; }
}

function htmlResponse(html, status) {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex, noarchive, nofollow",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

const PAGE_STYLE = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f7fb;color:#17243b;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}
main{width:min(100%,560px);padding:clamp(24px,5vw,38px);border:1px solid #e2e8f0;border-radius:22px;background:#fff;box-shadow:0 18px 55px #14213d12;text-align:center}
.mark{width:58px;height:58px;margin:0 auto 18px;display:grid;place-items:center;border-radius:18px;background:#e7f8f8;color:#009da6;font-size:27px;font-weight:800}
h1{font-size:clamp(1.35rem,4vw,1.7rem);line-height:1.2;margin:0 0 10px}
p{color:#526078;margin:8px 0 14px}.price{color:#17243b;font-weight:700}
.actions{display:grid;gap:10px;margin-top:22px}
.actions button,.actions a{display:flex;justify-content:center;align-items:center;min-height:48px;padding:12px 18px;border:0;border-radius:12px;background:#00aeb8;color:#fff;text-decoration:none;font:inherit;font-weight:700;cursor:pointer}
.actions button.secondary,.actions a.secondary{background:#edf2f7;color:#24324a}
.actions a.tertiary,.actions button.tertiary{background:transparent;color:#087e87;border:1px solid #cce8e9}
.actions button:disabled{opacity:.6;cursor:wait}
small{display:block;color:#738096;margin-top:18px}
.note{margin-top:16px;padding:12px 14px;border-radius:12px;background:#f4f7fb;color:#526078;font-size:14px;text-align:left}
#error{margin-top:14px;padding:12px 14px;border-radius:12px;background:#fdecea;color:#7a271a;font-size:14px}
[hidden]{display:none!important}`;

/*
 * Pantalla de compra (paywall). Es la ÚNICA página que ve quien no tiene
 * cookie de acceso. No hay spinner ni "verificando": todo el contenido
 * está en el HTML desde el primer byte.
 *
 * - El botón "Comprar con Wallet" lo inyecta app.js (que ya sabe comprar)
 *   al encontrar el marcador #actividades[data-curso]; si app.js no carga,
 *   sigue el enlace al catálogo, donde la compra también funciona.
 * - El script en línea solo hace dos cosas, y ninguna puede dejar la
 *   página en blanco: verificar el acceso en segundo plano (si hay token)
 *   y guardar la ruta de regreso antes de ir al login.
 */
function coursePaywall(request, page, course) {
  const title = COURSE_TITLES[course] || "Este curso";
  const image = COURSE_IMAGES[course] || "";
  const pageUrl = new URL("/" + course, request.url).toString();
  const imageMeta = image.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const titleMeta = title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const pageMeta = pageUrl.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const titleJson = JSON.stringify(title);
  const slugJson = JSON.stringify(course);
  const destination = new URL("/index.html", request.url);
  destination.searchParams.set("curso-requerido", course);
  destination.hash = "catalogo";
  const catalogUrl = JSON.stringify(destination.toString());
  const catalogPlain = `/index.html?curso-requerido=${encodeURIComponent(course)}#catalogo`;
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${title} · Aula Conjunta</title>
<meta name="description" content="${titleMeta} · Curso de Aula Conjunta con acceso permanente.">
<meta property="og:title" content="${titleMeta} · Aula Conjunta">
<meta property="og:description" content="${titleMeta} · Curso de Aula Conjunta. Consulta el acceso y compra desde tu Wallet Routicket.">
<meta property="og:type" content="website"><meta property="og:site_name" content="Aula Conjunta">
<meta property="og:url" content="${pageMeta}">
${imageMeta ? `<meta property="og:image" content="${imageMeta}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${imageMeta}">` : ""}
<style>${PAGE_STYLE}.course-cover{display:block;width:100%;height:auto;max-height:260px;object-fit:cover;border-radius:14px;margin:0 auto 18px}</style></head>
<body><main><div class="mark" aria-hidden="true">🔒</div>${image ? `<img class="course-cover" src="${imageMeta}" alt="${titleMeta}" width="1200" height="630" fetchpriority="high">` : ""}<h1>${title}</h1><p class="price">Curso de pago · $${COURSE_PRICE_MXN} MXN · acceso permanente</p><p>Este curso se compra una sola vez con tu Wallet Routicket. También está incluido con una suscripción activa de Aula Premium o Routicket Pro.</p><p id="ac-paywall-status" role="status" aria-live="polite">Si ya compraste este curso, inicia sesión con la cuenta Routicket usada para el pago y se abrirá solo.</p><p id="ac-paywall-error" hidden></p><div class="actions" id="actions"><button type="button" id="ac-paywall-verify">Ya lo compré · Verificar mi acceso</button><button type="button" id="ac-paywall-login" class="secondary">Iniciar sesión con Routicket</button><a href="${catalogPlain}">Ver este curso en el catálogo</a><a href="/index.html#catalogo" class="tertiary">Volver al catálogo</a></div><div id="actividades" data-curso="${course}"><p class="note">Compra individual · $${COURSE_PRICE_MXN} MXN · acceso permanente. El pago se confirma con tu Wallet Routicket y no se vuelve a cobrar al abrir el curso.</p></div><small>Aula Conjunta · Cursos y aprendizaje — No se realizará ningún cobro al verificar el acceso.</small></main>
<script src="/app.js" defer></script>
<script>
(function(){
"use strict";
var slug=${slugJson},courseTitle=${titleJson},catalog=${catalogUrl},contentPage=${JSON.stringify(page)};
var status=document.getElementById("ac-paywall-status"),errorBox=document.getElementById("ac-paywall-error");
var verifyBtn=document.getElementById("ac-paywall-verify"),loginBtn=document.getElementById("ac-paywall-login");
function setStatus(text){if(status)status.textContent=text;}
function setError(text){if(!errorBox)return;if(text){errorBox.textContent=text;errorBox.hidden=false;}else{errorBox.hidden=true;}}
function readTokens(){try{return JSON.parse(sessionStorage.getItem("ac-oauth-tokens")||"{}");}catch(_){return{};}}
function checkAccess(){
 var tokens=readTokens();
 if(!tokens.access_token){setStatus("Inicia sesión con Routicket para verificar tu acceso.");return Promise.resolve(false);}
 setStatus("Comprobando tu acceso…");setError("");
 var controller=null,timer=null;
 try{controller=new AbortController();timer=setTimeout(function(){try{controller.abort();}catch(_){}},${ACCESS_CHECK_TIMEOUT_MS});}catch(_){}
 var opts={method:"GET",credentials:"same-origin",cache:"no-store",headers:{Authorization:"Bearer "+tokens.access_token,Accept:"application/json"}};
 if(controller)opts.signal=controller.signal;
 return fetch("/api/aula-conjunta?action=course-access",opts).then(function(res){
  if(timer)clearTimeout(timer);
  return res.json().catch(function(){return{};}).then(function(data){return{res:res,data:data};});
 }).then(function(out){
  var res=out.res,data=out.data||{};
  if(res.status===401){setStatus("Tu sesión Routicket venció. Inicia sesión de nuevo para recuperar tu acceso.");return false;}
  if(!res.ok||!data.ok){setError("No pudimos verificar tu acceso ahora mismo. Si ya compraste el curso, pulsa «Verificar mi acceso» para reintentarlo.");setStatus("La verificación falló, pero puedes comprar el curso o iniciar sesión.");return false;}
  var owned=Array.isArray(data.purchasedCourses)&&data.purchasedCourses.indexOf(slug)!==-1;
  if(data.active||owned){setStatus("Acceso confirmado. Abriendo el curso…");location.replace("/api/aula-conjunta?action=course-content&page="+encodeURIComponent(contentPage));return true;}
  setStatus("Aún no tienes acceso a este curso. Puedes comprarlo aquí por $${COURSE_PRICE_MXN} MXN.");
  return false;
 }).catch(function(err){
  if(timer)clearTimeout(timer);
  var msg=(err&&err.name==="AbortError")?"Routicket tardó demasiado en responder.":"No pudimos verificar tu acceso ahora mismo.";
  setError(msg+" Si ya compraste el curso, pulsa «Verificar mi acceso» para reintentarlo.");
  setStatus("La verificación falló, pero puedes comprar el curso o iniciar sesión.");
  return false;
 });
}
if(verifyBtn)verifyBtn.addEventListener("click",function(){
 verifyBtn.disabled=true;
 checkAccess().then(function(){verifyBtn.disabled=false;}).catch(function(){verifyBtn.disabled=false;});
});
if(loginBtn)loginBtn.addEventListener("click",function(){
 try{if(window.startRouticketLogin){window.startRouticketLogin();return;}}catch(_){}
 try{sessionStorage.setItem("ac-oauth-return-path",location.pathname+location.search+location.hash);}catch(_){}
 location.assign("/oauth-login.html");
});
/* Si un service worker viejo sigue controlando esta pestaña, pedirle al
   navegador que busque la versión nueva ahora (v5 borra las cachés viejas
   y ya no sirve el loader anterior). No cambia nada si no hay SW. */
try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration){navigator.serviceWorker.getRegistration().then(function(reg){if(reg&&reg.update){reg.update();}}).catch(function(){});}}catch(_){}
try{if(readTokens().access_token){checkAccess();}}catch(_){}
})();
</script></body></html>`;
  return htmlResponse(html, 200);
}


function notFound() {
  return new Response("No encontrado", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, noarchive" }
  });
}

export default async function courseAccessProxy(request) {
  const url = new URL(request.url);
  let pathname = url.pathname;
  try { pathname = decodeURIComponent(pathname); } catch (_) {}

  const source = /^\/fuentes\/cursos\/([a-z0-9-]+)\.md$/i.exec(pathname);
  if (source && PAID_COURSES.has(source[1].toLowerCase())) return notFound();

  const file = /^\/([a-z0-9-]+)(\.html?)?$/i.exec(pathname);
  if (!file) return next();
  const page = file[1].toLowerCase();
  const isExam = page.endsWith("-examen");
  const course = isExam ? page.slice(0, -7) : page;
  if (!PAID_COURSES.has(course)) return next();

  const cookies = request.headers.get("cookie") || "";
  const premium = validCookie(cookieValue(cookies, "ac_premium"), "premium", "aulaconjunta-premium-access-v1");
  const ownedCourses = validCookie(cookieValue(cookies, "ac_course_access"), "courses", "aulaconjunta-course-access-v1");
  if (premium || (Array.isArray(ownedCourses?.courses) && ownedCourses.courses.includes(course))) {
    // Acceso válido: redirigir al contenido directo de la API.
    // El fetch interno del proxy (función a función por URL pública) se
    // atora y deja la pestaña en blanco; la API directa sí responde.
    // La API inyecta <base> y replaceState, así que la barra queda en
    // la URL bonita del curso. Nunca el paywall: ya pagó.
    const api = new URL("/api/aula-conjunta", request.url);
    api.searchParams.set("action", "course-content");
    api.searchParams.set("page", `${page}.html`);
    return Response.redirect(api, 302);
  }

  // Sin cookie válida: pantalla de compra completa, sin pasos intermedios.
  return coursePaywall(request, `${page}.html`, course);
}
