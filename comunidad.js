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
    ["ableton-desde-cero", "Ableton desde cero"], ["produccion-fl-studio", "Producción con FL Studio"], ["corte-de-cabello", "Corte de cabello"]
  ].map(function (item) { return { key: "course:" + item[0], title: item[1] }; });
  var rooms = [{ key: "global", title: "Comunidad general" }].concat(courses);
  var active = rooms[0];
  var courseAccess = false;
  var messagesById = Object.create(null);
  var onlineUsers = new Set();
  var pollTimer = null;
  var presenceTimer = null;
  var presenceActive = false;
  var loading = false;
  var root = document.getElementById("chat-categories");
  var messages = document.getElementById("chat-messages");
  var form = document.getElementById("chat-form");
  var subtitle = document.getElementById("chat-category-subtitle");
  var title = document.getElementById("chat-category-title");
  var login = document.getElementById("chat-login-needed");
  var presenceToggle = document.getElementById("chat-online-toggle");
  var POLL_INTERVAL_MS = 20000;
  var PRESENCE_HEARTBEAT_MS = 30000;

  function token() {
    try { return JSON.parse(sessionStorage.getItem("ac-oauth-tokens") || "{}").access_token || ""; }
    catch (_) { return ""; }
  }
  function currentUser() {
    try { return JSON.parse(localStorage.getItem("ac-usuario") || "{}"); }
    catch (_) { return {}; }
  }
  function onlinePreferenceKey() {
    var email = String(currentUser().correo || "").trim().toLowerCase();
    return email ? "ac-chat-online:" + email : "";
  }
  function wantsOnlinePresence() {
    var key = onlinePreferenceKey();
    try { return Boolean(key && localStorage.getItem(key) === "true"); }
    catch (_) { return false; }
  }
  function updatePresenceControl() {
    if (!presenceToggle) return;
    presenceToggle.disabled = !token();
    presenceToggle.checked = Boolean(token() && wantsOnlinePresence());
  }
  function safePhoto(value) {
    try {
      var url = new URL(String(value || ""), window.location.href);
      return url.protocol === "https:" ? url.href : "";
    } catch (_) { return ""; }
  }
  function request(action, options) {
    options = options || {};
    var headers = { Accept: "application/json" };
    var accessToken = token();
    if (accessToken) headers.Authorization = "Bearer " + accessToken;
    if (options.body) headers["Content-Type"] = "application/json";
    return fetch("/api/aula-conjunta?action=" + encodeURIComponent(action) +
      (options.query ? "&" + new URLSearchParams(options.query) : ""), {
      method: options.method || "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      keepalive: Boolean(options.keepalive)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo conectar al chat.");
        return data;
      });
    });
  }
  function showMessage(text, icon) {
    messages.replaceChildren();
    var empty = document.createElement("p");
    empty.className = "chat-empty";
    if (icon) {
      var symbol = document.createElement("i");
      symbol.className = "fa-solid " + icon;
      empty.appendChild(symbol);
    }
    var label = document.createElement("span");
    label.textContent = text;
    empty.appendChild(label);
    messages.appendChild(empty);
  }
  function setOnlineIds(list) {
    onlineUsers = new Set((Array.isArray(list) ? list : []).map(function (item) {
      return Number(item && item.userId) || 0;
    }).filter(Boolean));
    messages.querySelectorAll("[data-sender-id]").forEach(function (node) {
      var dot = node.querySelector(".chat-presence-dot");
      if (dot) dot.hidden = !onlineUsers.has(Number(node.dataset.senderId));
    });
  }
  function drawMessage(item) {
    var id = String(item.id || "");
    if (!id || !item.text || messagesById[id]) return;
    messagesById[id] = true;
    var empty = messages.querySelector(".chat-empty");
    if (empty) empty.remove();
    var time = new Date(Number(item.createdAt) || Date.now()).toLocaleTimeString("es-MX", {
      hour: "2-digit", minute: "2-digit"
    });
    var node = document.createElement("article");
    node.className = "chat-message" + (item.mine ? " mine" : "");
    node.dataset.senderId = String(Number(item.senderId) || 0);
    var avatarWrap = document.createElement("span");
    avatarWrap.className = "chat-avatar-wrap";
    var photo = safePhoto(item.photo);
    if (photo) {
      var img = document.createElement("img");
      img.className = "chat-avatar";
      img.src = photo;
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      avatarWrap.appendChild(img);
    } else {
      var avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.textContent = String(item.name || "A").slice(0, 1).toUpperCase();
      avatarWrap.appendChild(avatar);
    }
    var dot = document.createElement("i");
    dot.className = "chat-presence-dot";
    dot.setAttribute("aria-label", "Alumno con presencia activada");
    dot.hidden = !onlineUsers.has(Number(item.senderId) || 0);
    avatarWrap.appendChild(dot);
    var bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    var header = document.createElement("header");
    var name = document.createElement("strong");
    name.textContent = String(item.name || "Alumno");
    var timestamp = document.createElement("time");
    timestamp.textContent = time;
    header.append(name, timestamp);
    var textNode = document.createElement("p");
    textNode.textContent = String(item.text);
    bubble.append(header, textNode);
    node.append(avatarWrap, bubble);
    messages.appendChild(node);
  }
  function loadHistory(reset) {
    if (!token() || loading) return Promise.resolve(false);
    loading = true;
    var stickToBottom = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 100;
    return request("chat-history", { query: { room: active.key } }).then(function (data) {
      if (reset) {
        messagesById = Object.create(null);
        messages.replaceChildren();
      }
      setOnlineIds(data.online || []);
      (data.messages || []).forEach(drawMessage);
      if (!messages.children.length) showMessage("Sé la primera persona en iniciar la conversación.", "fa-comments");
      if (reset || stickToBottom) messages.scrollTop = messages.scrollHeight;
      return true;
    }).catch(function (error) {
      if (reset) showMessage(error.message || "No se pudo cargar el historial.", "fa-triangle-exclamation");
      throw error;
    }).finally(function () { loading = false; });
  }
  function setPresence(online, roomKey, keepalive) {
    if (!token()) return Promise.resolve(false);
    return request("chat-presence", {
      method: "POST",
      body: { room: roomKey || active.key, online: Boolean(online) },
      keepalive: Boolean(keepalive)
    }).then(function () { return true; });
  }
  function stopPresence(roomKey, notify) {
    if (presenceTimer) window.clearInterval(presenceTimer);
    presenceTimer = null;
    var wasActive = presenceActive;
    presenceActive = false;
    if (notify && wasActive) setPresence(false, roomKey || active.key, true).catch(function () {});
  }
  function startPresence(roomKey) {
    stopPresence(roomKey, false);
    if (!wantsOnlinePresence()) return;
    presenceActive = true;
    setPresence(true, roomKey || active.key).catch(function (error) {
      subtitle.textContent = error.message || "No se pudo actualizar tu presencia.";
    });
    presenceTimer = window.setInterval(function () {
      if (wantsOnlinePresence() && (!document.visibilityState || document.visibilityState === "visible")) {
        setPresence(true, roomKey || active.key).catch(function () {});
      }
    }, PRESENCE_HEARTBEAT_MS);
  }
  function closeRoom() {
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = null;
    stopPresence(active.key, true);
  }
  function startPolling() {
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = window.setInterval(function () {
      loadHistory(false).catch(function () {});
    }, POLL_INTERVAL_MS);
  }
  function openRoom(room) {
    closeRoom();
    active = room;
    document.querySelectorAll(".chat-category").forEach(function (button) {
      button.classList.toggle("active", button.dataset.room === room.key);
    });
    var courseSelect = document.getElementById("chat-course-select");
    if (courseSelect) courseSelect.value = room.key.indexOf("course:") === 0 ? room.key.slice(7) : "";
    title.textContent = room.title;
    subtitle.textContent = "Los mensajes se actualizan automáticamente";
    showMessage("Conectando al chat…", "fa-comments");
    updatePresenceControl();
    if (!token()) {
      login.hidden = false;
      form.hidden = true;
      subtitle.textContent = "Inicia sesión para participar.";
      return;
    }
    if (room.key !== "global" && !courseAccess) {
      login.hidden = true;
      form.hidden = true;
      showMessage("Esta sala requiere Aula Premium o Routicket Pro vigente.", "fa-lock");
      subtitle.textContent = "Las salas de curso son para alumnos Premium o Pro.";
      return;
    }
    login.hidden = true;
    form.hidden = false;
    loadHistory(true).then(function () {
      startPolling();
      if (wantsOnlinePresence()) startPresence(active.key);
    }).catch(function () {});
  }
  root.innerHTML = '<button class="chat-category active" type="button" data-room="global"><i class="fa-solid fa-users"></i><span>General</span></button>' +
    '<label class="chat-course-select"><i class="fa-solid fa-book-open" aria-hidden="true"></i><select id="chat-course-select" aria-label="Chat de un curso"><option value="">Chat por curso</option>' +
    courses.map(function (course) {
      return '<option value="' + course.key.slice(7) + '">' + course.title + '</option>';
    }).join("") + '</select><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></label>';
  root.addEventListener("click", function (event) {
    var button = event.target.closest("[data-room]");
    if (button) openRoom(rooms[0]);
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
      if (!form.hidden && token()) {
        if (this.checked) startPresence(active.key);
        else stopPresence(active.key, true);
      }
    });
  }
  window.addEventListener("ac-chat-presence-changed", function (event) {
    var enabled = Boolean(event.detail && event.detail.online);
    updatePresenceControl();
    if (form.hidden || !token()) return;
    if (enabled) startPresence(active.key);
    else stopPresence(active.key, true);
  });
  // Si el alumno cambia su preferencia en otra pestaña, mantener el estado
  // visual y el heartbeat alineados sin reactivar una presencia desactivada.
  window.addEventListener("storage", function (event) {
    var key = onlinePreferenceKey();
    if (!key || event.key !== key) return;
    updatePresenceControl();
    if (form.hidden || !token()) return;
    if (wantsOnlinePresence()) startPresence(active.key);
    else stopPresence(active.key, true);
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
  document.getElementById("chat-refresh").addEventListener("click", function () {
    loadHistory(true).catch(function () {});
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = document.getElementById("chat-text");
    var message = input.value.trim();
    if (!message || form.hidden) return;
    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    request("chat-publish", { method: "POST", body: { room: active.key, text: message } })
      .then(function (data) {
        input.value = "";
        if (data.message) drawMessage(data.message);
        messages.scrollTop = messages.scrollHeight;
      })
      .catch(function (error) { subtitle.textContent = error.message; })
      .finally(function () { button.disabled = false; });
  });
  window.addEventListener("pagehide", function () {
    closeRoom();
  });
  window.addEventListener("beforeunload", closeRoom);
  window.addEventListener("offline", function () { subtitle.textContent = "Sin conexión · el chat se actualizará al volver"; });
  window.addEventListener("online", function () {
    if (token() && !form.hidden) loadHistory(false).catch(function () {});
  });
})();