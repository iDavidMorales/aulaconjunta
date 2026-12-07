const SITE_ORIGIN = "https://aulaconjunta.vercel.app";
const INDEX_URL = `${SITE_ORIGIN}/index.html`;
const MAX_COURSES = 500;

function send(res, status, body, type) {
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Accept");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex");
  res.end(body);
}

function xml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char]);
}

function extractCourseImages(html) {
  const images = new Map();
  const pattern = /<img\\b[^>]*class=["'][^"']*card-img[^"']*["'][^>]*src=["']([^"']+)["'][^>]*alt=["']([^"']*)["'][^>]*>[\\s\\S]{0,1800}?<a\\b[^>]*href=["']([^"'#?]+)(?:[?#][^"']*)?["']/gi;
  let match;
  while ((match = pattern.exec(html))) {
    const slug = match[3].split("/").pop().replace(/\\.html?$/i, "").toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
    const src = match[1].replace(/&amp;/g, "&");
    let image = "";
    try { image = new URL(src, SITE_ORIGIN).href; } catch (_) {}
    if (image && /^https:\\/\\//i.test(image)) images.set(slug, { image, imageAlt: String(match[2] || "").trim() });
  }
  return images;
}

function cleanCourses(value, images) {
  if (!Array.isArray(value)) throw new Error("catalog_not_found");
  return value.slice(0, MAX_COURSES).map(item => {
    const slug = String(item?.slug || "").trim().toLowerCase();
    const title = String(item?.titulo || item?.title || "").trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !title || title.length > 180) return null;
    const lessons = Math.max(0, Math.min(10000, Number(item.lecciones) || 0));
    const activities = Math.max(0, Math.min(10000, Number(item.actividades) || 0));
    const total = Math.max(0, Math.min(20000, Number(item.total) || lessons + activities));
    const visual = images.get(slug) || {};
    return {
      id: slug,
      slug,
      title,
      lessons,
      activities,
      total,
      image: visual.image || null,
      imageAlt: visual.imageAlt || title,
      url: `${SITE_ORIGIN}/${encodeURIComponent(slug)}`,
      platform: "Aula Conjunta",
      language: "es-MX"
    };
  }).filter(Boolean);
}

async function loadCatalog() {
  const response = await fetch(INDEX_URL, {
    headers: { Accept: "text/html" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error("catalog_source_unavailable");
  const html = await response.text();
  const match = html.match(/<script\b[^>]*id=["']datos-cursos["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error("catalog_not_found");
  const parsed = JSON.parse(match[1]);
  const images = extractCourseImages(html);\n  const courses = cleanCourses(parsed, images);
  if (!courses.length) throw new Error("empty_catalog");
  return courses;
}

function jsonFeed(courses) {
  return JSON.stringify({
    ok: true,
    version: "1.0",
    source: "Aula Conjunta",
    source_url: SITE_ORIGIN,
    generated_at: new Date().toISOString(),
    count: courses.length,
    courses
  }, null, 2);
}

function rssFeed(courses) {
  const now = new Date().toUTCString();
  const items = courses.map(course => {
    const description = `${course.title}. ${course.lessons} lecciones y ${course.activities} actividades. Consulta el acceso y las condiciones en Aula Conjunta.`;
    return `    <item>
      <title>${xml(course.title)}</title>
      <link>${xml(course.url)}</link>
      <guid isPermaLink="true">${xml(course.url)}</guid>
      <description>${xml(description)}</description>
      <category>Curso</category>
      <language>es-MX</language>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Aula Conjunta · Cursos</title>
    <link>${SITE_ORIGIN}/</link>
    <description>Catálogo público de cursos de Aula Conjunta.</description>
    <language>es-MX</language>
    <lastBuildDate>${now}</lastBuildDate>
    <generator>Aula Conjunta RSS &amp; API</generator>
${items}
  </channel>
</rss>`;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Accept");
    return res.end();
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD, OPTIONS");
    return send(res, 405, JSON.stringify({ ok: false, error: "method_not_allowed" }), "application/json; charset=utf-8");
  }
  try {
    const courses = await loadCatalog();
    const format = String(req.query?.format || "json").toLowerCase();
    const body = format === "rss" || format === "xml"
      ? rssFeed(courses)
      : format === "json" ? jsonFeed(courses) : null;
    if (body === null) return send(res, 400, JSON.stringify({ ok: false, error: "unsupported_format", supported: ["json", "rss"] }), "application/json; charset=utf-8");
    const type = format === "rss" || format === "xml"
      ? "application/rss+xml; charset=utf-8"
      : "application/json; charset=utf-8";
    if (req.method === "HEAD") {
      res.statusCode = 200;
      res.setHeader("Content-Type", type);
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      return res.end();
    }
    return send(res, 200, body, type);
  } catch (error) {
    return send(res, 503, JSON.stringify({ ok: false, error: error.message === "catalog_not_found" ? "catalog_unavailable" : "feed_temporarily_unavailable" }), "application/json; charset=utf-8");
  }
}
