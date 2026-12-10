import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { gunzipSync } from "node:zlib";

const SITE_ORIGIN = "https://aulaconjunta.vercel.app";
const REMINDER_AFTER_MS = 24 * 60 * 60 * 1000;
const COURSE_KEYS = new Set([
  "muse-de-0-a-100", "marketing-redes-sociales", "campanas-publicitarias", "videos-y-reels",
  "el-viaje-crear-una-serie", "el-viaje-caso-real", "dropshipping-desde-cero", "automatizacion-con-muse",
  "musica-urbana-tu-campana", "ventas-whatsapp-marketplace", "boletin-y-noticias-diarias", "routicket-para-negocios",
  "de-cero-a-vender", "ingles-desde-cero", "tarjetas-credito-debito", "integraciones-mercado-pago-libre",
  "integraciones-redes-plataformas", "taller-digital", "punto-de-venta", "libros-kindle", "ia-creativa",
  "curso-de-routicket", "redes-sociales-2-0", "ableton-desde-cero", "produccion-fl-studio", "corte-de-cabello", "canva-desde-cero",
  "capcut-desde-cero", "como-vivir-de-internet", "contabilidad-basica", "css-desde-cero", "diseno-grafico-basico",
  "excel-desde-cero", "google-sheets-desde-cero", "html-desde-cero", "javascript-desde-cero", "marketing-basico",
  "videos-con-ia", "videos-con-mascota-muse", "wix-desde-cero", "word-y-office", "wordpress-desde-cero",
  "plugin-routicket-wordpress", "plugins-wordpress", "xampp-desde-cero", "crear-mascota-con-muse", "negocio-automatizado-ia"
]);
const PILOT_COURSES = Object.freeze({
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
});
const chatSendTimes = new Map();
const chatAccessCache = new Map();
const proStatusCache = new Map();

const json = (res, status, value) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(value));
};

