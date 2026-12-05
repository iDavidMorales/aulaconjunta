(function () {
  "use strict";
  var categories = [
    { key: "aprende-con-ia", title: "Aprende con IA", icon: "fa-robot" },
    { key: "para-empezar", title: "Para empezar", icon: "fa-flag" },
    { key: "marketing-y-ventas", title: "Marketing y ventas", icon: "fa-bullhorn" },
    { key: "contenido-y-video", title: "Contenido y video", icon: "fa-video" },
    { key: "negocios-y-dinero", title: "Negocios y dinero", icon: "fa-wallet" },
    { key: "musica", title: "Música", icon: "fa-music" },
    { key: "programacion-e-integraciones", title: "Programación e integraciones", icon: "fa-code" },
    { key: "oficios-y-libros", title: "Oficios y libros", icon: "fa-scissors" }
  ];
  var token = "";
  var active = categories[0];
  var form = document.getElementById("chat-form");
  var messages = document.getElementById("chat-messages");
  var loginNeeded = document.getElementById("chat-login-needed");
  var timer = null;
  function getToken() {
    try { token = JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}").access_token || ""; } catch (_) { token = ""; }
    return token;
  }
  function esc(value) { return String(value || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function showCategory(category) {
    active = category;
    document.querySelectorAll(".chat-category").forEach(function (button) { button.classList.toggle("active", button.dataset.category === category.key); });
    document.getElementById("chat-category-title").textContent = category.title;
    document.getElementById("chat-category-icon").innerHTML = '<i class="fa-solid ' + category.icon + '"></i>';
    refresh();
  }
  function refresh() {
    if (!getToken()) { loginNeeded.hidden = false; form.hidden = true; messages.hidden = true; return; }
    loginNeeded.hidden = true; form.hidden = false; messages.hidden = false;
    fetch("/api/aula-conjunta?action=chat&category=" + encodeURIComponent(active.key), { headers: { Authorization: "Bearer " + token }, cache: "no-store" })
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error || "No se pudo cargar el chat."); return data; }); })
      .then(function (data) {
        var list = data.messages || [];
        if (!list.length) { messages.innerHTML = '<p class="chat-empty">Sé la primera persona en compartir una idea en esta categoría.</p>'; return; }
        messages.innerHTML = list.map(function (item) {
          var when = new Date(item.createdAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
          var avatar = item.photo ? '<img class="chat-avatar" src="' + esc(item.photo) + '" alt="" loading="lazy">' : '<span class="chat-avatar">' + esc((item.name || "A").slice(0, 1).toUpperCase()) + '</span>';
          return '<article class="chat-message"><span>' + avatar + '</span><div class="chat-bubble"><header><strong>' + esc(item.name || "Alumno") + '</strong><time>' + esc(when) + '</time></header><p>' + esc(item.text) + '</p></div></article>';
        }).join("");
        messages.scrollTop = messages.scrollHeight;
      }).catch(function (error) { messages.innerHTML = '<p class="chat-empty">' + esc(error.message) + '</p>'; });
  }
  var categoryRoot = document.getElementById("chat-categories");
  categoryRoot.innerHTML = categories.map(function (category) {
    return '<button class="chat-category" type="button" data-category="' + category.key + '"><i class="fa-solid ' + category.icon + '"></i><span>' + esc(category.title) + '</span></button>';
  }).join("");
  categoryRoot.addEventListener("click", function (event) {
    var button = event.target.closest("[data-category]");
    if (button) showCategory(categories.find(function (category) { return category.key === button.dataset.category; }));
  });
  document.getElementById("chat-refresh").addEventListener("click", refresh);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = document.getElementById("chat-text");
    var text = input.value.trim();
    if (!text || !getToken()) return;
    var send = form.querySelector("button[type=submit]");
    send.disabled = true;
    fetch("/api/aula-conjunta?action=chat", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ category: active.key, text: text })
    }).then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error || "No se pudo enviar el mensaje."); return data; }); })
      .then(function () { input.value = ""; refresh(); })
      .catch(function (error) { document.getElementById("chat-category-subtitle").textContent = error.message; })
      .finally(function () { send.disabled = false; });
  });
  showCategory(active);
  timer = window.setInterval(refresh, 12000);
  window.addEventListener("storage", function (event) { if (event.key === "ac-oauth-tokens") refresh(); });
})();
