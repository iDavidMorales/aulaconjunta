const SITE_ORIGIN = "https://aulaconjunta.vercel.app";
const INDEX_URL = SITE_ORIGIN + "/index.html";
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
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[char];
  });
}

function extractCourseImages(html) {
  const images = new Map();
  const pattern = /<img\b[^>]*class=["'][^"']*card-img[^"']*["'][^>]*src=["']([^"']+)["'][^>]*alt=["']([^"']*)["'][^>]*>[\s\S]{0,1800}?<a\b[^>]*href=["']([^"'#?]+)(?:[?#][^"']*)?["']/gi;
  let match;
  while ((match = pattern.exec(html))) {
    const slug = match[3].split("/").pop().replace(/\.html?$/i, "").toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
    const src = match[1].replace(/&amp;/g, "&");
    let image = "";
    try { image = new URL(src, SITE_ORIGIN).href; } catch (_) {}
    if (image && /^https:\/\//i.test(image)) {
      images.set(slug, { image: image, imageAlt: String(match[2] || "").trim() });
    }
  }
  return images;
}

function cleanCourses(value, images) {
  if (!Array.isArray(value)) throw new Error("catalog_not_found");
  return value.slice(0, MAX_COURSES).map(function (item) {
    const slug = String((item && item.slug) || "").trim().toLowerCase();
    const title = String((item && (item.titulo || item.title)) || "").trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !title || title.length > 180) return null;
    const lessons = Math.max(0, Math.min(10000, Number(item.lecciones) || 0));
    const activities = Math.max(0, Math.min(10000, Number(item.actividades) || 0));
    const total = Math.max(0, Math.min(20000, Number(item.total) || lessons + activities));
    const visual = images.get(slug) || {};
    return {
      id: slug,
      slug: slug,
      title: title,
      lessons: lessons,
      activities: activities,
      total: total,
      image: visual.image || null,
      imageAlt: visual.imageAlt || title,
      url: SITE_ORIGIN + "/" + encodeURIComponent(slug),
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
  const images = extractCourseImages(html);
  const courses = cleanCourses(parsed, images);
  if (!courses.length) throw new Error("empty_catalog");
  return courses;
}

function jsonFeed(courses) {
  return JSON.stringify({
    ok: true,
    version: "1.1",
    source: "Aula Conjunta",
    source_url: SITE_ORIGIN,
    generated_at: new Date().toISOString(),
    count: courses.length,
    courses: courses
  }, null, 2);
}

function rssFeed(courses) {
  const now = new Date().toUTCString();
  const items = courses.map(function (course) {
    const description = course.title + ". " + course.lessons + " lecciones y " + course.activities +
      " actividades. Consulta el acceso y las condiciones en Aula Conjunta.";
    const media = course.image
      ? '      <media:content url="' + xml(course.image) + '" medium="image" />\n'
      : "";
    return "    <item>\n" +
      "      <title>" + xml(course.title) + "</title>\n" +
      "      <link>" + xml(course.url) + "</link>\n" +
      "      <guid isPermaLink=\"true\">" + xml(course.url) + "</guid>\n" +
      "      <description>" + xml(description) + "</description>\n" +
      "      <category>Curso</category>\n" + media +
      "      <language>es-MX</language>\n" +
      "    </item>";
  }).join("\n");
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">\n' +
    "  <channel>\n" +
    "    <title>Aula Conjunta · Cursos</title>\n" +
    "    <link>" + SITE_ORIGIN + "/</link>\n" +
    "    <description>Catálogo público de cursos de Aula Conjunta.</description>\n" +
    "    <language>es-MX</language>\n" +
    "    <lastBuildDate>" + now + "</lastBuildDate>\n" +
    "    <generator>Aula Conjunta RSS &amp; API</generator>\n" +
    items + "\n  </channel>\n</rss>";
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
    const format = String((req.query && req.query.format) || "json").toLowerCase();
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
