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
    return servePrivateCourse(request, `${page}.html`);
  }

  const destination = new URL("/index.html", request.url);
  destination.searchParams.set("curso-requerido", course);
  destination.hash = "catalogo";
  return Response.redirect(destination, 302);
}
