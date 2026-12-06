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
    cache: "no-store"
  });
}

function courseLoader(request, page, course) {
  const pageJson = JSON.stringify(page);
  const courseJson = JSON.stringify(course);
  const destination = new URL("/index.html", request.url);
  destination.searchParams.set("curso-requerido", course);
  destination.hash = "catalogo";
  const catalogUrl = JSON.stringify(destination.toString());
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Abriendo curso · Aula Conjunta</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f7fb;color:#17243b;font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
main{width:min(100%,520px);padding:32px;border:1px solid #e2e8f0;border-radius:20px;background:#fff;box-shadow:0 18px 55px #14213d12;text-align:center}
h1{font-size:1.35rem;margin:0 0 8px}p{color:#526078;margin:8px 0 20px}.spinner{width:34px;height:34px;margin:0 auto 18px;border:3px solid #dbe5ef;border-top-color:#00aeb8;border-radius:50%;animation:spin .8s linear infinite}
a,button{display:inline-flex;justify-content:center;align-items:center;min-height:44px;padding:10px 16px;border:0;border-radius:10px;background:#00aeb8;color:#fff;text-decoration:none;font:inherit;font-weight:650;cursor:pointer}
a.secondary{margin-left:8px;background:#edf2f7;color:#24324a}@keyframes spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.spinner{animation:none}}
</style></head>
<body><main><div class="spinner" aria-hidden="true"></div><h1 id="title">Verificando tu acceso al curso…</h1><p id="message" role="status" aria-live="polite">Estamos comprobando tu sesión y tu compra antes de cargar el contenido.</p><div id="actions"></div></main>
<script>
(function(){
"use strict";
var page=${pageJson}, course=${courseJson}, catalog=${catalogUrl};
var title=document.getElementById("title"), message=document.getElementById("message"), actions=document.getElementById("actions");
function showError(text, login){
 title.textContent="No pudimos abrir el curso";
 message.textContent=text;
 document.querySelector(".spinner").hidden=true;
 actions.innerHTML="";
 var a=document.createElement("a");a.href=login?"/oauth-login.html":catalog;a.textContent=login?"Conectar Routicket":"Volver al catálogo";actions.appendChild(a);
 var retry=document.createElement("button");retry.type="button";retry.className="secondary";retry.textContent="Reintentar";retry.style.marginLeft="8px";retry.onclick=load;actions.appendChild(retry);
}
async function load(){
 actions.innerHTML="";
 title.textContent="Verificando tu acceso al curso…";
 message.textContent="Estamos comprobando tu sesión y tu compra antes de cargar el contenido.";
 document.querySelector(".spinner").hidden=false;
 var tokens={};
 try{tokens=JSON.parse(sessionStorage.getItem("ac-oauth-tokens")||"{}")}catch(_){}
 if(!tokens.access_token){location.replace(catalog);return}
 try{
  var access=await fetch("/api/aula-conjunta?action=course-access",{method:"GET",credentials:"same-origin",cache:"no-store",headers:{Authorization:"Bearer "+tokens.access_token,Accept:"application/json"}});
  var accessData=await access.json().catch(function(){return{}});
  if(!access.ok||!accessData.ok){
   if(access.status===401){showError("Tu sesión de Routicket venció. Conecta tu cuenta y vuelve a abrir el curso.",true);return}
   throw new Error(accessData.error||"No se pudo validar tu acceso.");
  }
  if(!accessData.active&&!(Array.isArray(accessData.purchasedCourses)&&accessData.purchasedCourses.includes(course))){
   location.replace(catalog);return;
  }
  message.textContent="Acceso confirmado. Cargando el contenido del curso…";
  var content=await fetch("/api/aula-conjunta?action=course-content&page="+encodeURIComponent(page+".html"),{credentials:"same-origin",cache:"no-store",headers:{Accept:"text/html"}});
  var type=(content.headers.get("content-type")||"").toLowerCase();
  if(!content.ok||!type.includes("text/html")) throw new Error("El servidor no pudo entregar el contenido ("+content.status+").");
  var html=await content.text();
  if(html.length<1000||!/<body\\b/i.test(html)||!/<\\/html>/i.test(html)) throw new Error("El contenido recibido está incompleto o tiene un formato incorrecto.");
  document.open();document.write(html);document.close();
 }catch(error){
  showError(error&&error.message?error.message:"Ocurrió un error al cargar el curso. Inténtalo de nuevo.",false);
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
    const response = await servePrivateCourse(request, `${page}.html`);
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (response.ok && contentType.includes("text/html")) return response;
    // Cookie vencida o contenido no entregado: el navegador puede renovar la autorización
    // con el token OAuth que conserva en sessionStorage y reintentar la lectura segura.
  }

  // No redirigir de inmediato: validar primero la sesión y las compras en el endpoint
  // conectado al JSON privado de GitHub. Solo después se solicita el HTML del curso.
  return courseLoader(request, `${page}.html`, course);
}
