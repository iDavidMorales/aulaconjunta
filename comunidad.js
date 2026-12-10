(function () {
  "use strict";
  var courses = [
    ["muse-de-0-a-100", "Tu asistente de IA de 0 a 100"], ["marketing-redes-sociales", "Marketing en redes sociales"],
    ["campanas-publicitarias", "Campañas publicitarias"], ["videos-y-reels", "Videos y Reels"],
    ["el-viaje-crear-una-serie", "Crear una serie"], ["el-viaje-caso-real", "El Viaje: caso de estudio"],
    ["dropshipping-desde-cero", "Dropshipping desde cero"], ["automatizacion-con-muse", "Automatización con Muse"],
    ["musica-urbana-tu-campana", "Música urbana"], ["ventas-whatsapp-marketplace", "Ventas por WhatsApp"],
    ["boletin-y-noticias-diarias", "Boletín y noticias"], ["routicket-para-negocios", "Negocios locales con Routicket"],
    ["de-cero-a-vender", "De cero a vender"], ["ingles-desde-cero", "Inglés desde cero"],
    ["tarjetas-credito-debito", "Tarjetas de crédito y débito"], ["integraciones-mercado-pago-libre", "Mercado Pago y Mercado Libre"],
    ["integraciones-redes-plataformas", "Redes y plataformas"], ["taller-digital", "Taller Digital"],
    ["punto-de-venta", "Punto de Venta"], ["libros-kindle", "Libros y Kindle"], ["ia-creativa", "IA Creativa"],
    ["curso-de-routicket", "Curso de Routicket"], ["redes-sociales-2-0", "Redes Sociales 2.0"],
    ["ableton-desde-cero", "Ableton desde cero"], ["produccion-fl-studio", "Producción con FL Studio"],
    ["corte-de-cabello", "Corte de cabello"]
  ].map(function (item) { return { key: "course:" + item[0], title: item[1] }; });
  var rooms = [{ key: "global", title: "Comunidad general" }].concat(courses);
  var active = rooms[0], client = null, channel = null, courseAccess = false, seen = Object.create(null), pendingLive = [], loadingHistory = false;
  var root = document.getElementById("chat-categories"), messages = document.getElementById("chat-messages");
  var form = document.getElementById("chat-form"), subtitle = document.getElementById("chat-category-subtitle");
  var title = document.getElementById("chat-category-title"), login = document.getElementById("chat-login-needed");
  var presenceToggle = document.getElementById("chat-online-toggle");
  var token = function () { try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}").access_token || ""; } catch (_) { return ""; } };
  function onlinePreferenceKey() {
    try {
      var user = JSON.parse(localStorage.getItem("ac-usuario") || "{}");
      var email = String(user.correo || "").trim().toLowerCase();
      return email ? "ac-chat-online:" + email : "";
    } catch (_) { return ""; }
  }
  function wantsOnlinePresence() {
    var key = onlinePreferenceKey();
    try { return Boolean(key && localStorage.getItem(key) === "true"); } catch (_) { return false; }
  }
  function updatePresenceControl() {
    if (!presenceToggle) return;
    presenceToggle.disabled = !token();
    presenceToggle.checked = Boolean(token() && wantsOnlinePresence());
  }
  function esc(value) { return String(value || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function request(action, options) {
    options = options || {};
    return fetch("/api/aula-conjunta?action=" + action + (options.query ? "&" + new URLSearchParams(options.query) : ""), {
      method: options.method || "GET", cache: "no-store",
      headers: Object.assign({ Authorization: "Bearer " + token(), Accept: "application/json" }, options.body ? { "Content-Type": "application/json" } : {}),
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || "No se pudo conectar al chat."); return d; }); });
  }
  function drawMessage(item) {
    var id = String(item.id || "");
    if (!item.text || (id && seen[id])) return;
    if (id) seen[id] = true;
    var time = new Date(item.createdAt || Date.now()).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
    var node = document.createElement("article");
    node.className = "chat-message";
    node.innerHTML = '<span><span class="chat-avatar">' + esc((item.name || "A").slice(0, 1).toUpperCase()) + '</span></span><div class="chat-bubble"><header><strong>' + esc(item.name || "Alumno") + '</strong><time>' + esc(time) + '</time></header><p>' + esc(item.text) + '</p></div>';
    messages.appendChild(node); messages.scrollTop = messages.scrollHeight;
  }
  function loadHistory() {
    return request("chat-history", { query: { room: active.key } }).then(function (data) {
      messages.innerHTML = ""; seen = Object.create(null);
      (data.messages || []).forEach(drawMessage);
      if (!messages.children.length) messages.innerHTML = '<p class="chat-empty">Sé la primera persona en iniciar la conversación.</p>';
    });
  }
  function closeRoom() {
    if (channel) { try { if (wantsOnlinePresence()) channel.presence.leave(); channel.detach(); } catch (_) {} }
    if (client) { try { client.close(); } catch (_) {} }
    client = null; channel = null;
  }
  function openRoom(room) {
    active = room;
    document.querySelectorAll(".chat-category").forEach(function (button) { button.classList.toggle("active", button.dataset.room === room.key); });
    var courseSelect = document.getElementById("chat-course-select");
    if (courseSelect && room.key.indexOf("course:") === 0) courseSelect.value = room.key.slice(7);
    title.textContent = room.title;
    subtitle.textContent = "Mensajes en tiempo real";
    messages.innerHTML = '<p class="chat-empty">Conectando…</p>';
    updatePresenceControl();
    closeRoom();
    if (!token()) { login.hidden = false; form.hidden = true; return; }
    if (room.key !== "global" && !courseAccess) {
      messages.innerHTML = '<p class="chat-empty">Esta sala requiere Aula Premium o Routicket Pro vigente.</p>';
      form.hidden = true; subtitle.textContent = "Activa Aula Premium o Routicket Pro para entrar a las salas de curso."; return;
    }
    login.hidden = true; form.hidden = false;
    if (!window.Ably || !window.Ably.Realtime) {
      messages.innerHTML = '<p class="chat-empty">Ably todavía no está disponible. Revisa la configuración del servicio.</p>'; return;
    }
    client = new window.Ably.Realtime({ authCallback: function (_, callback) {
      request("chat-auth", { query: { room: room.key } }).then(function (data) { callback(null, data.tokenDetails); }).catch(function (error) { callback(error, null); });
    }});
    var channelName = room.key === "global" ? "aula-conjunta-chat-global" : "aula-conjunta-chat-course-" + room.key.slice(7);
    channel = client.channels.get(channelName);
    pendingLive = []; loadingHistory = true;
    channel.subscribe("chat-message", function (message) {
      if (loadingHistory) pendingLive.push(message.data || {}); else drawMessage(message.data || {});
    });
    // La presencia es voluntaria y privada por defecto. No mostramos contadores de "en línea".
    if (wantsOnlinePresence()) channel.presence.enter().catch(function () {});
    else channel.presence.leave().catch(function () {});
    loadHistory().then(function () { loadingHistory = false; pendingLive.forEach(drawMessage); pendingLive = []; }).catch(function (error) {
      loadingHistory = false; messages.innerHTML = '<p class="chat-empty">' + esc(error.message) + '</p>'; pendingLive.forEach(drawMessage); pendingLive = [];
    });
  }
  root.innerHTML = '<button class="chat-category active" type="button" data-room="global"><i class="fa-solid fa-users"></i><span>General</span></button><label class="chat-course-select"><i class="fa-solid fa-book-open" aria-hidden="true"></i><select id="chat-course-select" aria-label="Chat de un curso"><option value="">Chat por curso</option>' + courses.map(function (course) {
    return '<option value="' + esc(course.key.slice(7)) + '">' + esc(course.title) + '</option>';
  }).join("") + '</select><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></label>';
  root.addEventListener("click", function (event) {
    var button = event.target.closest("[data-room]");
    if (button) { document.getElementById("chat-course-select").value = ""; openRoom(rooms[0]); }
  });
  document.getElementById("chat-course-select").addEventListener("change", function (event) {
    var room = rooms.find(function (item) { return item.key === "course:" + event.target.value; });
    if (room) openRoom(room);
  });
  if (presenceToggle) {
    updatePresenceControl();
    presenceToggle.addEventListener("change", function () {
      var key = onlinePreferenceKey();
      try { if (key) localStorage.setItem(key, this.checked ? "true" : "false"); } catch (_) {}
      if (!channel) return;
      if (this.checked) channel.presence.enter().catch(function () { subtitle.textContent = "No se pudo activar la presencia en este momento."; });
      else channel.presence.leave().catch(function () {});
    });
  }
  window.addEventListener("ac-chat-presence-changed", function (event) {
    var enabled = Boolean(event.detail && event.detail.online);
    updatePresenceControl();
    if (!channel) return;
    if (enabled) channel.presence.enter().catch(function () {});
    else channel.presence.leave().catch(function () {});
  });
  Promise.resolve(window.acSessionReady).catch(function () { return null; }).then(function () {
    if (!token()) return { active: false };
    return request("course-access");
  }).then(function (data) {
    courseAccess = data.active === true;
  }).catch(function () {
    courseAccess = false;
  }).finally(function () {
    document.getElementById("chat-course-select").disabled = !courseAccess;
    updatePresenceControl();
    openRoom(active);
  });
  document.getElementById("chat-refresh").addEventListener("click", function () { loadHistory().catch(function () {}); });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = document.getElementById("chat-text"), text = input.value.trim();
    if (!text) return;
    var button = form.querySelector("button[type=submit]"); button.disabled = true;
    request("chat-publish", { method: "POST", body: { room: active.key, text: text } })
      .then(function () { input.value = ""; })
      .catch(function (error) { subtitle.textContent = error.message; })
      .finally(function () { button.disabled = false; });
  });
  window.addEventListener("beforeunload", closeRoom);
})();
