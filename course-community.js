/* Aula Conjunta · comentarios y visitas por curso */
(function () {
  "use strict";
  var bar = document.getElementById("progreso-curso");
  var slug = bar && bar.getAttribute("data-curso");
  if (!slug) return;
  var root = document.createElement("section");
  root.id = "comentarios";
  root.className = "ac-course-community";
  root.innerHTML =
    '<header class="ac-course-community-head"><div><p class="ac-eyebrow">COMUNIDAD DEL CURSO</p><h2><i class="fa-solid fa-comments"></i> Preguntas, ideas y comentarios</h2><p>Comparte lo que aprendiste, pide ayuda o propón un taller. Usa @nombre para mencionar a otro alumno.</p></div><span class="ac-course-views" id="ac-course-views"><i class="fa-regular fa-eye"></i> Consultando visitas…</span></header>' +
    '<form id="ac-course-comment-form" class="ac-course-comment-form"><label for="ac-course-comment-text">Participa en la conversación</label><textarea id="ac-course-comment-text" maxlength="1500" rows="3" placeholder="¿Qué te pareció este curso? ¿Qué tema te gustaría trabajar en un taller?" required></textarea><div><small>Necesitas iniciar sesión con Routicket para publicar.</small><button type="submit"><i class="fa-solid fa-paper-plane"></i> Publicar comentario</button></div><p id="ac-course-comment-status" role="status"></p></form>' +
    '<div id="ac-course-comments" class="ac-course-comments"><p class="ac-empty">Cargando conversación…</p></div>';
  var style = document.createElement("style");
  style.textContent =
    ".ac-course-community{max-width:100%;margin:34px 0;padding:26px;background:#fff;border:1px solid #e3e0d8;border-radius:18px;box-shadow:0 8px 28px rgba(18,31,61,.06)}" +
    ".ac-course-community-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;flex-wrap:wrap}.ac-course-community h2{margin:0 0 8px;font-size:24px}.ac-course-community-head p:not(.ac-eyebrow){margin:0;color:#59677d;max-width:680px}" +
    ".ac-course-views{display:inline-flex;gap:8px;align-items:center;padding:9px 13px;background:#f2f7e6;color:#41630f;border-radius:999px;font-weight:700;font-size:13px;white-space:nowrap}" +
    ".ac-course-comment-form{margin:22px 0;padding:18px;background:#f7f9f4;border:1px solid #e2e8d8;border-radius:14px}.ac-course-comment-form label{display:block;font-weight:700;margin-bottom:8px}.ac-course-comment-form textarea{width:100%;padding:13px;border:1px solid #cbd4df;border-radius:10px;font:inherit;resize:vertical;min-height:90px}.ac-course-comment-form>div{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:10px}.ac-course-comment-form small{color:#687387}.ac-course-comment-form button{border:0;border-radius:10px;background:#97ca3f;color:#121f3d;padding:11px 16px;font:inherit;font-weight:700;cursor:pointer}.ac-course-comment-form [role=status]{font-size:12px;margin:8px 0 0;color:#41630f}" +
    ".ac-course-comment{padding:16px 0;border-top:1px solid #edf0f3}.ac-course-comment.reply{margin-left:34px;padding-left:16px;border-left:3px solid #dce9c6}.ac-course-comment strong{color:#121f3d}.ac-course-comment time{display:block;color:#7b8797;font-size:11px;margin:3px 0 8px}.ac-course-comment p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 9px;color:#26354d}.ac-course-comment button{border:0;background:transparent;color:#41630f;font-weight:700;cursor:pointer;padding:4px 0}.ac-course-comments .ac-empty{padding:14px 0;color:#687387}" +
    "@media(max-width:640px){.ac-course-community{padding:17px}.ac-course-community h2{font-size:20px}.ac-course-comment.reply{margin-left:12px;padding-left:10px}}";
  document.head.appendChild(style);
  var footer = document.querySelector("footer");
  (footer || document.querySelector("main"))?.before(root);
  var comments = document.getElementById("ac-course-comments");
  var views = document.getElementById("ac-course-views");
  var form = document.getElementById("ac-course-comment-form");
  var input = document.getElementById("ac-course-comment-text");
  var status = document.getElementById("ac-course-comment-status");
  var replyTo = null;
  function token() {
    try { return (JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}")).access_token || ""; }
    catch (_) { return ""; }
  }
  function date(value) {
    try { return new Date(value).toLocaleString("es-MX", { dateStyle:"medium", timeStyle:"short" }); }
    catch (_) { return ""; }
  }
  function load() {
    fetch("/api/aula-conjunta?action=course-stats&course=" + encodeURIComponent(slug), { cache:"no-store" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok) throw new Error("No se pudieron cargar los comentarios.");
        views.innerHTML = '<i class="fa-regular fa-eye"></i> ' + Number(data.visits || 0).toLocaleString("es-MX") + ' visitas';
        comments.innerHTML = data.comments && data.comments.length ? data.comments.map(function (item) {
          return '<article class="ac-course-comment ' + (item.replyTo ? "reply" : "") + '"><strong>' + escape(item.name) + '</strong><time>' + date(item.createdAt) + '</time><p>' + escape(item.text) + '</p><button type="button" data-reply="' + escape(item.id) + '"><i class="fa-solid fa-reply"></i> Responder</button></article>';
        }).join("") : '<p class="ac-empty">Todavía no hay comentarios. ¡Sé la primera persona en iniciar la conversación!</p>';
      }).catch(function () { views.textContent = "Visitas no disponibles"; comments.innerHTML = '<p class="ac-empty">No se pudo cargar la conversación en este momento.</p>'; });
  }
  function escape(value) {
    return String(value || "").replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; });
  }
  fetch("/api/aula-conjunta?action=course-visit", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({course:slug})
  }).catch(function () {});
  load();
  comments.addEventListener("click", function (event) {
    var button = event.target.closest("[data-reply]");
    if (!button) return;
    replyTo = button.getAttribute("data-reply");
    status.textContent = "Responderás a este comentario. ";
    input.focus();
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var accessToken = token();
    if (!accessToken) {
      status.textContent = "Inicia sesión con Routicket para publicar comentarios.";
      return;
    }
    var text = input.value.trim();
    if (!text) return;
    var submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    status.textContent = "Publicando…";
    fetch("/api/aula-conjunta?action=course-comment", {
      method:"POST", headers:{"Content-Type":"application/json",Authorization:"Bearer "+accessToken},
      body:JSON.stringify({course:slug,text:text,replyTo:replyTo})
    }).then(function (r) { return r.json().then(function (data) { if (!r.ok || !data.ok) throw new Error(data.error || "No se pudo publicar."); return data; }); })
      .then(function () { input.value = ""; replyTo = null; status.textContent = "Comentario publicado."; load(); })
      .catch(function (error) { status.textContent = error.message === "student_not_registered" ? "Primero debes registrarte en Aula Conjunta con Routicket." : "No se pudo publicar. Comprueba tu sesión de Routicket e inténtalo de nuevo."; })
      .finally(function () { submit.disabled = false; });
  });
})();
