(function () {
  "use strict";

  var embeddedChat = new URLSearchParams(window.location.search).get("embed") === "1";
  if (embeddedChat) document.body.classList.add("chat-embed");

  var fallbackCourses = [
    ["muse-de-0-a-100","Tu asistente de IA de 0 a 100"],
    ["marketing-redes-sociales","Marketing en redes sociales"],
    ["campanas-publicitarias","Campañas publicitarias"],
    ["videos-y-reels","Videos y Reels"],
    ["el-viaje-crear-una-serie","Crear una serie"],
    ["el-viaje-caso-real","El Viaje — caso de estudio real"],
    ["dropshipping-desde-cero","Dropshipping desde cero"],
    ["automatizacion-con-muse","Automatización con tu asistente de IA"],
    ["musica-urbana-tu-campana","Música urbana: tu campaña"],
    ["ventas-whatsapp-marketplace","Ventas por WhatsApp y compraventa"],
    ["boletin-y-noticias-diarias","Boletín y noticias diarias"],
    ["routicket-para-negocios","Negocios locales con Routicket"],
    ["de-cero-a-vender","De cero a vender con tu negocio"],
    ["ingles-desde-cero","Inglés desde cero"],
    ["tarjetas-credito-debito","Tarjetas de crédito y débito"],
    ["integraciones-mercado-pago-libre","Mercado Pago y Mercado Libre"],
    ["integraciones-redes-plataformas","Integraciones con redes sociales y plataformas"],
    ["taller-digital","Taller Digital"],
    ["punto-de-venta","Punto de Venta"],
    ["libros-kindle","Libros digitales y Kindle"],
    ["ia-creativa","IA Creativa"],
    ["curso-de-routicket","Curso de Routicket"],
    ["redes-sociales-2-0","Redes Sociales 2.0"],
    ["ableton-desde-cero","Ableton desde cero"],
    ["produccion-fl-studio","Producción musical con FL Studio"],
    ["corte-de-cabello","Corte de cabello"],
    ["excel-desde-cero","Excel desde cero"],
    ["canva-desde-cero","Canva desde cero"],
    ["capcut-desde-cero","CapCut desde cero"],
    ["diseno-grafico-basico","Diseño gráfico básico"],
    ["word-y-office","Word y Office"],
    ["videos-con-ia","Crear videos con inteligencia artificial"],
    ["google-sheets-desde-cero","Google Sheets desde cero"],
    ["wix-desde-cero","Wix desde cero"],
    ["wordpress-desde-cero","WordPress desde cero"],
    ["plugins-wordpress","Plugins de WordPress"],
    ["plugin-routicket-wordpress","Plugin Routicket para WordPress"],
    ["html-desde-cero","HTML desde cero"],
    ["css-desde-cero","CSS desde cero"],
    ["javascript-desde-cero","JavaScript desde cero"],
    ["como-vivir-de-internet","Cómo vivir de internet"],
    ["marketing-basico","Marketing básico"],
    ["contabilidad-basica","Contabilidad básica"],
    ["xampp-desde-cero","XAMPP desde cero"],
    ["crear-mascota-con-muse","Crear mascota con Muse"],
    ["videos-con-mascota-muse","Videos con mascota de Muse"],
    ["negocio-automatizado-ia","Negocio automatizado con IA"]
  ];

  var rooms = [{ key: "global", title: "Comunidad general", course: false }];
  var active = rooms[0];
  var messagesById = Object.create(null);
  var onlineUsers = new Set();
  var pollTimer = null;
  var presenceTimer = null;
  var presenceActive = false;
  var loading = false;
  var loadingRoom = null;
  var lastMessageAt = 0;
  var root = document.getElementById("chat-categories");
  var search = document.getElementById("chat-search");
  var messages = document.getElementById("chat-messages");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("chat-text");
  var sendButton = document.getElementById("chat-send");
  var subtitle = document.getElementById("chat-category-subtitle");
  var title = document.getElementById("chat-category-title");
  var login = document.getElementById("chat-login-needed");
  var presenceToggle = document.getElementById("chat-online-toggle");
  var roomCount = document.getElementById("chat-room-count");
  var shareButton = document.getElementById("chat-share");
  var POLL_INTERVAL_MS = 5000;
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
    var user = currentUser();
    var email = String(user.correo || user.email || "").trim().toLowerCase();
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
    var query = options.query ? new URLSearchParams(options.query).toString() : "";
    return fetch("/api/aula-conjunta?action=" + encodeURIComponent(action) + (query ? "&" + query : ""), {
      method: options.method || "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      keepalive: Boolean(options.keepalive)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok || !data.ok) {
          var error = new Error(data.error || "No se pudo conectar al chat.");
          error.status = response.status;
          throw error;
        }
        return data;
      });
    });
  }
  function errorLabel(error) {
    var code = String(error && error.message || "");
    if (code === "not_authenticated" || code === "oauth_session_expired") return "Tu sesión Routicket venció. Vuelve a iniciar sesión.";
    if (code === "student_not_registered") return "Tu cuenta todavía no aparece inscrita en Aula Conjunta. Entra de nuevo con Routicket para activar tu perfil.";
    if (code === "invalid_chat_room" || code === "invalid_course") return "Este grupo ya no está disponible. Elige otro curso.";
    if (code === "rate_limited") return "Espera un momento antes de enviar otro mensaje.";
    if (error && error.status >= 500) return "El servidor no pudo guardar el mensaje. Inténtalo de nuevo; tu texto sigue aquí.";
    return code || "No se pudo conectar al grupo.";
  }
  function showMessage(text, icon) {
    messages.replaceChildren();
    var empty = document.createElement("div");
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
  function roomFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var slug = String(params.get("grupo") || "").trim().toLowerCase().replace(/^course:/, "");
    if (!slug) return rooms[0];
    return rooms.find(function (room) { return room.slug === slug; }) || rooms[0];
  }
  function roomLink(room) {
    var url = new URL("/comunidad", window.location.origin);
    if (room && room.slug) url.searchParams.set("grupo", room.slug);
    return url.toString();
  }
  function updateRoomUrl(room, push) {
    var url = new URL(window.location.href);
    url.pathname = "/comunidad";
    url.hash = "";
    if (room && room.slug) url.searchParams.set("grupo", room.slug);
    else url.searchParams.delete("grupo");
    if (push) window.history.pushState({ room: room ? room.key : "global" }, "", url.pathname + url.search);
    else window.history.replaceState({ room: room ? room.key : "global" }, "", url.pathname + url.search);
  }
  function setOnlineIds(list) {
    onlineUsers = new Set((Array.isArray(list) ? list : []).map(function (item) {
      return Number(item && item.userId) || 0;
    }).filter(Boolean));
    messages.querySelectorAll("[data-sender-id]").forEach(function (node) {
      var dot = node.querySelector(".chat-presence-dot");
      if (dot) dot.hidden = !onlineUsers.has(Number(node.dataset.senderId));
    });
    var count = onlineUsers.size;
    if (count) subtitle.textContent = count + (count === 1 ? " alumno con presencia activada" : " alumnos con presencia activada");
  }
  function drawMessage(item) {
    var id = String(item.id || "");
    if (!id || !item.text || messagesById[id]) return;
    messagesById[id] = true;
    var empty = messages.querySelector(".chat-empty");
    if (empty) empty.remove();
    var createdAt = Number(item.createdAt) || Date.now();
    var date = new Date(createdAt);
    var time = date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
    var node = document.createElement("article");
    node.className = "chat-message" + (item.mine ? " mine" : "");
    node.dataset.senderId = String(Number(item.senderId) || 0);

    if (!item.mine) {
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
      node.appendChild(avatarWrap);
    }

    var bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    if (!item.mine) {
      var name = document.createElement("strong");
      name.className = "chat-message-author";
      name.textContent = String(item.name || "Alumno");
      bubble.appendChild(name);
    }
    var textNode = document.createElement("p");
    textNode.textContent = String(item.text);
    var meta = document.createElement("footer");
    meta.className = "chat-message-meta";
    var timestamp = document.createElement("time");
    timestamp.dateTime = date.toISOString();
    timestamp.textContent = time;
    meta.appendChild(timestamp);
    if (item.mine) {
      var checks = document.createElement("i");
      checks.className = "fa-solid fa-check-double chat-message-checks";
      checks.setAttribute("aria-label", "Enviado");
      meta.appendChild(checks);
    }
    bubble.append(textNode, meta);
    node.appendChild(bubble);
    messages.appendChild(node);
  }
  function loadHistory(reset) {
    if (!token()) return Promise.resolve(false);
    var roomKey = active.key;
    if (loading && loadingRoom === roomKey) return Promise.resolve(false);
    loading = true;
    loadingRoom = roomKey;
    var stickToBottom = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 110;
    if (reset) {
      messagesById = Object.create(null);
      lastMessageAt = 0;
      showMessage("Cargando mensajes…", "fa-spinner fa-spin");
    }
    var query = { room: roomKey };
    if (!reset && lastMessageAt) query.after = String(lastMessageAt);
    return request("chat-history", { query: query }).then(function (data) {
      if (active.key !== roomKey) return false;
      if (reset) {
        messagesById = Object.create(null);
        messages.replaceChildren();
      }
      setOnlineIds(data.online || []);
      (Array.isArray(data.messages) ? data.messages : []).forEach(function (item) {
        // El cursor solo avanza con mensajes recuperados del historial.
        // Un envío local no debe saltarse mensajes ajenos aún no consultados.
        var fetchedAt = Number(item && item.createdAt) || 0;
        if (fetchedAt) lastMessageAt = Math.max(lastMessageAt, fetchedAt);
        drawMessage(item);
      });
      if (!messages.children.length) showMessage("Todavía no hay mensajes en este grupo. ¡Inicia la conversación!", "fa-comments");
      if (reset || stickToBottom) messages.scrollTop = messages.scrollHeight;
      return true;
    }).catch(function (error) {
      if (active.key === roomKey) {
        if (error.message === "student_not_registered") {
          form.hidden = true;
          login.hidden = false;
          showMessage("Conecta tu perfil de Routicket para participar en los grupos.", "fa-user-lock");
        } else if (reset) {
          showMessage(errorLabel(error), "fa-triangle-exclamation");
        } else {
          subtitle.textContent = errorLabel(error);
        }
      }
      throw error;
    }).finally(function () { if (loadingRoom === roomKey) { loading = false; loadingRoom = null; } });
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
      subtitle.textContent = errorLabel(error);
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
  function renderRooms(filter) {
    var needle = String(filter || "").trim().toLocaleLowerCase("es-MX");
    root.replaceChildren();
    var visible = rooms.filter(function (room) {
      return !needle || room.title.toLocaleLowerCase("es-MX").includes(needle) || room.slug && room.slug.includes(needle);
    });
    visible.forEach(function (room) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "chat-category" + (room.key === active.key ? " active" : "");
      button.dataset.room = room.key;
      var avatar = document.createElement("span");
      avatar.className = "chat-list-avatar" + (room.course ? " course" : " general");
      var icon = document.createElement("i");
      icon.className = room.course ? "fa-solid fa-book-open" : "fa-solid fa-users";
      avatar.appendChild(icon);
      var details = document.createElement("span");
      details.className = "chat-list-details";
      var heading = document.createElement("strong");
      heading.textContent = room.title;
      var preview = document.createElement("small");
      preview.textContent = room.course ? "Grupo del curso · abierto a alumnos" : "Conversación de todos los alumnos";
      details.append(heading, preview);
      var arrow = document.createElement("i");
      arrow.className = "fa-solid fa-chevron-right chat-list-arrow";
      button.append(avatar, details, arrow);
      root.appendChild(button);
    });
    if (!visible.length) {
      var none = document.createElement("p");
      none.className = "chat-list-loading";
      none.textContent = "No encontramos grupos con ese nombre.";
      root.appendChild(none);
    }
    if (roomCount) roomCount.textContent = rooms.length + " conversaciones disponibles";
  }
  function openRoom(room, pushUrl) {
    if (!room) room = rooms[0];
    closeRoom();
    active = room;
    renderRooms(search ? search.value : "");
    title.textContent = room.title;
    subtitle.textContent = token() ? "Grupo abierto · actualizando mensajes automáticamente" : "Grupo abierto · inicia sesión para conversar";
    document.body.classList.remove("chat-list-open", "chat-embed-list-open");
    if (pushUrl !== false) updateRoomUrl(room, true);
    showMessage(token() ? "Cargando mensajes…" : "Inicia sesión para leer y enviar mensajes.", token() ? "fa-spinner fa-spin" : "fa-lock");
    updatePresenceControl();
    shareButton.disabled = false;
    login.hidden = Boolean(token());
    form.hidden = !token();
    if (!token()) return;
    loadHistory(true).then(function (loaded) {
      if (loaded && active.key === room.key) {
        startPolling();
        if (wantsOnlinePresence()) startPresence(active.key);
      }
    }).catch(function () {});
  }
  function buildRooms(courseItems) {
    var valid = Array.isArray(courseItems) ? courseItems : [];
    var unique = new Set();
    rooms = [{ key: "global", title: "Comunidad general", course: false }];
    valid.forEach(function (course) {
      var slug = String(course.slug || "").trim().toLowerCase();
      var courseTitle = String(course.title || course.titulo || "").trim();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !courseTitle || unique.has(slug)) return;
      unique.add(slug);
      rooms.push({ key: "course:" + slug, slug: slug, title: courseTitle, course: true });
    });
    renderRooms(search ? search.value : "");
  }
  function loadCourses() {
    return fetch("/api/courses-feed?format=json", { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("courses_feed_unavailable");
        return response.json();
      })
      .then(function (data) {
        if (!data || data.ok !== true || !Array.isArray(data.courses)) throw new Error("invalid_courses_feed");
        buildRooms(data.courses);
      })
      .catch(function () {
        buildRooms(fallbackCourses.map(function (item) { return { slug: item[0], title: item[1] }; }));
      });
  }
  function sendMessage() {
    var text = String(input.value || "").trim();
    if (!text || form.hidden || sendButton.disabled) return Promise.resolve(false);
    var roomKey = active.key;
    sendButton.disabled = true;
    subtitle.textContent = "Enviando mensaje…";
    return request("chat-publish", { method: "POST", body: { room: roomKey, text: text } })
      .then(function (data) {
        if (active.key !== roomKey) return false;
        input.value = "";
        input.style.height = "";
        if (data.message) drawMessage(Object.assign({}, data.message, { mine: true }));
        messages.scrollTop = messages.scrollHeight;
        subtitle.textContent = "Mensaje enviado";
        return true;
      })
      .catch(function (error) {
        subtitle.textContent = errorLabel(error);
        return false;
      })
      .finally(function () { sendButton.disabled = false; });
  }
  function shareRoom() {
    var link = roomLink(active);
    var shareData = { title: active.title + " · Aula Conjunta", text: "Únete a este grupo de Aula Conjunta:", url: link };
    if (navigator.share) {
      navigator.share(shareData).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(function () {
        subtitle.textContent = "Enlace del grupo copiado";
      }).catch(function () { window.prompt("Copia el enlace del grupo:", link); });
      return;
    }
    window.prompt("Copia el enlace del grupo:", link);
  }

  root.addEventListener("click", function (event) {
    var button = event.target.closest("[data-room]");
    if (!button) return;
    var room = rooms.find(function (item) { return item.key === button.dataset.room; });
    if (room) openRoom(room, true);
  });
  if (search) search.addEventListener("input", function () { renderRooms(search.value); });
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
  window.addEventListener("storage", function (event) {
    var key = onlinePreferenceKey();
    if (!key || event.key !== key) return;
    updatePresenceControl();
    if (form.hidden || !token()) return;
    if (wantsOnlinePresence()) startPresence(active.key);
    else stopPresence(active.key, true);
  });
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      sendMessage();
    });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        sendMessage();
      }
    });
    input.addEventListener("input", function () {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 120) + "px";
    });
  }
  document.getElementById("chat-refresh").addEventListener("click", function () {
    loadHistory(true).catch(function () {});
  });
  shareButton.addEventListener("click", shareRoom);
  document.getElementById("chat-back").addEventListener("click", function () {
    if (embeddedChat) document.body.classList.add("chat-embed-list-open");
    else document.body.classList.add("chat-list-open");
  });
  document.getElementById("chat-login-button").addEventListener("click", function () {
    // El OAuth debe navegar la ventana principal, no quedarse dentro del iframe flotante.
    var loginWindow = embeddedChat && window.top && window.top.startRouticketLogin ? window.top : window;
    if (loginWindow.startRouticketLogin) {
      loginWindow.startRouticketLogin().catch(function () { window.alert("No se pudo iniciar sesión con Routicket."); });
    } else if (embeddedChat && window.top) {
      window.top.location.assign("/oauth-login.html");
    } else {
      window.location.assign("/oauth-login.html");
    }
  });
  window.addEventListener("popstate", function () {
    openRoom(roomFromUrl(), false);
  });
  window.addEventListener("pagehide", closeRoom);
  window.addEventListener("beforeunload", closeRoom);
  window.addEventListener("offline", function () { subtitle.textContent = "Sin conexión · el chat se actualizará al volver"; });
  window.addEventListener("online", function () {
    if (token() && !form.hidden) loadHistory(false).catch(function () {});
  });

  document.body.classList.add("chat-list-open");
  updatePresenceControl();
  loadCourses().then(function () {
    active = roomFromUrl();
    return Promise.resolve(window.acSessionReady).catch(function () { return null; });
  }).then(function () {
    updatePresenceControl();
    openRoom(active, false);
  });
})();