import { createHmac, timingSafeEqual } from "node:crypto";
import { next } from "@vercel/functions";

const PAID_COURSES = new Set([
  "de-cero-a-vender", "muse-de-0-a-100", "automatizacion-con-muse", "marketing-redes-sociales",
  "campanas-publicitarias", "ventas-whatsapp-marketplace", "routicket-para-negocios",
  "contabilidad-basica", "excel-desde-cero", "integraciones-mercado-pago-libre"
]);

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

async function servePrivateCourse(request, page) {
  const endpoint = new URL("/api/aula-conjunta", request.url);
  endpoint.searchParams.set("action", "course-content");
  endpoint.searchParams.set("page", page);
  return fetch(endpoint, {
    headers: { Cookie: request.headers.get("cookie") || "" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000)
  });
}

function courseLoader(request, page, course) {
  const pageJson = JSON.stringify(page);
  const courseJson = JSON.stringify(course);
  const titles = {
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
  const titleJson = JSON.stringify(titles[course] || "Este curso");
  const destination = new URL("/index.html", request.url);
  destination.searchParams.set("curso-requerido", course);
  destination.hash = "catalogo";
  const catalogUrl = JSON.stringify(destination.toString());
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Acceso al curso · Aula Conjunta</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f7fb;color:#17243b;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}
main{width:min(100%,560px);padding:clamp(24px,5vw,38px);border:1px solid #e2e8f0;border-radius:22px;background:#fff;box-shadow:0 18px 55px #14213d12;text-align:center}
.mark{width:58px;height:58px;margin:0 auto 18px;display:grid;place-items:center;border-radius:18px;background:#e7f8f8;color:#009da6;font-size:27px;font-weight:800}
h1{font-size:clamp(1.35rem,4vw,1.7rem);line-height:1.2;margin:0 0 10px}p{color:#526078;margin:8px 0 20px}
.actions{display:grid;gap:10px;margin-top:22px}
a{display:flex;justify-content:center;align-items:center;min-height:48px;padding:12px 18px;border:0;border-radius:12px;background:#00aeb8;color:#fff;text-decoration:none;font:inherit;font-weight:700;cursor:pointer}
a.secondary{background:#edf2f7;color:#24324a}a.tertiary{background:transparent;color:#087e87;border:1px solid #cce8e9}
small{display:block;color:#738096;margin-top:18px}
.spinner{width:34px;height:34px;margin:0 auto 18px;border:3px solid #dbe5ef;border-top-color:#00aeb8;border-radius:50%;animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.spinner{animation:none}}
</style></head>
<body><main><div class="spinner" aria-hidden="true"></div><div class="mark" id="mark" hidden>AC</div><h1 id="title">Verificando tu acceso al curso…</h1><p id="message" role="status" aria-live="polite">Estamos comprobando tu sesión y los permisos de acceso.</p><div class="actions" id="actions"></div><small id="footnote">Aula Conjunta · Cursos y aprendizaje</small></main>
<script>
(function(){
"use strict";
var page=${pageJson},course=${courseJson},courseTitle=${titleJson},catalog=${catalogUrl};
var title=document.getElementById("title"),message=document.getElementById("message"),actions=document.getElementById("actions");
var spinner=document.querySelector(".spinner"),mark=document.getElementById("mark"),footnote=document.getElementById("footnote");
function addLink(label,href,kind){var a=document.createElement("a");a.textContent=label;a.href=href;if(kind)a.className=kind;actions.appendChild(a);}
function showLocked(needsLogin){
 spinner.hidden=true;mark.hidden=false;mark.textContent="🔒";
 title.textContent="Curso no accesible";
 message.textContent="“"+courseTitle+"” requiere una suscripción activa de Aula Premium/Routicket Pro o una compra individual. Elige cómo quieres obtener acceso.";
 actions.replaceChildren();
 addLink("Suscribirme · ver planes","https://routicket.com/pro");
 addLink("Comprar este curso",catalog,"secondary");
 if(needsLogin)addLink("Iniciar sesión o crear cuenta Routicket","/oauth-login.html","tertiary");
 footnote.textContent=needsLogin?"Necesitas una cuenta Routicket para validar tu suscripción o completar la compra.":"Si ya compraste este curso, inicia sesión con la cuenta Routicket usada para el pago y vuelve a abrirlo.";
}
function fetchTimeout(url,options,ms){
 var controller=new AbortController();
 var timer=setTimeout(function(){controller.abort();},ms||15000);
 var opts=Object.assign({},options||{},{signal:controller.signal});
 return fetch(url,opts).finally(function(){clearTimeout(timer);});
}
function showError(text){
 spinner.hidden=true;mark.hidden=false;mark.textContent="!";
 title.textContent="No pudimos verificar el acceso";
 message.textContent=text;
 actions.replaceChildren();addLink("Reintentar",location.pathname+location.search);addLink("Volver al catálogo",catalog,"secondary");
 footnote.textContent="No se realizó ningún cobro. Tu compra no se modifica.";
}
async function load(){
 actions.replaceChildren();spinner.hidden=false;mark.hidden=true;
 title.textContent="Verificando tu acceso al curso…";
 message.textContent="Estamos comprobando tu sesión y los permisos de acceso.";
 var tokens={};
 try{tokens=JSON.parse(sessionStorage.getItem("ac-oauth-tokens")||"{}")}catch(_){}
 if(!tokens.access_token){showLocked(true);return;}
 try{
  var access=await fetchTimeout("/api/aula-conjunta?action=course-access",{method:"GET",credentials:"same-origin",cache:"no-store",headers:{Authorization:"Bearer "+tokens.access_token,Accept:"application/json"}},15000);
  var accessData=await access.json().catch(function(){return{}});
  if(!access.ok||!accessData.ok){
   if(access.status===401){showLocked(true);footnote.textContent="Tu sesión Routicket venció. Vuelve a conectarte para recuperar tu acceso.";return;}
   throw new Error(accessData.error||"No se pudo validar tu acceso.");
  }
  var owned=Array.isArray(accessData.purchasedCourses)&&accessData.purchasedCourses.includes(course);
  if(!accessData.active&&!owned){showLocked(false);return;}
  message.textContent="Acceso confirmado. Cargando el contenido del curso…";
  var content=await fetchTimeout("/api/aula-conjunta?action=course-content&page="+encodeURIComponent(page),{credentials:"same-origin",cache:"no-store",headers:{Accept:"text/html"}},15000);
  var type=(content.headers.get("content-type")||"").toLowerCase();
  if(!content.ok||!type.includes("text/html"))throw new Error("El servidor no pudo entregar el contenido ("+content.status+").");
  var html=await content.text();
  if(html.length<1000||!/<body\\b/i.test(html)||!/<\\/html>/i.test(html))throw new Error("El contenido recibido está incompleto o tiene un formato incorrecto.");
  var view=new URL("/api/aula-conjunta",location.origin);
  view.searchParams.set("action","course-content");
  view.searchParams.set("page",page);
  view.searchParams.set("view","1");
  location.replace(view.toString());
 }catch(error){
  var msg=error&&error.message?error.message:"Ocurrió un error al cargar el curso. Inténtalo de nuevo.";
  if(error&&error.name==="AbortError")msg="Routicket tardó demasiado en responder. Revisa tu conexión y reinténtalo.";
  else if(msg==="oauth_unavailable"||msg==="server_error"||msg==="course_access_unavailable")msg="No se pudo verificar el acceso con Routicket. Inténtalo de nuevo en unos minutos.";
  showError(msg);
 }
}
load();
})();
</script></body></html>`;
  return new Response(html, { status: 200, headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "private, no-store, max-age=0",
    "X-Robots-Tag": "noindex, noarchive, nofollow",
    "X-Content-Type-Options": "nosniff"
  }});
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
    let response = null;
    try { response = await servePrivateCourse(request, `${page}.html`); } catch (_) { response = null; }
    if (response) {
      const contentType = (response.headers.get("content-type") || "").toLowerCase();
      if (response.ok && contentType.includes("text/html")) return response;
    }
    // Cookie vencida o contenido no entregado: el navegador puede renovar la autorización
    // con el token OAuth que conserva en sessionStorage y reintentar la lectura segura.
  }

  // No redirigir de inmediato: validar primero la sesión y las compras en el endpoint
  // conectado al JSON privado de GitHub. Solo después se solicita el HTML del curso.
  return courseLoader(request, `${page}.html`, course);
}
