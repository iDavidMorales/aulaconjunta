import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const SITE_ORIGIN = "https://aulaconjunta.vercel.app";
const REMINDER_AFTER_MS = 24 * 60 * 60 * 1000;
const CATEGORY_KEYS = new Set([
  "aprende-con-ia", "para-empezar", "marketing-y-ventas", "contenido-y-video",
  "negocios-y-dinero", "musica", "programacion-e-integraciones", "oficios-y-libros"
]);

const json = (res, status, value) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(value));
};

const newStore = () => ({ schemaVersion: 1, students: {}, chat: {}, loginAttempts: {} });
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
    ...(options.body ? { body: JSON.stringify(options.body) } : {}), cache: "no-store"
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

function assertSameOrigin(req) {
  if (req.headers.origin !== SITE_ORIGIN) throw Object.assign(new Error("invalid_origin"), { status: 403 });
  if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin") {
    throw Object.assign(new Error("invalid_origin"), { status: 403 });
  }
}

function bearer(req) {
  const match = /^Bearer\s+(.+)$/i.exec(String(req.headers.authorization || ""));
  return match ? match[1].trim() : "";
}

async function routicketProfile(accessToken) {
  if (!accessToken || accessToken.length > 2048) throw Object.assign(new Error("not_authenticated"), { status: 401 });
  const response = await fetch("https://routicket.com/oauth/userinfo.php", {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" }, cache: "no-store"
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok || !result.user) throw Object.assign(new Error("oauth_session_expired"), { status: 401 });
  const email = normalizeEmail(result.user.email);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error("email_scope_required"), { status: 403 });
  if (!result.user.scopes?.includes("profile") || !result.user.scopes?.includes("email")) {
    throw Object.assign(new Error("profile_email_scopes_required"), { status: 403 });
  }
  return {
    email,
    name: String(result.user.nombre || result.user.usuario || "Alumno").slice(0, 120),
    photo: String(result.user.foto || "").slice(0, 1000)
  };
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
  const lastStep = validateLastStep(body.lastStep);
  const capacity = await getCapacity();
  let responseStudent;
  let full = false;
  await updateStore(store => {
    const existing = store.students[profile.email];
    if (!existing && Object.keys(store.students).length >= capacity) { full = true; return store; }
    const now = Date.now();
    const previous = existing || { progress: {}, progressEvents: {}, points: {}, exams: [], reminders: { enabled: false } };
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
      photo: profile.photo || existing?.photo || "",
      joinedAt: existing?.joinedAt || new Date(now).toISOString(),
      lastSeenAt: existing?.lastSeenAt || new Date(now).toISOString(),
      lastActivityAt: hasNewActivity ? lastStep.updatedAt : (existing?.lastActivityAt || now),
      lastStep: currentStep,
      progress: progressFromEvents(progressEvents),
      progressEvents,
      points: mergePoints(previous.points, incomingPoints),
      totals: { ...(previous.totals || {}), ...totals },
      exams: mergeExams(previous.exams, exams),
      reminders: { ...(existing?.reminders || { enabled: false }),
        enabled: typeof body.remindersEnabled === "boolean" ? body.remindersEnabled : Boolean(existing?.reminders?.enabled) },
      reportEmail: existing?.reportEmail || ""
    };
    responseStudent.lastSeenAt = new Date(now).toISOString();
    return store;
  });
  if (full) return json(res, 409, { ok: false, error: "capacity_reached", capacity: capacity });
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

async function saveChat(req, res) {
  assertSameOrigin(req);
  const profile = await routicketProfile(bearer(req));
  const category = String(req.body?.category || "");
  const text = String(req.body?.text || "").trim().slice(0, 1000);
  if (!CATEGORY_KEYS.has(category) || !text) return json(res, 400, { ok: false, error: "invalid_message" });
  let saved;
  await updateStore(store => {
    const student = store.students[profile.email];
    if (!student) throw Object.assign(new Error("student_not_registered"), { status: 403 });
    const messages = (store.chat[category] || []).filter(item => Date.now() - item.createdAt < 30 * 86400000);
    const recent = messages.find(item => item.email === profile.email && Date.now() - item.createdAt < 3000);
    if (recent) throw Object.assign(new Error("rate_limited"), { status: 429 });
    saved = { id: randomBytes(12).toString("hex"), email: profile.email, name: profile.name, photo: profile.photo, text, createdAt: Date.now() };
    store.chat[category] = [...messages, saved].slice(-1000);
    return store;
  });
  return json(res, 200, { ok: true, message: { ...saved, email: undefined } });
}

async function readChat(req, res) {
  const profile = await routicketProfile(bearer(req));
  const category = String(req.query?.category || "");
  if (!CATEGORY_KEYS.has(category)) return json(res, 400, { ok: false, error: "invalid_category" });
  const { data } = await readStore();
  if (!data.students[profile.email]) return json(res, 403, { ok: false, error: "student_not_registered" });
  const messages = (data.chat[category] || []).slice(-100).map(({ email, ...item }) => item);
  return json(res, 200, { ok: true, messages });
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
    if (req.method === "POST" && action === "chat") return await saveChat(req, res);
    if (req.method === "GET" && action === "chat") return await readChat(req, res);
    return json(res, 404, { ok: false, error: "not_found" });
  } catch (error) {
    return json(res, Number(error.status) || 500, { ok: false, error: Number(error.status) ? error.message : "server_error" });
  }
}