const newStore = () => ({ schemaVersion: 1, students: {}, chat: {}, loginAttempts: {}, courseVisits: {}, comments: {}, notifications: {} });
const normalizeEmail = value => String(value || "").trim().toLowerCase();
const safeEqual = (left, right) => {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
};
const getClientIp = req => String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
const escapeHtml = value => String(value || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

const DATA_PATH = "data/registro.json";
const CAPACITY_PATH = "configuracion/capacidad.json";
const GITHUB_API = "https://api.github.com";

function githubConfig() {
  return { token: requireEnv("GITHUB_DATA_TOKEN"), repo: requireEnv("GITHUB_DATA_REPO"), branch: process.env.GITHUB_DATA_BRANCH || "main" };
}

async function githubRequest(path, options = {}) {
  const config = githubConfig();
  const url = `${GITHUB_API}/repos/${config.repo}/contents/${path}${options.method === "PUT" ? "" : `?ref=${encodeURIComponent(config.branch)}`}`;
  const response = await fetch(url, {
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${config.token}`, Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.method === "PUT" ? { "Content-Type": "application/json" } : {})
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}), cache: "no-store",
    signal: AbortSignal.timeout(15000)
  });
  if (response.status === 404 && options.method !== "PUT") return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403 ? "github_data_access_denied" : "github_data_request_failed");
    error.status = response.status === 409 || response.status === 422 ? 409 : 503;
    throw error;
  }
  return payload;
}

async function readGithubText(path) {
  const file = await githubRequest(path);
  if (!file) return null;
  if (file.encoding !== "base64" || typeof file.content !== "string") throw Object.assign(new Error("github_data_file_unavailable"), { status: 503 });
  return { text: Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8"), sha: file.sha };
}

async function readGithubJson(path) {
  const result = await readGithubText(path);
  return result ? { data: JSON.parse(result.text), sha: result.sha } : null;
}

function dataEncryptionKey() {
  const key = Buffer.from(requireEnv("GITHUB_DATA_ENCRYPTION_KEY"), "base64");
  if (key.length !== 32) throw Object.assign(new Error("invalid_data_encryption_key"), { status: 503 });
  return key;
}

function encryptStore(data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", dataEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return ["ACG1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(".");
}

function decryptStore(value) {
  if (!value.startsWith("ACG1.")) return JSON.parse(value);
  const [, iv, tag, encrypted] = value.split(".");
  if (!iv || !tag || !encrypted) throw Object.assign(new Error("invalid_encrypted_student_store"), { status: 503 });
  try {
    const decipher = createDecipheriv("aes-256-gcm", dataEncryptionKey(), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return JSON.parse(Buffer.concat([decipher.update(Buffer.from(encrypted, "base64")), decipher.final()]).toString("utf8"));
  } catch (_) {
    throw Object.assign(new Error("student_store_decryption_failed"), { status: 503 });
  }
}

async function readStore() {
  const result = await readGithubText(DATA_PATH);
  if (!result) return { data: newStore(), sha: null };
  const data = decryptStore(result.text);
  if (!data || data.schemaVersion !== 1 || !data.students || !data.chat) throw Object.assign(new Error("Invalid private student JSON store"), { status: 503 });
  return { data, sha: result.sha };
}

async function updateStore(mutator) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const current = await readStore();
    const next = await mutator(structuredClone(current.data));
    const config = githubConfig();
    const content = Buffer.from(encryptStore(next), "utf8").toString("base64");
    try {
      await githubRequest(DATA_PATH, { method: "PUT", body: {
        message: "Aula Conjunta: actualizar datos privados", content, branch: config.branch,
        ...(current.sha ? { sha: current.sha } : {})
      }});
      return next;
    } catch (error) {
      if (error.status !== 409 || attempt === 7) throw error;
    }
  }
  throw Object.assign(new Error("github_data_write_conflict"), { status: 503 });
}

async function getCapacity() {
  const result = await readGithubJson(CAPACITY_PATH);
  const value = Number(result?.data?.capacity);
  if (!Number.isInteger(value) || value < 1 || value > 10000) throw Object.assign(new Error("invalid_capacity_configuration"), { status: 503 });
  return value;
}

function exactVercelOrigin(hostname) {
  const value = String(hostname || "").trim();
  if (!value) return "";
  try {
    const url = new URL(/^https:\/\//i.test(value) ? value : "https://" + value);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        url.pathname !== "/" || url.search || url.hash) return "";
    const host = url.hostname.toLowerCase();
    // Solo el host concreto entregado por Vercel; nunca se acepta un wildcard.
    if (host === "vercel.app" || !host.endsWith(".vercel.app")) return "";
    return url.origin;
  } catch (_) {
    return "";
  }
}

function assertSameOrigin(req) {
  const allowedOrigins = new Set([SITE_ORIGIN]);
  // Vercel expone el dominio exacto de cada despliegue y el alias de rama.
  // Esto permite operar Preview sin abrir la API a cualquier dominio .vercel.app.
  for (const key of ["VERCEL_URL", "VERCEL_BRANCH_URL"]) {
    const deploymentOrigin = exactVercelOrigin(process.env[key]);
    if (deploymentOrigin) allowedOrigins.add(deploymentOrigin);
  }
  const origin = String(req.headers.origin || "").replace(/\/+$/, "");
  if (!allowedOrigins.has(origin)) throw Object.assign(new Error("invalid_origin"), { status: 403 });
  const fetchSite = String(req.headers["sec-fetch-site"] || "");
  if (fetchSite && fetchSite !== "same-origin") {
    throw Object.assign(new Error("invalid_origin"), { status: 403 });
  }
}

function bearer(req) {
  const match = /^Bearer\s+(.+)$/i.exec(String(req.headers.authorization || ""));
  return match ? match[1].trim() : "";
}

async function routicketProfile(accessToken, requiredScopes = []) {
  if (!accessToken || accessToken.length > 2048) throw Object.assign(new Error("not_authenticated"), { status: 401 });
  let response;
  try {
    response = await fetch("https://routicket.com/oauth/userinfo.php", {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" }, cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
  } catch (_) {
    // Routicket no respondió: la verificación no puede quedarse colgada para
    // siempre; se devuelve 503 y el loader muestra el error con reintento.
    throw Object.assign(new Error("oauth_unavailable"), { status: 503 });
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok || !result.user) throw Object.assign(new Error("oauth_session_expired"), { status: 401 });
  const email = normalizeEmail(result.user.email);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error("email_scope_required"), { status: 403 });
  const scopes = Array.isArray(result.user.scopes) ? result.user.scopes : String(result.user.scopes || "").split(/[\s,]+/);
  if (!scopes.includes("profile") || !scopes.includes("email")) {
    throw Object.assign(new Error("profile_email_scopes_required"), { status: 403 });
  }
  if (requiredScopes.some(scope => !scopes.includes(scope))) {
    throw Object.assign(new Error("wallet_scope_required"), { status: 403 });
  }
  return {
    email,
    name: String(result.user.nombre || result.user.usuario || "Alumno").slice(0, 120),
    photo: String(result.user.foto || "").slice(0, 1000),
    userId: Number(result.user.id) || 0,
    rawEmail: String(result.user.email || "").trim(),
    rawName: String(result.user.nombre || "").trim()
  };
}

async function routicketProStatus(profile) {
  const cached = proStatusCache.get(profile.email);
  if (cached && cached.until > Date.now()) return cached.value;
  if (!profile.userId || !profile.rawEmail || !profile.rawName) throw Object.assign(new Error("pro_status_unavailable"), { status: 503 });
  const legacyToken = createHash("sha256").update(`${profile.userId}|${profile.rawEmail}|${profile.rawName}`).digest("hex");
  // Si pro-subscription no responde (red, timeout, caída), el error es 503
  // pro_status_unavailable, no un 500 genérico: el paywall lo muestra en
  // línea y sigue usable.
  let response;
  try {
    response = await fetch("https://routicket.com/plugins/pwapp/rtk-app/api/pro-subscription.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ action: "status", user_id: profile.userId, token: legacyToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
  } catch (_) {
    throw Object.assign(new Error("pro_status_unavailable"), { status: 503 });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok || data.available === false) throw Object.assign(new Error("pro_status_unavailable"), { status: 503 });
  const value = {
    active: data.active === true,
    // expires viene como segundos Unix: se devuelve como ISO, porque
    // signedAccessCookie hace Date.parse() y un número en ms da NaN
    // (antes esto rompía el acceso Pro con 403 premium_expired).
    expiresAt: Number(data.expires) > 0 ? new Date(Number(data.expires) * 1000).toISOString() : null,
    plan: data.plan && typeof data.plan === "object" ? {
      key: String(data.plan.key || "").slice(0, 50),
      label: String(data.plan.label || "Routicket Pro").slice(0, 80)
    } : null
  };
  proStatusCache.set(profile.email, { value, until: Date.now() + 2 * 60 * 1000 });
  if (proStatusCache.size > 2000) {
    for (const [email, entry] of proStatusCache) if (entry.until <= Date.now()) proStatusCache.delete(email);
  }
  return value;
}

async function walletSummary(req, res) {
  const accessToken = bearer(req);
  await routicketProfile(accessToken, ["wallet"]);
  const response = await fetch("https://routicket.com/oauth/wallet.php", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) {
    const status = response.status === 401 ? 401 : response.status === 403 ? 403 : 503;
    return json(res, status, { ok: false, error: status === 503 ? "wallet_unavailable" : "wallet_access_denied" });
  }
  return json(res, 200, {
    ok: true,
    currency: "MXN",
    balance: Number(data.wallet?.MXN) || 0,
    readOnly: true
  });
}

function activePremium(student) {
  const expiresAt = Date.parse(student?.premium?.expiresAt || "");
  return Number.isFinite(expiresAt) && expiresAt > Date.now()
    ? { expiresAt: new Date(expiresAt).toISOString(), purchaseId: String(student.premium.purchaseId || "") }
    : null;
}

function premiumSigningKey() {
  const masterKey = Buffer.from(requireEnv("GITHUB_DATA_ENCRYPTION_KEY"), "base64");
  if (masterKey.length !== 32) throw Object.assign(new Error("invalid_access_secret"), { status: 503 });
  return createHmac("sha256", masterKey).update("aulaconjunta-premium-access-v1").digest();
}

function signedAccessCookie(name, kind, profile, expiresAt) {
  const exp = Math.floor(Date.parse(expiresAt) / 1000);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) throw Object.assign(new Error("premium_expired"), { status: 403 });
  const payload = Buffer.from(JSON.stringify({ v: 1, kind, sub: profile.userId, email: createHash("sha256").update(profile.email).digest("hex"), exp })).toString("base64url");
  const signature = createHmac("sha256", premiumSigningKey()).update(payload).digest("base64url");
  const maxAge = Math.max(0, exp - Math.floor(Date.now() / 1000));
  return `${name}=${payload}.${signature}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function courseSigningKey() {
  const masterKey = Buffer.from(requireEnv("GITHUB_DATA_ENCRYPTION_KEY"), "base64");
  if (masterKey.length !== 32) throw Object.assign(new Error("invalid_access_secret"), { status: 503 });
  return createHmac("sha256", masterKey).update("aulaconjunta-course-access-v1").digest();
}

function signedCourseCookie(profile, slugs) {
  const exp = Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60;
  const payload = Buffer.from(JSON.stringify({
    v: 1, kind: "courses", sub: profile.userId,
    email: createHash("sha256").update(profile.email).digest("hex"),
    courses: slugs.filter(slug => Object.hasOwn(PILOT_COURSES, slug)), exp
  })).toString("base64url");
  const signature = createHmac("sha256", courseSigningKey()).update(payload).digest("base64url");
  return `ac_course_access=${payload}.${signature}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${365 * 24 * 60 * 60}`;
}

function purchasedCourseSlugs(student) {
  return Object.keys(student?.purchasedCourses || {}).filter(slug =>
    Object.hasOwn(PILOT_COURSES, slug) && Boolean(student.purchasedCourses[slug]?.purchaseId)
  );
}

function purchasedCourseHistory(student) {
  return purchasedCourseSlugs(student).map(slug => {
    const purchase = student.purchasedCourses[slug] || {};
    return {
      courseSlug: slug,
      title: PILOT_COURSES[slug],
      purchaseId: String(purchase.purchaseId || ""),
      purchasedAt: String(purchase.purchasedAt || ""),
      price: Number(purchase.priceMxn) || 10,
      currency: "MXN",
      provider: String(purchase.provider || "routicket-wallet")
    };
  }).sort((a, b) => Date.parse(b.purchasedAt || "") - Date.parse(a.purchasedAt || ""));
}

function issueCourseAccessCookie(res, profile, slugs) {
  const identityExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  res.setHeader("Set-Cookie", [
    signedAccessCookie("ac_user", "user", profile, identityExpiry),
    signedCourseCookie(profile, slugs),
    "ac_premium=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
  ]);
}

function cookieFromRequest(req, name) {
  const cookies = String(req.headers.cookie || "").split(";");
  const prefix = name + "=";
  const item = cookies.map(value => value.trim()).find(value => value.startsWith(prefix));
  return item ? item.slice(prefix.length) : "";
}

function refreshCookieKey() {
  return createHmac("sha256", dataEncryptionKey()).update("aula-conjunta-refresh-cookie-v1").digest();
}

function signedRefreshCookie(profile, refreshToken, maxAgeSeconds = 30 * 24 * 60 * 60) {
  const token = String(refreshToken || "");
  if (!token || token.length > 8192) throw Object.assign(new Error("invalid_refresh_token"), { status: 400 });
  const maxAge = Math.max(3600, Math.min(Number(maxAgeSeconds) || 30 * 24 * 60 * 60, 90 * 24 * 60 * 60));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", refreshCookieKey(), iv);
  cipher.setAAD(Buffer.from("ac_refresh:v1"));
  const payload = Buffer.from(JSON.stringify({
    v: 1, kind: "refresh", sub: Number(profile.userId),
    email: createHash("sha256").update(String(profile.email || "").toLowerCase()).digest("hex"),
    refreshToken: token, exp: Math.floor(Date.now() / 1000) + maxAge
  }), "utf8");
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const value = ["ACR1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
  return "ac_refresh=" + value + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + maxAge;
}

function readRefreshCookie(req) {
  const parts = cookieFromRequest(req, "ac_refresh").split(".");
  if (parts.length !== 4 || parts[0] !== "ACR1") return null;
  try {
    const iv = Buffer.from(parts[1], "base64url");
    const tag = Buffer.from(parts[2], "base64url");
    const encrypted = Buffer.from(parts[3], "base64url");
    if (iv.length !== 12 || tag.length !== 16 || !encrypted.length || encrypted.length > 12288) return null;
    const decipher = createDecipheriv("aes-256-gcm", refreshCookieKey(), iv);
    decipher.setAAD(Buffer.from("ac_refresh:v1"));
    decipher.setAuthTag(tag);
    const payload = JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
    if (payload.v !== 1 || payload.kind !== "refresh" || !Number.isInteger(payload.sub) || payload.sub < 1 ||
        Number(payload.exp) <= Math.floor(Date.now() / 1000) || typeof payload.refreshToken !== "string" ||
        !payload.refreshToken || payload.refreshToken.length > 8192 || !/^[a-f0-9]{64}$/.test(String(payload.email || ""))) return null;
    return payload;
  } catch (_) { return null; }
}

function verifiedCookiePayload(value, kind, key) {
  const split = String(value || "").lastIndexOf(".");
  if (split < 1) return null;
  const payload = value.slice(0, split);
  const supplied = Buffer.from(value.slice(split + 1));
  const expected = Buffer.from(createHmac("sha256", key).update(payload).digest("base64url"));
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed.v !== 1 || parsed.kind !== kind || !Number.isInteger(parsed.sub) || parsed.sub < 1 || Number(parsed.exp) <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch (_) { return null; }
}

function canReadPilotCourse(req, slug) {
  const premium = verifiedCookiePayload(cookieFromRequest(req, "ac_premium"), "premium", premiumSigningKey());
  if (premium) return true;
  const courses = verifiedCookiePayload(cookieFromRequest(req, "ac_course_access"), "courses", courseSigningKey());
  return Boolean(courses && Array.isArray(courses.courses) && courses.courses.includes(slug));
}

function issueIdentityCookie(res, profile) {
  const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  res.setHeader("Set-Cookie", signedAccessCookie("ac_user", "user", profile, expiry));
}

function issuePremiumCookie(res, profile, expiresAt) {
  const identityExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  res.setHeader("Set-Cookie", [
    signedAccessCookie("ac_user", "user", profile, identityExpiry),
    signedAccessCookie("ac_premium", "premium", profile, expiresAt)
  ]);
}

async function premiumMembership(req, res) {
  assertSameOrigin(req);
  const profile = await routicketProfile(bearer(req));
  const identityExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { data } = await readStore();
  const entitlement = activePremium(data.students?.[profile.email]);
  if (entitlement) {
    issuePremiumCookie(res, profile, entitlement.expiresAt);
    return json(res, 200, { ok: true, active: true, provider: "aula-premium", expiresAt: entitlement.expiresAt });
  }
  const pro = await routicketProStatus(profile);
  if (pro.active) {
    const proExpiry = pro.expiresAt || new Date(Date.now() + 5 * 60 * 1000).toISOString();
    issuePremiumCookie(res, profile, proExpiry);
    return json(res, 200, { ok: true, active: true, provider: "routicket-pro", expiresAt: proExpiry });
  }
  res.setHeader("Set-Cookie", [
    signedAccessCookie("ac_user", "user", profile, identityExpiry),
    "ac_premium=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
  ]);
  return json(res, 200, { ok: true, active: false, price: 250, currency: "MXN" });
}

async function loginSession(req, res) {
  assertSameOrigin(req);
  const profile = await routicketProfile(bearer(req));
  const capacity = await getCapacity();
  let full = false;
  let student;
  await updateStore(store => {
    store.students = store.students || {};
    const current = store.students[profile.email];
    if (!current && Object.keys(store.students).length >= capacity) {
      full = true;
      return store;
    }
    const now = new Date().toISOString();
    const joinedAt = current?.joinedAt || now;
    student = current || {
      email: profile.email,
      name: profile.name,
      photo: profile.photo,
      joinedAt,
      progress: {}, progressEvents: {}, points: {}, exams: [],
      reminders: { enabled: false },
      purchasedCourses: {}
    };
    student.name = profile.name || student.name || "Alumno";
    student.photo = profile.photo || student.photo || "";
    if (!Number.isInteger(student.promoBalanceCents) || student.promoBalanceCents < 0) {
      student.promoBalanceCents = 20000;
      student.promoGrantedAt = student.promoGrantedAt || joinedAt;
      student.promoLedger = Array.isArray(student.promoLedger) ? student.promoLedger : [];
      if (!student.promoLedger.some(item => item && item.type === "welcome_credit")) {
        student.promoLedger.push({
          id: "welcome-" + createHash("sha256").update(profile.email).digest("hex").slice(0, 20),
          type: "welcome_credit", amountCents: 20000, createdAt: now,
          description: "Saldo promocional de bienvenida"
        });
      }
    }
    student.promoLedger = Array.isArray(student.promoLedger) ? student.promoLedger : [];
    student.purchasedCourses = student.purchasedCourses || {};
    student.lastSeenAt = now;
    store.students[profile.email] = student;
    return store;
  });
  if (full) return json(res, 409, { ok: false, error: "capacity_reached", capacity });
  chatAccessCache.delete(profile.email);
  const cookies = [signedAccessCookie("ac_user", "user", profile, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())];
  const refreshToken = String(req.body?.refresh_token || "");
  if (refreshToken) cookies.push(signedRefreshCookie(profile, refreshToken, Number(req.body?.refresh_token_expires_in) || 30 * 24 * 60 * 60));
  res.setHeader("Set-Cookie", cookies);
  return json(res, 200, {
    ok: true, expiresIn: 86400, persistent: Boolean(refreshToken),
    student: {
      name: student.name,
      photo: student.photo,
      promoBalanceCents: student.promoBalanceCents,
      joinedAt: student.joinedAt
    }
  });
}

async function sessionRefresh(req, res) {
  assertSameOrigin(req);
  const saved = readRefreshCookie(req);
  if (!saved) return json(res, 401, { ok: false, error: "persistent_session_missing" });
  let response;
  try {
    response = await fetch("https://routicket.com/oauth/token.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf",
        refresh_token: saved.refreshToken
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000)
    });
  } catch (_) {
    return json(res, 503, { ok: false, error: "session_refresh_unavailable" });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    const invalid = ["invalid_grant", "invalid_token", "refresh_token_revoked", "refresh_token_expired"].includes(String(data.error || ""));
    if (invalid) res.setHeader("Set-Cookie", [
      "ac_refresh=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
      "ac_user=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
    ]);
    return json(res, invalid ? 401 : 503, { ok: false, error: invalid ? "persistent_session_expired" : "session_refresh_unavailable" });
  }
  let profile;
  try { profile = await routicketProfile(data.access_token); }
  catch (_) { return json(res, 503, { ok: false, error: "session_profile_unavailable" }); }
  const emailHash = createHash("sha256").update(String(profile.email || "").toLowerCase()).digest("hex");
  if (Number(profile.userId) !== saved.sub || emailHash !== saved.email) {
    res.setHeader("Set-Cookie", [
      "ac_refresh=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
      "ac_user=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
    ]);
    return json(res, 401, { ok: false, error: "persistent_session_account_mismatch" });
  }
  const refreshToken = String(data.refresh_token || saved.refreshToken);
  const maxAge = Number(data.refresh_token_expires_in) || 30 * 24 * 60 * 60;
  res.setHeader("Set-Cookie", [
    signedAccessCookie("ac_user", "user", profile, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()),
    signedRefreshCookie(profile, refreshToken, maxAge)
  ]);
  return json(res, 200, {
    ok: true, access_token: data.access_token, expires_in: Number(data.expires_in) || 3600,
    refresh_token: refreshToken, refresh_token_expires_in: maxAge
  });
}

async function courseAccessStatus(req, res) {
  const profile = await routicketProfile(bearer(req));
  const { data } = await readStore();
  const student = data.students?.[profile.email];
  const purchasedCourses = purchasedCourseSlugs(student);
  const purchaseHistory = purchasedCourseHistory(student);
  const promoBalanceCents = Math.max(0, Number(student?.promoBalanceCents) || 0);
  const entitlement = activePremium(student);
  if (entitlement) {
    issuePremiumCookie(res, profile, entitlement.expiresAt);
    return json(res, 200, { ok: true, active: true, provider: "aula-premium", purchasedCourses, purchaseHistory, promoBalanceCents, expiresAt: entitlement.expiresAt });
  }
  // Compra individual: el acceso a un curso ya pagado NO depende del estado
  // de Routicket Pro. Si el alumno ya lo compró, la cookie se emite aquí
  // mismo sin llamar a pro-subscription: ese endpoint no debe poder esconder
  // un curso pagado cuando está lento o caído.
  if (purchasedCourses.length) {
    issueCourseAccessCookie(res, profile, purchasedCourses);
    return json(res, 200, { ok: true, active: false, provider: null, purchasedCourses, purchaseHistory, promoBalanceCents });
  }
  // Sin compra individual: solo aquí se consulta Pro/Premium. Si ese
  // endpoint falla, el error 503 sube tal cual (el paywall lo muestra
  // en línea y sigue usable); no hay compra que proteger aquí.
  const pro = await routicketProStatus(profile);
  if (pro.active) {
    issuePremiumCookie(res, profile, pro.expiresAt || new Date(Date.now() + 5 * 60 * 1000).toISOString());
    return json(res, 200, { ok: true, active: true, provider: "routicket-pro", purchasedCourses, purchaseHistory, promoBalanceCents, expiresAt: pro.expiresAt });
  }
  issueCourseAccessCookie(res, profile, purchasedCourses);
  return json(res, 200, { ok: true, active: false, provider: null, purchasedCourses, purchaseHistory, promoBalanceCents });
}

async function coursePurchase(req, res) {
  assertSameOrigin(req);
  const accessToken = bearer(req);
  const profile = await routicketProfile(accessToken);
  const slug = String(req.body?.courseSlug || req.body?.course_slug || "").trim().toLowerCase();
  const idempotencyKey = String(req.body?.idempotencyKey || req.body?.idempotency_key || "").trim();
  if (!Object.hasOwn(PILOT_COURSES, slug)) return json(res, 404, { ok: false, error: "course_not_for_sale" });
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(idempotencyKey)) return json(res, 422, { ok: false, error: "invalid_idempotency_key" });

  const { data: current } = await readStore();
  const studentBefore = current.students?.[profile.email];
  const existingSlugs = purchasedCourseSlugs(studentBefore);
  if (existingSlugs.includes(slug)) {
    issueCourseAccessCookie(res, profile, existingSlugs);
    return json(res, 200, {
      ok: true, alreadyPurchased: true, courseSlug: slug, price: 10, currency: "MXN",
      promoBalanceCents: Math.max(0, Number(studentBefore?.promoBalanceCents) || 0)
    });
  }

  const membership = activePremium(studentBefore);
  if (membership) {
    issuePremiumCookie(res, profile, membership.expiresAt);
    return json(res, 200, { ok: true, alreadyAccessible: true, provider: "aula-premium", courseSlug: slug });
  }
  const pro = await routicketProStatus(profile);
  if (pro.active) {
    issuePremiumCookie(res, profile, pro.expiresAt || new Date(Date.now() + 5 * 60 * 1000).toISOString());
    return json(res, 200, { ok: true, alreadyAccessible: true, provider: "routicket-pro", courseSlug: slug });
  }

  const capacity = await getCapacity();
  if (!studentBefore && Object.keys(current.students || {}).length >= capacity) {
    return json(res, 409, { ok: false, error: "capacity_reached", capacity });
  }

  // El crédito de bienvenida pertenece a Aula Conjunta. Se aplica primero
  // a cursos piloto; no es saldo retirable ni modifica la Wallet Routicket.
  let promoResult = null;
  const promoUpdated = await updateStore(store => {
    promoResult = null;
    store.students = store.students || {};
    let student = store.students[profile.email];
    const joinedAt = new Date().toISOString();
    if (!student) {
      student = {
        email: profile.email, name: profile.name, photo: profile.photo, joinedAt,
        progress: {}, progressEvents: {}, points: {}, exams: [], reminders: { enabled: false },
        purchasedCourses: {}, promoBalanceCents: 20000, promoGrantedAt: joinedAt,
        promoLedger: [{
          id: "welcome-" + createHash("sha256").update(profile.email).digest("hex").slice(0, 20),
          type: "welcome_credit", amountCents: 20000, createdAt: joinedAt,
          description: "Saldo promocional de bienvenida"
        }]
      };
    }
    student.purchasedCourses = student.purchasedCourses || {};
    student.promoLedger = Array.isArray(student.promoLedger) ? student.promoLedger : [];
    if (!Number.isInteger(student.promoBalanceCents) || student.promoBalanceCents < 0) {
      student.promoBalanceCents = 20000;
      student.promoGrantedAt = student.promoGrantedAt || joinedAt;
      student.promoLedger.push({
        id: "welcome-" + createHash("sha256").update(profile.email).digest("hex").slice(0, 20),
        type: "welcome_credit", amountCents: 20000, createdAt: joinedAt,
        description: "Saldo promocional de bienvenida"
      });
    }
    if (student.purchasedCourses[slug]?.purchaseId) {
      promoResult = { alreadyPurchased: true, purchaseId: String(student.purchasedCourses[slug].purchaseId) };
    } else if (Number(student.promoBalanceCents) >= 1000) {
      const purchaseId = "promo-" + randomBytes(12).toString("hex");
      student.promoBalanceCents = Math.max(0, Number(student.promoBalanceCents) - 1000);
      student.purchasedCourses[slug] = {
        purchaseId, priceMxn: 10, purchasedAt: joinedAt, provider: "aula-promo-credit"
      };
      student.promoLedger.push({
        id: "spend-" + randomBytes(10).toString("hex"),
        type: "course_purchase", amountCents: -1000, createdAt: joinedAt,
        description: "Compra del curso " + PILOT_COURSES[slug]
      });
      student.promoLedger = student.promoLedger.slice(-200);
      promoResult = { purchased: true, purchaseId, promoBalanceCents: student.promoBalanceCents };
    } else {
      promoResult = { insufficientPromo: true, promoBalanceCents: Math.max(0, Number(student.promoBalanceCents) || 0) };
    }
    student.lastSeenAt = new Date().toISOString();
    store.students[profile.email] = student;
    return store;
  });

  const promoStudent = promoUpdated.students?.[profile.email];
  const promoBalanceCents = Math.max(0, Number(promoStudent?.promoBalanceCents) || 0);
  const purchasedCourses = purchasedCourseSlugs(promoStudent);
  const purchaseHistory = purchasedCourseHistory(promoStudent);
  if (promoResult?.alreadyPurchased || promoResult?.purchased) {
    issueCourseAccessCookie(res, profile, purchasedCourses);
    return json(res, 200, {
      ok: true, alreadyPurchased: Boolean(promoResult.alreadyPurchased),
      courseSlug: slug, purchaseId: promoResult.purchaseId, price: 10, currency: "MXN",
      paymentMethod: promoResult.purchased ? "aula-promo-credit" : "already-owned",
      promoBalanceCents, purchasedCourses, purchaseHistory
    });
  }

  // Solo pedimos permiso Wallet cuando el crédito interno no cubre el curso.
  const walletProfile = await routicketProfile(accessToken, ["wallet"]);
  const response = await fetch("https://routicket.com/plugins/bank2/user/aula_course_purchase.php", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ course_slug: slug, idempotency_key: idempotencyKey }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000)
  });
  const purchase = await response.json().catch(() => ({}));
  if (!response.ok || !purchase.ok) {
    if (response.status === 409 && purchase.error === "insufficient_funds") {
      return json(res, 409, {
        ok: false, error: "insufficient_funds", required: 10,
        balance: Number(purchase.balance_mxn) || 0, promoBalanceCents
      });
    }
    const status = response.status >= 400 && response.status < 500 ? response.status : 503;
    return json(res, status, { ok: false, error: purchase.error || "purchase_unavailable", promoBalanceCents });
  }
  if (purchase.course_slug !== slug || Number(purchase.price_mxn) !== 10 || !purchase.purchase_id) {
    return json(res, 503, { ok: false, error: "invalid_purchase_confirmation" });
  }

  const joinedAt = new Date().toISOString();
  const updated = await updateStore(store => {
    store.students = store.students || {};
    const student = store.students[walletProfile.email] || {
      email: walletProfile.email, name: walletProfile.name, photo: walletProfile.photo, joinedAt,
      progress: {}, progressEvents: {}, points: {}, exams: [], reminders: { enabled: false },
      promoBalanceCents, promoGrantedAt: joinedAt, promoLedger: []
    };
    student.purchasedCourses = student.purchasedCourses || {};
    student.purchasedCourses[slug] = {
      purchaseId: String(purchase.purchase_id), priceMxn: 10,
      purchasedAt: String(purchase.purchased_at || joinedAt), provider: "routicket-wallet"
    };
    student.lastSeenAt = new Date().toISOString();
    store.students[walletProfile.email] = student;
    return store;
  });
  const finalStudent = updated.students?.[walletProfile.email];
  const finalPurchasedCourses = purchasedCourseSlugs(finalStudent);
  const finalPurchaseHistory = purchasedCourseHistory(finalStudent);
  issueCourseAccessCookie(res, walletProfile, finalPurchasedCourses);
  return json(res, 200, {
    ok: true, alreadyPurchased: purchase.already_purchased === true,
    courseSlug: slug, purchaseId: String(purchase.purchase_id),
    price: 10, currency: "MXN", balance: Number(purchase.balance_mxn) || 0,
    paymentMethod: "routicket-wallet",
    promoBalanceCents: Math.max(0, Number(finalStudent?.promoBalanceCents) || 0),
    purchasedCourses: finalPurchasedCourses, purchaseHistory: finalPurchaseHistory
  });
}

async function courseContent(req, res) {
  const page = String(req.query?.page || "").toLowerCase();
  const match = /^([a-z0-9-]+)(-examen)?\.html$/.exec(page);
  const slug = match?.[1] || "";
  const filename = match ? `${slug}${match[2] || ""}.html` : "";
  if (!Object.hasOwn(PILOT_COURSES, slug)) return json(res, 404, { ok: false, error: "course_not_found" });
  if (!canReadPilotCourse(req, slug)) return json(res, 403, { ok: false, error: "course_purchase_required" });
  const content = await readGithubText(`courses/${filename}.gz.b64`);
  if (!content) return json(res, 404, { ok: false, error: "course_content_not_found" });
  let html = gunzipSync(Buffer.from(content.text, "base64"));
  if (html.length > 1024 * 1024) return json(res, 503, { ok: false, error: "course_content_too_large" });
  // El HTML del curso siempre se sirve para verse (el proxy lo entrega en
  // la propia URL del curso; ya no existe la navegación a ?view=1). El
  // <base> deja las rutas relativas apuntando a la raíz del sitio y el
  // replaceState deja la URL del curso en la barra. El parámetro ?view=
  // se sigue aceptando por compatibilidad con cargas viejas en caché, pero
  // ya no cambia nada: la inyección es la misma con o sin él.
  {
    const canonicalPath = `/${slug}${match?.[2] || ""}`;
    let source = html.toString("utf8");
    const bootstrap = `<base href="${canonicalPath}"><script>try{history.replaceState(null,"",${JSON.stringify(canonicalPath)})}catch(_){}</script>`;
    if (!/<base\b/i.test(source)) {
      if (/<head(?:\s[^>]*)?>/i.test(source)) source = source.replace(/<head(?:\s[^>]*)?>/i, head => head + bootstrap);
      else source = source.replace(/<body(?:\s[^>]*)?>/i, head => `<head>${bootstrap}</head>${head}`);
      html = Buffer.from(source, "utf8");
    }
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, noarchive, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(html);
}

function premiumLogout(req, res) {
  assertSameOrigin(req);
  res.setHeader("Set-Cookie", [
    "ac_user=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    "ac_refresh=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    "ac_premium=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    "ac_course_access=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
  ]);
  return json(res, 200, { ok: true });
}

function mergeTrueMaps(oldMap, newMap, maxKeys = 5000) {
  const result = {};
  for (const source of [oldMap, newMap]) {
    if (!source || typeof source !== "object" || Array.isArray(source)) continue;
    for (const [key, value] of Object.entries(source).slice(0, maxKeys)) {
      if (/^[a-z0-9-]+-[a-z0-9.-]+$/i.test(key) && value === true) result[key] = true;
    }
  }
  return result;
}

function normalizeProgressEvents(events, legacyProgress, updatedAt = Date.now()) {
  const result = {};
  if (events && typeof events === "object" && !Array.isArray(events)) {
    for (const [key, value] of Object.entries(events).slice(0, 5000)) {
      if (!/^[a-z0-9-]+-[a-z0-9.-]+$/i.test(key) || !value || typeof value !== "object") continue;
      const suppliedAt = Number(value.updatedAt);
      const at = Number.isFinite(suppliedAt) && suppliedAt > 0 && suppliedAt <= Date.now() + 30_000
        ? Math.min(suppliedAt, Date.now()) : updatedAt;
      result[key] = { done: Boolean(value.done), updatedAt: at };
    }
  }
  if (legacyProgress && typeof legacyProgress === "object" && !Array.isArray(legacyProgress)) {
    for (const [key, done] of Object.entries(legacyProgress).slice(0, 5000)) {
      if (done === true && /^[a-z0-9-]+-[a-z0-9.-]+$/i.test(key) && !result[key]) {
        result[key] = { done: true, updatedAt };
      }
    }
  }
  return result;
}

function mergeProgressEvents(oldEvents, newEvents) {
  const result = { ...(oldEvents || {}) };
  for (const [key, event] of Object.entries(newEvents || {})) {
    const previous = result[key];
    if (!previous || event.updatedAt >= previous.updatedAt) result[key] = event;
  }
  return Object.fromEntries(Object.entries(result).slice(-5000));
}

function progressFromEvents(events) {
  return Object.fromEntries(Object.entries(events || {}).filter(([, event]) => event.done).map(([key]) => [key, true]));
}

function mergePoints(oldPoints, newPoints) {
  const result = { ...(oldPoints || {}) };
  if (!newPoints || typeof newPoints !== "object" || Array.isArray(newPoints)) return result;
  for (const [slug, value] of Object.entries(newPoints).slice(0, 100)) {
    if (/^[a-z0-9-]+$/i.test(slug) && Number.isFinite(Number(value))) {
      result[slug] = Math.max(0, Math.min(1000000, Math.max(Number(result[slug]) || 0, Number(value))));
    }
  }
  return result;
}

function mergeExams(oldExams, newExams) {
  const merged = new Map();
  for (const item of [...(Array.isArray(oldExams) ? oldExams : []), ...(Array.isArray(newExams) ? newExams : [])]) {
    if (!item || !/^[a-z0-9-]+$/i.test(String(item.course || "")) || !/^[a-z0-9-]+$/i.test(String(item.activity || ""))) continue;
    const key = `${item.course}/${item.activity}`;
    const previous = merged.get(key);
    merged.set(key, {
      course: String(item.course).slice(0, 100), activity: String(item.activity).slice(0, 100),
      attempts: Math.max(0, Math.min(1000, Math.max(Number(previous?.attempts) || 0, Number(item.attempts) || 0))),
      completed: Boolean(previous?.completed || item.completed),
      firstTry: Boolean(previous?.firstTry || item.firstTry),
      updatedAt: Math.max(Number(previous?.updatedAt) || 0, Number(item.updatedAt) || 0)
    });
  }
  return Array.from(merged.values()).slice(-300);
}

function validateLastStep(value) {
  if (!value || typeof value !== "object") return null;
  const slug = String(value.course || "").toLowerCase();
  const anchor = String(value.anchor || "");
  if (!/^[a-z0-9-]{2,100}$/.test(slug) || !/^(leccion|act)-[a-z0-9.-]{1,100}$/i.test(anchor)) return null;
  const suppliedAt = Number(value.updatedAt);
  const updatedAt = Number.isFinite(suppliedAt) && suppliedAt > 0 && suppliedAt <= Date.now() + 30_000 ? Math.min(suppliedAt, Date.now()) : Date.now();
  return { course: slug, anchor, updatedAt };
}

async function studentSync(req, res) {
  assertSameOrigin(req);
  const profile = await routicketProfile(bearer(req));
  const body = req.body || {};
  const incomingEvents = normalizeProgressEvents(body.progressEvents, body.progress);
  const incomingPoints = mergePoints({}, body.points);
  const totals = {};
  if (body.totals && typeof body.totals === "object" && !Array.isArray(body.totals)) {
    for (const [slug, count] of Object.entries(body.totals).slice(0, 100)) {
      if (/^[a-z0-9-]+$/i.test(slug) && Number.isInteger(Number(count)) && Number(count) >= 0 && Number(count) <= 5000) totals[slug] = Number(count);
    }
  }
  const courseTitles = {};
  if (body.courseTitles && typeof body.courseTitles === "object" && !Array.isArray(body.courseTitles)) {
    for (const [slug, title] of Object.entries(body.courseTitles).slice(0, 100)) {
      if (/^[a-z0-9-]{2,100}$/i.test(slug)) courseTitles[slug] = String(title || slug).slice(0, 140);
    }
  }
  const lastStep = validateLastStep(body.lastStep);
  const capacity = await getCapacity();
  let responseStudent;
  let previousProgressForEmail = null;
  let full = false;
  await updateStore(store => {
    store.knownCourses = store.knownCourses || Object.fromEntries(Array.from(COURSE_KEYS).map(slug => [slug, true]));
    store.notifications = store.notifications || {};
    for (const [slug, title] of Object.entries(courseTitles)) {
      if (!store.knownCourses[slug]) {
        for (const studentEmail of Object.keys(store.students)) {
          const feed = Array.isArray(store.notifications[studentEmail]) ? store.notifications[studentEmail] : [];
          feed.push({ id: randomBytes(10).toString("hex"), type: "new_course", course: slug, from: "Aula Conjunta", text: "Nuevo curso disponible: " + String(title).slice(0, 120), createdAt: Date.now(), read: false });
          store.notifications[studentEmail] = feed.slice(-100);
        }
        store.knownCourses[slug] = true;
      }
    }
    const existing = store.students[profile.email];
    if (!existing && Object.keys(store.students).length >= capacity) { full = true; return store; }
    const now = Date.now();
    const previous = existing || { progress: {}, progressEvents: {}, points: {}, exams: [], reminders: { enabled: false } };
    previousProgressForEmail = existing ? { ...(existing.progress || {}) } : null;
    const previousEvents = previous.progressEvents || normalizeProgressEvents(null, previous.progress, Date.parse(previous.joinedAt) || now);
    const progressEvents = mergeProgressEvents(previousEvents, incomingEvents);
    const exams = Array.isArray(body.exams) ? body.exams.slice(-300).map(item => ({
      course: String(item.course || "").slice(0, 100), activity: String(item.activity || "").slice(0, 100),
      attempts: Math.max(0, Math.min(1000, Number(item.attempts) || 0)), completed: Boolean(item.completed),
      firstTry: Boolean(item.firstTry), updatedAt: Number(item.updatedAt) || Date.now()
    })) : [];
    const hasNewActivity = Boolean(lastStep && (!previous.lastStep || lastStep.updatedAt > previous.lastStep.updatedAt));
    const currentStep = hasNewActivity ? lastStep : previous.lastStep;
    responseStudent = store.students[profile.email] = {
      email: profile.email,
      name: profile.name || existing?.name || "Alumno",
      promoBalanceCents: Number.isInteger(existing?.promoBalanceCents) ? existing.promoBalanceCents : 20000,
      promoGrantedAt: existing?.promoGrantedAt || new Date(now).toISOString(),
      promoLedger: Array.isArray(existing?.promoLedger) ? existing.promoLedger : [{ id: "welcome-" + createHash("sha256").update(profile.email).digest("hex").slice(0, 20), type: "welcome_credit", amountCents: 20000, createdAt: new Date(now).toISOString(), description: "Saldo promocional de bienvenida" }],
      photo: profile.photo || existing?.photo || "",
      joinedAt: existing?.joinedAt || new Date(now).toISOString(),
      lastSeenAt: existing?.lastSeenAt || new Date(now).toISOString(),
      lastActivityAt: hasNewActivity ? lastStep.updatedAt : (existing?.lastActivityAt || now),
      lastStep: currentStep,
      progress: progressFromEvents(progressEvents),
      progressEvents,
      points: mergePoints(previous.points, incomingPoints),
      totals: { ...(previous.totals || {}), ...totals },
      courseTitles: { ...(existing?.courseTitles || {}), ...courseTitles },
      exams: mergeExams(previous.exams, exams),
      reminders: { ...(existing?.reminders || { enabled: false }),
        enabled: typeof body.remindersEnabled === "boolean" ? body.remindersEnabled : Boolean(existing?.reminders?.enabled) },
      progressEmailsEnabled: typeof body.progressEmailsEnabled === "boolean" ? body.progressEmailsEnabled : (existing?.progressEmailsEnabled !== false),
      emailMilestones: { ...(existing?.emailMilestones || {}) },
      reportEmail: existing?.reportEmail || "",
      premium: existing?.premium || null,
      purchasedCourses: existing?.purchasedCourses || {}
    };
    responseStudent.lastSeenAt = new Date(now).toISOString();
    return store;
  });
  if (full) return json(res, 409, { ok: false, error: "capacity_reached", capacity: capacity });
  /* Notificaciones de avance: un correo por hito (25/50/75/100) y curso. */
  if (responseStudent.progressEmailsEnabled && previousProgressForEmail) {
    const titles = responseStudent.courseTitles || {};
    const currentProgress = responseStudent.progress || {};
    const notifications = [];
    for (const [slug, totalValue] of Object.entries(responseStudent.totals || {})) {
      const total = Number(totalValue) || 0;
      if (!/^[a-z0-9-]{2,100}$/i.test(slug) || total < 1) continue;
      const countFor = progress => Object.keys(progress).filter(key => key.startsWith(slug + "-") && progress[key] === true).length;
      const before = Math.min(100, Math.floor(countFor(previousProgressForEmail) / total * 100));
      const after = Math.min(100, Math.floor(countFor(currentProgress) / total * 100));
      const sent = Array.isArray(responseStudent.emailMilestones?.[slug]) ? responseStudent.emailMilestones[slug] : [];
      const crossed = [25, 50, 75, 100].filter(mark => before < mark && after >= mark && !sent.includes(mark));
      if (crossed.length) notifications.push({ slug, milestone: Math.max(...crossed), title: String(titles[slug] || slug).slice(0, 140), percent: after });
    }
    for (const item of notifications) {
      const reserved = await updateStore(store => {
        const student = store.students[profile.email];
        if (!student || !student.progressEmailsEnabled) return store;
        const sent = Array.isArray(student.emailMilestones?.[item.slug]) ? student.emailMilestones[item.slug] : [];
        if (!sent.includes(item.milestone)) student.emailMilestones = { ...(student.emailMilestones || {}), [item.slug]: [...sent, item.milestone] };
        return store;
      });
      if (!(reserved.students[profile.email]?.emailMilestones?.[item.slug] || []).includes(item.milestone)) continue;
      const completed = item.milestone === 100;
      const subject = completed ? "¡Curso completado! " + item.title : "¡Vas muy bien! " + item.percent + "% de " + item.title;
      const link = SITE_ORIGIN + "/" + item.slug + ".html";
      const html = '<div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;color:#121f3d;line-height:1.6"><div style="background:#121f3d;padding:24px;border-radius:16px;color:#fff"><p style="color:#c9e99a;font-weight:bold">AULA CONJUNTA · ROUTICKET</p><h1>' + (completed ? "¡Lo lograste!" : "¡Cada paso cuenta!") + '</h1><p>Hola, ' + escapeHtml(responseStudent.name) + '.</p><p>' + (completed ? "Terminaste " + escapeHtml(item.title) + ". ¡Felicidades por completar este curso!" : "Ya alcanzaste el " + item.percent + "% de " + escapeHtml(item.title) + ". Sigue así, estás construyendo algo importante.") + '</p></div><p style="margin:22px 0"><a href="' + link + '" style="display:inline-block;background:#97ca3f;color:#121f3d;padding:14px 20px;border-radius:10px;text-decoration:none;font-weight:bold">' + (completed ? "Ver mi curso completado" : "Continuar aprendiendo") + '</a></p><p style="font-size:12px;color:#637087">Puedes desactivar estos correos desde Ajustes en Mi estudio.</p></div>';
      try { await sendMail(profile.email, subject, html); }
      catch (error) { console.error("[Aula Conjunta] No se pudo enviar el correo de avance:", error.message); }
    }
  }
  return json(res, 200, { ok: true, student: responseStudent, capacity: capacity });
}

function signPanelCookie(value) {
  const key = requireEnv("AULACONJUNTA_PANEL_SESSION_SECRET");
  const signature = createHmac("sha256", key).update(value).digest("base64url");
  return `${value}.${signature}`;
}

function isPanelAuthenticated(req) {
  const cookies = String(req.headers.cookie || "").split(";").map(s => s.trim());
  const raw = cookies.find(item => item.startsWith("ac_panel="))?.slice("ac_panel=".length) || "";
  const lastDot = raw.lastIndexOf(".");
  if (lastDot < 1) return false;
  const payload = raw.slice(0, lastDot);
  const supplied = raw.slice(lastDot + 1);
  const expected = signPanelCookie(payload).slice(payload.length + 1);
  const expires = Number(payload.split(".")[0]);
  return expires > Date.now() && safeEqual(supplied, expected);
}

async function adminLogin(req, res) {
  assertSameOrigin(req);
  const password = requireEnv("AULACONJUNTA_PANEL_PASSWORD");
  const ipHash = createHmac("sha256", requireEnv("AULACONJUNTA_PANEL_SESSION_SECRET"))
    .update(getClientIp(req)).digest("hex").slice(0, 24);
  const now = Date.now();
  let blocked = false;
  await updateStore(store => {
    const prior = store.loginAttempts[ipHash];
    if (prior && now - prior.startedAt < 15 * 60 * 1000 && prior.count >= 5) blocked = true;
    if (!blocked) store.loginAttempts[ipHash] = prior && now - prior.startedAt < 15 * 60 * 1000
      ? { startedAt: prior.startedAt, count: prior.count + 1 }
      : { startedAt: now, count: 1 };
    return store;
  });
  if (blocked || !safeEqual(req.body?.password || "", password)) {
    return json(res, 401, { ok: false, error: "Acceso no válido." });
  }
  const payload = `${Date.now() + 8 * 60 * 60 * 1000}.${randomBytes(18).toString("base64url")}`;
  res.setHeader("Set-Cookie", `ac_panel=${signPanelCookie(payload)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`);
  return json(res, 200, { ok: true });
}

async function adminStudents(req, res) {
  if (!isPanelAuthenticated(req)) return json(res, 401, { ok: false, error: "not_authenticated" });
  const [{ data }, capacity] = await Promise.all([readStore(), getCapacity()]);
  const students = Object.values(data.students).map(student => ({
    email: student.email, name: student.name, photo: student.photo,
    joinedAt: student.joinedAt, lastSeenAt: student.lastSeenAt,
    lastActivityAt: student.lastActivityAt, lastStep: student.lastStep,
    progress: student.progress, points: student.points, totals: student.totals, exams: student.exams,
    reminders: student.reminders
  })).sort((a, b) => String(b.lastSeenAt).localeCompare(String(a.lastSeenAt)));
  return json(res, 200, { ok: true, students, capacity: capacity, count: students.length, price: 250, currency: "MXN", plan: "Premium" });
}

async function publicCapacity(res) {
  const [{ data }, capacity] = await Promise.all([readStore(), getCapacity()]);
  const registered = Object.keys(data.students).length;
  return json(res, 200, { ok: true, capacity: capacity, registered, available: Math.max(0, capacity - registered), plan: "Premium", price: 250, currency: "MXN" });
}

function parseChatRoom(value) {
  const room = String(value || "");
  if (room === "global") return { key: "global", channel: "aula-conjunta-chat-global", course: null };
  const match = /^course:([a-z0-9-]{2,100})$/.exec(room);
  if (!match || !COURSE_KEYS.has(match[1])) throw Object.assign(new Error("invalid_chat_room"), { status: 400 });
  return { key: room, channel: `aula-conjunta-chat-course-${match[1]}`, course: match[1] };
}

async function authorizedChatRoom(accessToken, roomValue) {
  const room = parseChatRoom(roomValue);
  const profile = await routicketProfile(accessToken);
  let access = chatAccessCache.get(profile.email);
  if (!access || access.until <= Date.now()) {
    const { data } = await readStore();
    access = { registered: Boolean(data.students[profile.email]), until: Date.now() + 60 * 1000 };
    chatAccessCache.set(profile.email, access);
  }
  // Todos los alumnos registrados pueden participar en la comunidad general
  // y en los grupos de cursos. Aula Premium/Pro controla el contenido premium,
  // no el derecho a conversar con otros estudiantes.
  if (!access.registered) throw Object.assign(new Error("student_not_registered"), { status: 403 });
  return { profile, room };
}

async function chatHistory(req, res) {
  const { profile, room } = await authorizedChatRoom(bearer(req), req.query?.room);
  const { data } = await readStore();
  const roomMessages = Array.isArray(data.chat?.[room.key]) ? data.chat[room.key] : [];
  const after = Math.max(0, Math.min(Number(req.query?.after) || 0, Date.now()));
  const allMessages = after
    ? roomMessages.filter(item => Number(item.createdAt) >= after).slice(-100)
    : roomMessages.slice(-100);
  const messages = allMessages.map(item => ({
    id: String(item.id || ""),
    senderId: Number(item.senderId) || 0,
    mine: Number(item.senderId) === Number(profile.userId),
    name: String(item.name || "Alumno").slice(0, 120),
    photo: String(item.photo || "").startsWith("https://") ? String(item.photo).slice(0, 1000) : "",
    text: String(item.text || "").slice(0, 1000),
    createdAt: Number(item.createdAt) || Date.now()
  })).filter(item => item.id && item.text);
  const cutoff = Date.now() - 60 * 1000;
  const online = Object.values(data.chatPresence || {}).filter(item =>
    item && item.room === room.key && Number(item.lastSeenAt) >= cutoff
  ).map(item => ({ userId: Number(item.userId) || 0 }));
  return json(res, 200, { ok: true, messages, online, pollingIntervalMs: 5000 });
}

async function chatPublish(req, res) {
  assertSameOrigin(req);
  const { profile, room } = await authorizedChatRoom(bearer(req), req.body?.room);
  const text = String(req.body?.text || "").trim();
  if (!text || text.length > 1000) return json(res, 400, { ok: false, error: "invalid_message" });
  const now = Date.now();
  const last = chatSendTimes.get(profile.email) || 0;
  if (now - last < 1500) return json(res, 429, { ok: false, error: "rate_limited" });
  chatSendTimes.set(profile.email, now);
  if (chatSendTimes.size > 5000) {
    for (const [email, sentAt] of chatSendTimes) if (now - sentAt > 60_000) chatSendTimes.delete(email);
  }
  const message = {
    id: randomBytes(16).toString("hex"),
    senderId: Number(profile.userId) || 0,
    name: String(profile.name || "Alumno").slice(0, 120),
    photo: String(profile.photo || "").startsWith("https://") ? String(profile.photo).slice(0, 1000) : "",
    text,
    createdAt: now
  };
  await updateStore(store => {
    store.chat = store.chat || {};
    const roomMessages = Array.isArray(store.chat[room.key]) ? store.chat[room.key] : [];
    roomMessages.push(message);
    store.chat[room.key] = roomMessages.slice(-300);
    return store;
  });
  return json(res, 201, { ok: true, message: { ...message, mine: true } });
}

async function chatPresence(req, res) {
  assertSameOrigin(req);
  const { profile, room } = await authorizedChatRoom(bearer(req), req.body?.room);
  const online = req.body?.online === true;
  const now = Date.now();
  const { data: current } = await readStore();
  const previous = current.chatPresence?.[profile.email];
  if (!online && (!previous || previous.room !== room.key)) {
    return json(res, 200, { ok: true, online: false });
  }
  if (online && previous && previous.room === room.key && now - Number(previous.lastSeenAt) < 20_000) {
    return json(res, 200, { ok: true, online: true, refreshed: false });
  }
  await updateStore(store => {
    store.chatPresence = store.chatPresence || {};
    for (const [email, entry] of Object.entries(store.chatPresence)) {
      if (!entry || now - Number(entry.lastSeenAt || 0) > 2 * 60 * 1000) delete store.chatPresence[email];
    }
    if (online) {
      store.chatPresence[profile.email] = {
        userId: Number(profile.userId) || 0,
        name: String(profile.name || "Alumno").slice(0, 120),
        photo: String(profile.photo || "").startsWith("https://") ? String(profile.photo).slice(0, 1000) : "",
        room: room.key,
        lastSeenAt: now
      };
    } else {
      delete store.chatPresence[profile.email];
    }
    return store;
  });
  return json(res, 200, { ok: true, online });
}

function validCourseSlug(value) {
  const slug = String(value || "").toLowerCase();
  if (!COURSE_KEYS.has(slug)) throw Object.assign(new Error("invalid_course"), { status: 400 });
  return slug;
}

async function courseVisit(req, res) {
  assertSameOrigin(req);
  const slug = validCourseSlug(req.body?.course);
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHmac("sha256", dataEncryptionKey())
    .update(getClientIp(req) + "|" + String(req.headers["user-agent"] || "").slice(0, 240) + "|" + day)
    .digest("hex").slice(0, 32);
  /* La visita es única por visitante/curso/día. Si ya existe, no crear
     otro commit del JSON privado: basta con responder con el contador actual. */
  const current = await readStore();
  const currentVisits = current.data.courseVisits?.[slug] || {};
  if (Object.prototype.hasOwnProperty.call(currentVisits, visitor)) {
    return json(res, 200, { ok: true, visits: Object.keys(currentVisits).length, counted: false });
  }
  let count = 0;
  await updateStore(store => {
    store.courseVisits = store.courseVisits || {};
    const visits = store.courseVisits[slug] || {};
    visits[visitor] = Date.now();
    const cutoff = Date.now() - 180 * 24 * 60 * 60 * 1000;
    for (const [key, at] of Object.entries(visits)) if (Number(at) < cutoff) delete visits[key];
    store.courseVisits[slug] = visits;
    count = Object.keys(visits).length;
    return store;
  });
  return json(res, 200, { ok: true, visits: count, counted: true });
}

async function courseStats(req, res) {
  const slug = validCourseSlug(req.query?.course);
  const { data } = await readStore();
  const comments = Array.isArray(data.comments?.[slug]) ? data.comments[slug] : [];
  return json(res, 200, {
    ok: true,
    visits: Object.keys(data.courseVisits?.[slug] || {}).length,
    comments: comments.slice(-50).map(item => ({
      id: item.id, name: item.name, text: item.text, createdAt: item.createdAt,
      replyTo: item.replyTo || null
    }))
  });
}

async function courseComment(req, res) {
  assertSameOrigin(req);
  const profile = await routicketProfile(bearer(req));
  const slug = validCourseSlug(req.body?.course);
  const content = String(req.body?.text || "").trim();
  if (!content || content.length > 1500) return json(res, 400, { ok: false, error: "invalid_comment" });
  const id = randomBytes(12).toString("hex");
  const replyTo = String(req.body?.replyTo || "").slice(0, 40);
  let saved = null;
  await updateStore(store => {
    const student = store.students[profile.email];
    if (!student) throw Object.assign(new Error("student_not_registered"), { status: 403 });
    store.comments = store.comments || {};
    store.notifications = store.notifications || {};
    const list = Array.isArray(store.comments[slug]) ? store.comments[slug] : [];
    const parent = replyTo ? list.find(item => item.id === replyTo) : null;
    saved = { id, name: profile.name, email: profile.email, text: content, createdAt: Date.now(), replyTo: parent ? parent.id : null };
    list.push(saved);
    store.comments[slug] = list.slice(-500);
    const recipients = new Set();
    if (parent && parent.email !== profile.email) recipients.add(parent.email);
    for (const match of content.matchAll(/@([\p{L}\p{N}_.-]{2,40})/gu)) {
      const mention = String(match[1]).toLowerCase();
      const target = Object.values(store.students).find(item =>
        String(item.name || "").toLowerCase().replace(/\s+/g, "") === mention.replace(/\s+/g, "")
      );
      if (target && target.email !== profile.email) recipients.add(target.email);
    }
    for (const email of recipients) {
      const feed = Array.isArray(store.notifications[email]) ? store.notifications[email] : [];
      feed.push({
        id: randomBytes(10).toString("hex"),
        type: parent && parent.email === email ? "reply" : "mention",
        course: slug, commentId: id, from: profile.name,
        text: parent && parent.email === email ? "Respondió a tu comentario" : "Te mencionó en un comentario",
        createdAt: Date.now(), read: false
      });
      store.notifications[email] = feed.slice(-100);
    }
    return store;
  });
  return json(res, 201, { ok: true, comment: { id: saved.id, name: saved.name, text: saved.text, createdAt: saved.createdAt, replyTo: saved.replyTo } });
}

async function studentNotifications(req, res, markRead = false) {
  const profile = await routicketProfile(bearer(req));
  let feed = [];
  if (markRead) {
    await updateStore(store => {
      feed = Array.isArray(store.notifications?.[profile.email]) ? store.notifications[profile.email] : [];
      feed.forEach(item => { item.read = true; });
      store.notifications[profile.email] = feed;
      return store;
    });
  } else {
    const { data } = await readStore();
    feed = Array.isArray(data.notifications?.[profile.email]) ? data.notifications[profile.email] : [];
  }
  const notifications = feed.slice(-50).reverse();
  return json(res, 200, { ok: true, notifications, unread: notifications.filter(item => !item.read).length });
}

async function emailReport(req, res) {
  assertSameOrigin(req);
  if (!isPanelAuthenticated(req)) return json(res, 401, { ok: false, error: "not_authenticated" });
  const to = normalizeEmail(req.body?.to);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json(res, 400, { ok: false, error: "invalid_email" });
  const [{ data }, capacity] = await Promise.all([readStore(), getCapacity()]);
  const students = Object.values(data.students);
  const rows = students.map(student => {
    const completed = Object.keys(student.progress || {}).length;
    const total = Object.values(student.totals || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
    const evaluations = (student.exams || []).filter(exam => exam.completed).length;
    return `<tr><td>${escapeHtml(student.name)}</td><td>${escapeHtml(student.email)}</td><td>${completed}${total ? ` / ${total} (${Math.round(completed / total * 100)}%)` : ""}</td><td>${evaluations}</td><td>${new Date(student.lastSeenAt).toLocaleDateString("es-MX")}</td></tr>`;
  }).join("");
  const html = `<div style="font-family:Arial,sans-serif"><h1>Reporte Aula Conjunta Premium</h1><p>${students.length}/${capacity} lugares ocupados · $250 MXN al mes</p><table border="1" cellpadding="8" cellspacing="0"><thead><tr><th>Alumno</th><th>Correo</th><th>Pasos completados</th><th>Evaluaciones</th><th>Último acceso</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  await sendMail(to, "Reporte de alumnos · Aula Conjunta", html);
  return json(res, 200, { ok: true, sent: true, count: students.length });
}

async function sendMail(to, subject, html) {
  const apiKey = requireEnv("RESEND_API_KEY");
  const from = requireEnv("AULACONJUNTA_FROM_EMAIL");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html })
  });
  if (!response.ok) throw new Error("mail_delivery_failed");
  return response.json();
}

async function sendReminders(req, res) {
  const cronSecret = requireEnv("CRON_SECRET");
  if (!safeEqual(req.headers.authorization || "", `Bearer ${cronSecret}`)) return json(res, 401, { ok: false, error: "unauthorized" });
  const { data } = await readStore();
  const now = Date.now();
  const due = Object.values(data.students).filter(student => student.reminders?.enabled && student.lastActivityAt &&
    now - student.lastActivityAt >= REMINDER_AFTER_MS && student.reminders.sentForActivityAt !== student.lastActivityAt &&
    (!student.reminders.claimedAt || now - student.reminders.claimedAt > 30 * 60 * 1000));
  let sent = 0;
  for (const student of due) {
    const activityAt = student.lastActivityAt;
    const claimed = await updateStore(store => {
      const current = store.students[student.email];
      if (!current || current.lastActivityAt !== activityAt || current.reminders?.sentForActivityAt === activityAt ||
          (current.reminders?.claimedAt && now - current.reminders.claimedAt <= 30 * 60 * 1000)) return store;
      current.reminders = { ...current.reminders, claimedAt: now };
      return store;
    });
    if (claimed.students[student.email]?.reminders?.claimedAt !== now) continue;
    const step = student.lastStep;
    const resume = step ? `${SITE_ORIGIN}/${step.course}.html#${step.anchor}` : `${SITE_ORIGIN}/estudio.html`;
    try {
      await sendMail(student.email, "Continúa tu curso en Aula Conjunta", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#121f3d"><h1>Hola, ${escapeHtml(student.name)}</h1><p>Tu curso te espera. Retoma donde te quedaste:</p><p><a href="${resume}" style="display:inline-block;background:#97ca3f;color:#121f3d;padding:14px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Continuar mi curso</a></p><p style="font-size:12px;color:#637087">Recibes este recordatorio porque lo activaste en Aula Conjunta. Puedes desactivarlo desde tu espacio de estudio.</p></div>`);
      await updateStore(store => {
        const current = store.students[student.email];
        if (current?.lastActivityAt === activityAt) current.reminders = { ...current.reminders, sentForActivityAt: activityAt, lastSentAt: Date.now(), claimedAt: null };
        return store;
      });
      sent++;
    } catch (_) {
      await updateStore(store => {
        const current = store.students[student.email];
        if (current?.reminders?.claimedAt === now) current.reminders.claimedAt = null;
        return store;
      });
    }
  }
  return json(res, 200, { ok: true, sent });
}

export default async function handler(req, res) {
  try {
    const action = String(req.query?.action || "");
    if (req.method === "GET" && action === "storage-check") {
      if (!isPanelAuthenticated(req)) return json(res, 401, { ok: false, error: "not_authenticated" });
      const [{ data }, capacity] = await Promise.all([readStore(), getCapacity()]);
      return json(res, 200, { ok: true, provider: "github-private-repository", registered: Object.keys(data.students).length, capacity });
    }
    if (req.method === "GET" && action === "capacity") return await publicCapacity(res);
    if (req.method === "GET" && action === "wallet") return await walletSummary(req, res);
    if (req.method === "POST" && action === "login-session") return await loginSession(req, res);
    if (req.method === "POST" && action === "session-refresh") return await sessionRefresh(req, res);
    if (req.method === "GET" && action === "premium-access") return await premiumMembership(req, res);
    if (req.method === "GET" && action === "course-access") return await courseAccessStatus(req, res);
    if (req.method === "POST" && action === "course-purchase") return await coursePurchase(req, res);
    if (req.method === "GET" && action === "course-content") return await courseContent(req, res);
    if (req.method === "POST" && action === "premium-logout") return premiumLogout(req, res);
    if (req.method === "GET" && action === "pro-status") {
      const profile = await routicketProfile(bearer(req));
      return json(res, 200, { ok: true, provider: "routicket-pro", ...(await routicketProStatus(profile)) });
    }
    if (req.method === "GET" && action === "course-stats") return await courseStats(req, res);
    if (req.method === "POST" && action === "course-visit") return await courseVisit(req, res);
    if (req.method === "POST" && action === "course-comment") return await courseComment(req, res);
    if (req.method === "GET" && action === "notifications") return await studentNotifications(req, res, false);
    if (req.method === "POST" && action === "notifications-read") return await studentNotifications(req, res, true);
    if (req.method === "GET" && action === "chat-history") return await chatHistory(req, res);
    if (req.method === "POST" && action === "chat-publish") return await chatPublish(req, res);
    if (req.method === "POST" && action === "chat-presence") return await chatPresence(req, res);
    if (req.method === "POST" && action === "sync") return await studentSync(req, res);
    if (req.method === "POST" && action === "admin-login") return await adminLogin(req, res);
    if (req.method === "POST" && action === "admin-logout") {
      assertSameOrigin(req);
      res.setHeader("Set-Cookie", "ac_panel=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0");
      return json(res, 200, { ok: true });
    }
    if (req.method === "GET" && action === "admin-students") return await adminStudents(req, res);
    if (req.method === "POST" && action === "admin-report") return await emailReport(req, res);
    if (req.method === "GET" && action === "reminders") return await sendReminders(req, res);
    return json(res, 404, { ok: false, error: "not_found" });
  } catch (error) {
    console.error("[Aula Conjunta] API error", action, Number(error.status) || 500, error.message || error);
    return json(res, Number(error.status) || 500, { ok: false, error: Number(error.status) ? error.message : "server_error" });
  }
}
